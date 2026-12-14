/* ==========================================================================
   MODÈLE 2 — INTERACTIONS : ONGLETS ACCESSIBLES + MÉRIDIENS WEBGL DISCRETS
   Respect strict de prefers-reduced-motion et zéro impact sur la lisibilité
   ========================================================================== */

(function () {
  'use strict';

  /* 1. Onglets accessibles des 3 Vocations (ARIA tablist + flèches clavier) */
  var tablist = document.querySelector('[data-vocation-tabs]');
  if (tablist) {
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (t) {
      return document.getElementById(t.getAttribute('aria-controls'));
    });

    var activate = function (idx, moveFocus) {
      tabs.forEach(function (tab, i) {
        var isCurrent = i === idx;
        tab.setAttribute('aria-selected', String(isCurrent));
        tab.setAttribute('tabindex', isCurrent ? '0' : '-1');
        if (panels[i]) panels[i].hidden = !isCurrent;
      });
      if (moveFocus && tabs[idx]) tabs[idx].focus();
    };

    tabs.forEach(function (tab, idx) {
      tab.addEventListener('click', function () { activate(idx, false); });
      tab.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          activate((idx + 1) % tabs.length, true);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          activate((idx - 1 + tabs.length) % tabs.length, true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          activate(0, true);
        } else if (e.key === 'End') {
          e.preventDefault();
          activate(tabs.length - 1, true);
        }
      });
    });
  }

  /* 2. Globe de méridiens dorés WebGL ultra-discret (inspiré du sceau v4.5) */
  var canvas = document.getElementById('m2-meridians-webgl');
  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canvas || prefersReduced) return;

  var gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return;

  var vsSource = [
    'attribute vec3 aPos;',
    'uniform float uAngle;',
    'uniform float uAspect;',
    'varying float vDepth;',
    'void main() {',
    '  float c = cos(uAngle);',
    '  float s = sin(uAngle);',
    '  float x = aPos.x * c - aPos.z * s;',
    '  float z = aPos.x * s + aPos.z * c;',
    '  float tilt = 0.28;',
    '  float y = aPos.y * cos(tilt) - z * sin(tilt);',
    '  float z2 = aPos.y * sin(tilt) + z * cos(tilt);',
    '  vDepth = (z2 + 1.0) * 0.5;',
    '  gl_Position = vec4((x * 0.92) / uAspect + 0.32, y * 0.92 - 0.06, z2 * 0.5, 1.0);',
    '}'
  ].join('\n');

  var fsSource = [
    'precision mediump float;',
    'varying float vDepth;',
    'void main() {',
    '  float alpha = 0.14 + vDepth * 0.34;',
    '  gl_FragColor = vec4(0.812, 0.651, 0.345, alpha);',
    '}'
  ].join('\n');

  var compile = function (type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  };

  var vs = compile(gl.VERTEX_SHADER, vsSource);
  var fs = compile(gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) return;

  var prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

  /* Construire les segments de méridiens et parallèles d'une sphère fine */
  var verts = [];
  var segs = 48;
  var meridians = 8;
  var parallels = 5;
  var i, j, a0, a1, lat, lon;

  for (i = 0; i < meridians; i++) {
    lon = (i / meridians) * Math.PI;
    for (j = 0; j < segs; j++) {
      a0 = (j / segs) * Math.PI * 2;
      a1 = ((j + 1) / segs) * Math.PI * 2;
      verts.push(
        Math.sin(a0) * Math.cos(lon), Math.cos(a0), Math.sin(a0) * Math.sin(lon),
        Math.sin(a1) * Math.cos(lon), Math.cos(a1), Math.sin(a1) * Math.sin(lon)
      );
    }
  }

  for (i = 1; i <= parallels; i++) {
    lat = ((i / (parallels + 1)) - 0.5) * Math.PI;
    var r = Math.cos(lat);
    var y = Math.sin(lat);
    for (j = 0; j < segs; j++) {
      a0 = (j / segs) * Math.PI * 2;
      a1 = ((j + 1) / segs) * Math.PI * 2;
      verts.push(
        r * Math.cos(a0), y, r * Math.sin(a0),
        r * Math.cos(a1), y, r * Math.sin(a1)
      );
    }
  }

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);

  var aPos = gl.getAttribLocation(prog, 'aPos');
  var uAngle = gl.getUniformLocation(prog, 'uAngle');
  var uAspect = gl.getUniformLocation(prog, 'uAspect');
  var count = verts.length / 3;

  var resize = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth || 1;
    var h = canvas.clientHeight || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  var angle = 0;
  var rafId = null;

  var frame = function () {
    if (document.hidden) {
      rafId = null;
      return;
    }
    angle += 0.0018;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
    gl.uniform1f(uAngle, angle);
    gl.uniform1f(uAspect, (canvas.width || 1) / (canvas.height || 1));
    gl.drawArrays(gl.LINES, 0, count);
    rafId = window.requestAnimationFrame(frame);
  };

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && !rafId) {
      rafId = window.requestAnimationFrame(frame);
    }
  });

  rafId = window.requestAnimationFrame(frame);
})();
