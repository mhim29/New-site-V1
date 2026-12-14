/* ==========================================================================
   INTRO ÉCRIN 3D — 6 SECONDES (CHÂTEAU DE MIREMONT)
   0.0s -> 1.8s : Sphère dorée aux méridiens en rotation 3D
   1.8s -> 3.2s : Ouverture en écrin (hémisphère supérieur relevé) + lumière
   2.6s -> 4.5s : Apparition du logo v4-6 au cœur du rayonnement
   4.2s -> 6.0s : Ouverture vers le Hero Modèle 4 & mise en place sur .m4-hero-crest
   ========================================================================== */

(function () {
  'use strict';

  var DURATION = 6.0; // secondes

  var overlay = document.getElementById('intro-ecrin');
  var backdrop = document.getElementById('intro-ecrin-backdrop');
  var canvas = document.getElementById('intro-ecrin-canvas');
  var logoWrap = document.getElementById('intro-ecrin-logo-wrap');
  var skipBtn = document.getElementById('intro-ecrin-skip');
  var replayBtn = document.querySelector('[data-replay-intro]');
  var heroCrest = document.querySelector('.m4-hero-crest');

  if (!overlay || !canvas || !logoWrap) return;

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    overlay.hidden = true;
    return;
  }

  /* Utilitaires d'interpolation */
  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function smoothstep(a, b, x) {
    var t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  function easeOutCubic(t) { return 1 - Math.pow(1 - clamp01(t), 3); }
  function easeInOutCubic(t) {
    t = clamp01(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* Géométrie de la sphère divisée en 2 hémisphères (couvercle haut + base basse) */
  var MERIDIANS = 10;
  var PARALLELS_HALF = 3; // parallèles par hémisphère (hors équateur)
  var SEGS = 40;

  function buildHemisphereCurves(isTop) {
    var curves = [];
    var sign = isTop ? 1 : -1;
    var i, j, lon, lat, theta, r, y, pts;

    // Méridiens (du pôle jusqu'à l'équateur)
    for (i = 0; i < MERIDIANS; i++) {
      lon = (i / MERIDIANS) * Math.PI * 2;
      pts = [];
      for (j = 0; j <= SEGS / 2; j++) {
        theta = (j / (SEGS / 2)) * (Math.PI / 2); // 0 (pôle) -> PI/2 (équateur)
        pts.push({
          x: Math.sin(theta) * Math.cos(lon),
          y: sign * Math.cos(theta),
          z: Math.sin(theta) * Math.sin(lon)
        });
      }
      curves.push({ pts: pts, isRim: false });
    }

    // Parallèles intermédiaires
    for (i = 1; i <= PARALLELS_HALF; i++) {
      lat = sign * (i / (PARALLELS_HALF + 1)) * (Math.PI / 2);
      r = Math.cos(lat);
      y = Math.sin(lat);
      pts = [];
      for (j = 0; j <= SEGS; j++) {
        lon = (j / SEGS) * Math.PI * 2;
        pts.push({ x: r * Math.cos(lon), y: y, z: r * Math.sin(lon) });
      }
      curves.push({ pts: pts, isRim: false });
    }

    // Anneau équatorial (bordure dorée de l'écrin)
    pts = [];
    for (j = 0; j <= SEGS; j++) {
      lon = (j / SEGS) * Math.PI * 2;
      pts.push({ x: Math.cos(lon), y: sign * 0.004, z: Math.sin(lon) });
    }
    curves.push({ pts: pts, isRim: true });

    return curves;
  }

  var topCurves = buildHemisphereCurves(true);
  var botCurves = buildHemisphereCurves(false);

  /* Particules dorées qui s'élèvent de l'écrin ouvert */
  var particles = [];
  for (var p = 0; p < 34; p++) {
    particles.push({
      angle: (p / 34) * Math.PI * 2 + (p % 3) * 0.27,
      radius: 0.15 + ((p * 37) % 100) / 110,
      speed: 0.35 + ((p * 19) % 100) / 140,
      size: 1.2 + (p % 4) * 0.75,
      phase: (p * 0.43) % 1
    });
  }

  /* État d'animation */
  var rafId = null;
  var startTime = 0;
  var running = false;
  var W = 1;
  var H = 1;

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth || 1;
    H = window.innerHeight || 1;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  /* Transformations 3D */
  function rotY(p, a) {
    var c = Math.cos(a), s = Math.sin(a);
    return { x: p.x * c - p.z * s, y: p.y, z: p.x * s + p.z * c };
  }
  function rotX(p, a) {
    var c = Math.cos(a), s = Math.sin(a);
    return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
  }

  function drawHemisphere(curves, spinAngle, hingeAngle, isTop, baseTilt, sphereRadius, cx, cy, globalAlpha) {
    if (globalAlpha <= 0.005) return;

    var focal = sphereRadius * 4.2;

    for (var c = 0; c < curves.length; c++) {
      var curve = curves[c];
      var pts = curve.pts;

      for (var i = 0; i < pts.length - 1; i++) {
        var p0 = rotY(pts[i], spinAngle);
        var p1 = rotY(pts[i + 1], spinAngle);

        // Ouverture en écrin : charnière à l'arrière (z = -1, y = 0)
        if (isTop && hingeAngle > 0.0001) {
          p0 = { x: p0.x, y: p0.y, z: p0.z + 1.0 };
          p0 = rotX(p0, -hingeAngle);
          p0 = { x: p0.x, y: p0.y, z: p0.z - 1.0 };

          p1 = { x: p1.x, y: p1.y, z: p1.z + 1.0 };
          p1 = rotX(p1, -hingeAngle);
          p1 = { x: p1.x, y: p1.y, z: p1.z - 1.0 };
        } else if (!isTop && hingeAngle > 0.0001) {
          // Légère inclinaison de la base vers le spectateur pour présenter l'intérieur
          p0 = rotX(p0, hingeAngle * 0.12);
          p1 = rotX(p1, hingeAngle * 0.12);
        }

        // Inclinaison globale élégante (comme le Modèle 2)
        p0 = rotX(p0, baseTilt);
        p1 = rotX(p1, baseTilt);

        var s0 = focal / (focal - p0.z * sphereRadius);
        var s1 = focal / (focal - p1.z * sphereRadius);

        var x0 = cx + p0.x * sphereRadius * s0;
        var y0 = cy - p0.y * sphereRadius * s0;
        var x1 = cx + p1.x * sphereRadius * s1;
        var y1 = cy - p1.y * sphereRadius * s1;

        var depth = clamp01(((p0.z + p1.z) * 0.5 + 1.15) / 2.3);
        var alpha = (curve.isRim ? (0.38 + depth * 0.58) : (0.14 + depth * 0.55)) * globalAlpha;

        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.strokeStyle = curve.isRim
          ? 'rgba(231, 201, 131, ' + alpha.toFixed(3) + ')'
          : 'rgba(207, 166, 88, ' + alpha.toFixed(3) + ')';
        ctx.lineWidth = curve.isRim ? (1.6 + depth * 1.4) : (0.85 + depth * 0.85);
        ctx.stroke();
      }
    }
  }

  function drawLightBurst(cx, cy, sphereRadius, intensity, t) {
    if (intensity <= 0.005) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1. Halo central chaud (Crème doré -> Or -> Transparent)
    var maxR = sphereRadius * (1.35 + intensity * 1.45);
    var grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
    grad.addColorStop(0, 'rgba(245, 240, 230, ' + (0.72 * intensity).toFixed(3) + ')');
    grad.addColorStop(0.24, 'rgba(231, 201, 131, ' + (0.48 * intensity).toFixed(3) + ')');
    grad.addColorStop(0.55, 'rgba(207, 166, 88, ' + (0.18 * intensity).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(207, 166, 88, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
    ctx.fill();

    // 2. Rayons de lumière s'échappant vers le haut et les côtés de l'écrin
    var rayCount = 12;
    for (var r = 0; r < rayCount; r++) {
      var a = -Math.PI + (r / (rayCount - 1)) * Math.PI + Math.sin(t * 0.9 + r) * 0.04;
      var rayLen = sphereRadius * (1.4 + ((r * 29) % 10) * 0.14) * intensity;
      var spread = 0.065 + (r % 3) * 0.02;

      var rGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rayLen);
      rGrad.addColorStop(0, 'rgba(245, 240, 230, ' + (0.28 * intensity).toFixed(3) + ')');
      rGrad.addColorStop(0.45, 'rgba(231, 201, 131, ' + (0.12 * intensity).toFixed(3) + ')');
      rGrad.addColorStop(1, 'rgba(207, 166, 88, 0)');

      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - spread) * rayLen, cy + Math.sin(a - spread) * rayLen);
      ctx.lineTo(cx + Math.cos(a + spread) * rayLen, cy + Math.sin(a + spread) * rayLen);
      ctx.closePath();
      ctx.fill();
    }

    // 3. Poussières d'or ascendantes
    for (var i = 0; i < particles.length; i++) {
      var pt = particles[i];
      var progress = clamp01((t - 1.85) * pt.speed * 0.65 + pt.phase * 0.25);
      var px = cx + Math.cos(pt.angle) * sphereRadius * pt.radius * (0.6 + progress * 0.9);
      var py = cy + Math.sin(pt.angle) * sphereRadius * 0.32 - progress * sphereRadius * 1.15;
      var pAlpha = Math.sin(progress * Math.PI) * 0.75 * intensity;
      if (pAlpha > 0.01) {
        ctx.fillStyle = 'rgba(245, 240, 230, ' + pAlpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(px, py, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function finish(skipped) {
    if (!running) return;
    running = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    overlay.hidden = true;
    document.body.classList.remove('intro-ecrin-active');
    if (!skipped) {
      document.body.classList.add('intro-ecrin-landed');
      window.setTimeout(function () {
        document.body.classList.remove('intro-ecrin-landed');
      }, 900);
    }
  }

  function tick(now) {
    if (!running) return;
    var t = (now - startTime) / 1000;

    if (t >= DURATION) {
      finish(false);
      return;
    }

    ctx.clearRect(0, 0, W, H);

    var cx = W * 0.5;
    var cy = H * 0.5;
    var sphereRadius = Math.min(W, H) * 0.24;
    if (sphereRadius < 95) sphereRadius = 95;
    if (sphereRadius > 195) sphereRadius = 195;

    // 1. Rotation de la sphère (rapide et fluide au début, puis ralentit doucement à l'ouverture)
    var spinSpeedFactor = 1.0 - 0.68 * smoothstep(1.5, 2.5, t);
    var spinAngle = t * 0.95 * spinSpeedFactor + (t > 1.5 ? (t - 1.5) * 0.25 : 0);

    // 2. Ouverture en écrin (1.75s -> 3.15s) : couvercle pivote jusqu'à ~116°
    var openProgress = easeInOutCubic((t - 1.75) / 1.4);
    var hingeAngle = openProgress * 2.02;

    // 3. Opacité de la sphère (apparition douce 0->0.4s, disparition 3.7s->4.7s)
    var sphereIn = smoothstep(0.0, 0.45, t);
    var sphereOut = 1.0 - smoothstep(3.65, 4.65, t);
    var sphereAlpha = sphereIn * sphereOut;

    // 4. Intensité de la lumière jaillissante (1.85s -> pic 2.9s -> extinction 4.6s)
    var lightIn = easeOutCubic((t - 1.85) / 0.95);
    var lightOut = 1.0 - smoothstep(3.35, 4.75, t);
    var lightIntensity = lightIn * lightOut;

    // 5. Fond bleu nuit qui se dissipe pour révéler le Hero Modèle 4 (4.15s -> 5.65s)
    var backdropAlpha = 1.0 - smoothstep(4.15, 5.65, t);
    backdrop.style.opacity = backdropAlpha.toFixed(3);
    if (skipBtn) {
      skipBtn.style.opacity = (1.0 - smoothstep(4.2, 4.8, t)).toFixed(3);
    }

    // Dessin : base de l'écrin -> lumière -> couvercle
    var baseTilt = 0.26;
    drawHemisphere(botCurves, spinAngle, hingeAngle, false, baseTilt, sphereRadius, cx, cy, sphereAlpha);
    drawLightBurst(cx, cy - sphereRadius * 0.08, sphereRadius, lightIntensity, t);
    drawHemisphere(topCurves, spinAngle, hingeAngle, true, baseTilt, sphereRadius, cx, cy, sphereAlpha);

    // 6. Apparition du logo v4-6 au cœur de la lumière (2.5s -> 3.5s) puis vol vers .m4-hero-crest (4.25s -> 5.85s)
    var logoReveal = smoothstep(2.45, 3.35, t);
    var flyProgress = easeInOutCubic((t - 4.25) / 1.6);

    var showcaseSize = Math.min(W * 0.46, 220);
    var startX = cx;
    var startY = cy - sphereRadius * 0.04;

    var targetX = cx;
    var targetY = cy * 0.68;
    var targetSize = 148;

    if (heroCrest) {
      var rect = heroCrest.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        targetX = rect.left + rect.width * 0.5;
        targetY = rect.top + rect.height * 0.5;
        targetSize = rect.width;
      }
    }

    var curX = lerp(startX, targetX, flyProgress);
    var curY = lerp(startY, targetY, flyProgress);
    var curSize = lerp(showcaseSize * lerp(0.55, 1.0, easeOutCubic((t - 2.45) / 0.95)), targetSize, flyProgress);

    logoWrap.style.width = curSize.toFixed(1) + 'px';
    logoWrap.style.height = curSize.toFixed(1) + 'px';
    logoWrap.style.transform = 'translate3d(' + (curX - curSize * 0.5).toFixed(1) + 'px, ' + (curY - curSize * 0.5).toFixed(1) + 'px, 0)';
    logoWrap.style.opacity = logoReveal.toFixed(3);

    var glowStrength = Math.max(0, lightIntensity * 22 * (1 - flyProgress * 0.85));
    logoWrap.style.filter = glowStrength > 0.5
      ? 'drop-shadow(0 0 ' + glowStrength.toFixed(1) + 'px rgba(231, 201, 131, 0.75))'
      : 'none';

    rafId = window.requestAnimationFrame(tick);
  }

  function startIntro() {
    window.scrollTo(0, 0);
    document.body.classList.remove('intro-ecrin-landed');
    document.body.classList.add('intro-ecrin-active');
    overlay.hidden = false;
    backdrop.style.opacity = '1';
    logoWrap.style.opacity = '0';
    if (skipBtn) skipBtn.style.opacity = '1';
    resize();
    running = true;
    startTime = window.performance.now();
    if (rafId) window.cancelAnimationFrame(rafId);
    rafId = window.requestAnimationFrame(tick);
  }

  if (skipBtn) {
    skipBtn.addEventListener('click', function () { finish(true); });
  }
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && running) finish(true);
  });
  if (replayBtn) {
    replayBtn.addEventListener('click', function () { startIntro(); });
  }

  // Ne jouer l'intro qu'à l'entrée sur le site (une fois par session)
  var alreadySeen = false;
  try {
    alreadySeen = window.sessionStorage.getItem('miremont-intro-seen') === '1';
  } catch (e) {}

  function initIntro() {
    if (alreadySeen) {
      overlay.hidden = true;
      document.body.classList.remove('intro-ecrin-active');
      document.body.classList.add('intro-ecrin-landed');
      return;
    }
    try {
      window.sessionStorage.setItem('miremont-intro-seen', '1');
    } catch (e) {}
    startIntro();
  }

  // Lancer dès que la mise en page est prête
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initIntro);
  } else {
    initIntro();
  }
})();
