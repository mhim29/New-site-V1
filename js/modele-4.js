/* ==========================================================================
   MODÈLE 4 : CLUB PRIVÉ D'EXCEPTION — INTERACTIONS
   - Menu latéral translucide persistant pendant le scroll + sous-menus (RAC)
   - Titres cinétiques opposés & élargissement au scroll (Lansdowne Club)
   - Dézoom photo imperceptible + parallaxe douce (Phyllis Court / Lansdowne)
   - Accordéon d'images + FAQ expandable accessible WCAG 2.1
   - Film Hero à la demande (0 octet avant clic)
   ========================================================================== */

(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Menu latéral translucide persistant (peut rester ouvert pendant le scroll) */
  var sidenav = document.getElementById('m4-sidenav');
  var openBtn = document.querySelector('[data-m4-menu-open]');
  var closeBtn = document.querySelector('[data-m4-menu-close]');
  var mainPanel = document.getElementById('m4-nav-root');
  var subPanels = document.querySelectorAll('[data-m4-subpanel]');

  var showPanel = function (id) {
    if (!mainPanel) return;
    var isRoot = id === 'm4-nav-root';
    mainPanel.hidden = !isRoot;
    subPanels.forEach(function (p) {
      p.hidden = p.id !== id;
    });
  };

  if (sidenav && openBtn) {
    var toggleNav = function (open) {
      sidenav.hidden = !open;
      openBtn.setAttribute('aria-expanded', String(open));
      if (open) {
        showPanel('m4-nav-root');
        if (closeBtn) closeBtn.focus();
      } else {
        openBtn.focus();
      }
    };

    openBtn.addEventListener('click', function () {
      toggleNav(sidenav.hidden);
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        toggleNav(false);
      });
    }

    sidenav.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') toggleNav(false);
    });

    sidenav.querySelectorAll('[data-m4-open-sub]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        showPanel(btn.getAttribute('data-m4-open-sub'));
      });
    });

    sidenav.querySelectorAll('[data-m4-back]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        showPanel('m4-nav-root');
      });
    });

    /* Sur mobile uniquement, refermer le menu après clic sur un lien */
    sidenav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        if (window.innerWidth < 1024) {
          toggleNav(false);
        }
      });
    });
  }

  /* 2. Film Hero plein écran à la demande (zéro poids vidéo au chargement initial) */
  var filmBtn = document.querySelector('[data-m4-hero-film]');
  var muteBtn = document.querySelector('[data-m4-hero-mute]');
  var videoLayer = document.getElementById('m4-hero-video-layer');
  if (filmBtn && videoLayer) {
    var loaded = false;
    var active = false;
    var syncMuteUi = function (isMuted) {
      if (!muteBtn) return;
      muteBtn.setAttribute('aria-pressed', String(isMuted));
      muteBtn.setAttribute('aria-label', isMuted ? 'Réactiver le son du film' : 'Couper le son du film');
      var onIcon = muteBtn.querySelector('[data-icon-sound-on]');
      var offIcon = muteBtn.querySelector('[data-icon-sound-off]');
      if (onIcon) onIcon.hidden = isMuted;
      if (offIcon) offIcon.hidden = !isMuted;
    };
    filmBtn.addEventListener('click', function () {
      active = !active;
      if (active) {
        if (!loaded) {
          var v = document.createElement('video');
          v.muted = false;
          v.volume = 1;
          v.loop = true;
          v.playsInline = true;
          v.autoplay = true;
          var s = document.createElement('source');
          s.src = filmBtn.getAttribute('data-video-src');
          s.type = 'video/mp4';
          v.appendChild(s);
          videoLayer.appendChild(v);
          loaded = true;
        }
        videoLayer.hidden = false;
        if (muteBtn) muteBtn.hidden = false;
        var vid = videoLayer.querySelector('video');
        if (vid) {
          vid.play().catch(function () {});
          syncMuteUi(vid.muted);
        }
        filmBtn.textContent = 'Revenir à la photographie';
        filmBtn.setAttribute('aria-pressed', 'true');
      } else {
        var existing = videoLayer.querySelector('video');
        if (existing) existing.pause();
        videoLayer.hidden = true;
        if (muteBtn) muteBtn.hidden = true;
        filmBtn.textContent = 'Lancer le film du domaine';
        filmBtn.setAttribute('aria-pressed', 'false');
      }
    });
    if (muteBtn) {
      muteBtn.addEventListener('click', function () {
        var vid = videoLayer.querySelector('video');
        if (!vid) return;
        vid.muted = !vid.muted;
        syncMuteUi(vid.muted);
      });
    }
  }

  /* 3. Cinétique douce au scroll :
        - Dézoom hero imperceptible
        - Titres opposés & élargissement (Lansdowne)
        - Vrai Parallax bien visible sur les 3 bandeaux intercalaires
        - Glissement horizontal du bloc texte + révélation du mot vertical 90°
          qui passe du fond Crème (invisible) au-dessus de l'image (visible) */
  if (!prefersReduced) {
    var heroEl = document.getElementById('hero');
    var kineticEl = document.querySelector('[data-m4-kinetic]');
    var parallaxEls = Array.prototype.slice.call(document.querySelectorAll('[data-m4-parallax]'));
    var dezoomEls = Array.prototype.slice.call(document.querySelectorAll('[data-m4-dezoom]'));
    var slideEls = Array.prototype.slice.call(document.querySelectorAll('[data-m4-slide]'));
    var ticking = false;

    var updateScroll = function () {
      ticking = false;
      var vh = window.innerHeight || 800;

      /* Dézoom photo à peine perceptible sur le Hero */
      if (heroEl) {
        var hr = heroEl.getBoundingClientRect();
        var hp = Math.max(0, Math.min(1, -hr.top / Math.max(1, hr.height)));
        heroEl.style.setProperty('--hero-zoom', (1.08 - hp * 0.08).toFixed(4));
      }

      /* Titre Lansdowne : élargissement + glissement opposé gauche / droite */
      if (kineticEl) {
        var kr = kineticEl.getBoundingClientRect();
        var kp = Math.max(0, Math.min(1, (vh - kr.top) / (vh + kr.height)));
        var shift = (kp - 0.5) * 96;
        var track = 0.08 + kp * 0.14;
        kineticEl.style.setProperty('--slide-right', shift.toFixed(1) + 'px');
        kineticEl.style.setProperty('--slide-left', (-shift).toFixed(1) + 'px');
        kineticEl.style.setProperty('--title-track', track.toFixed(3) + 'em');
      }

      /* Bandeaux parallax : amplitude ample (+/- 125px) pour une profondeur bien perceptible */
      parallaxEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -80 || r.top > vh + 80) return;
        var progress = (r.top + r.height * 0.5) / vh; /* 1 en bas -> 0 en haut */
        var offset = (0.5 - progress) * 250;
        el.style.setProperty('--parallax-y', offset.toFixed(1) + 'px');
      });

      /* Dézoom très subtil sur les photos encadrées */
      dezoomEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var p = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
        el.style.setProperty('--img-dezoom', (1.07 - p * 0.07).toFixed(4));
      });

      /* Glissement Lansdowne : le bloc texte (et son mot 90° en Crème #F5F0E6)
         part décalé de 145px vers l'extérieur puis glisse vers l'image jusqu'à 0px.
         - Sur fond Crème : le mot Crème est naturellement invisible avant de croiser l'image.
         - Sur fond Bleu Nuit (data-m4-clip-navy) : un clip-path calculé au pixel près
           contre le bord réel de la photo masque tout ce qui dépasse encore sur le Bleu Nuit. */
      slideEls.forEach(function (el) {
        var band = el.closest('.m4-feature-band') || el;
        var r = band.getBoundingClientRect();
        var dir = el.getAttribute('data-m4-slide') === 'from-left' ? -1 : 1;
        var startY = vh * 0.96;
        var endY = vh * 0.28;
        var raw = (startY - r.top) / Math.max(1, startY - endY);
        var clamped = Math.max(0, Math.min(1, raw));
        var eased = 1 - Math.pow(1 - clamped, 3);
        var px = (1 - eased) * 145 * dir;
        el.style.setProperty('--copy-slide', px.toFixed(1) + 'px');

        var clipEl = el.querySelector('[data-m4-clip-navy]');
        if (clipEl) {
          var photoInner = band.querySelector('.m4-framed-photo-inner');
          if (photoInner) {
            var photoRect = photoInner.getBoundingClientRect();
            var wordRect = clipEl.getBoundingClientRect();
            var clipRight = Math.max(0, wordRect.right - photoRect.right);
            clipEl.style.clipPath = 'inset(0px ' + clipRight.toFixed(1) + 'px 0px 0px)';
          }
        }
      });
    };

    var onScroll = function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateScroll);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateScroll();
  }

  /* 4. Accordéon d'images tactile / clavier (Phyllis Court) */
  var accItems = document.querySelectorAll('[data-m4-acc-item]');
  accItems.forEach(function (item) {
    item.addEventListener('mouseenter', function () {
      accItems.forEach(function (other) { other.classList.remove('is-open'); });
      item.classList.add('is-open');
    });
    item.addEventListener('focus', function () {
      accItems.forEach(function (other) { other.classList.remove('is-open'); });
      item.classList.add('is-open');
    });
  });

  /* 5. FAQ sobre en 2 colonnes (accessible ARIA) */
  document.querySelectorAll('[data-m4-faq-btn]').forEach(function (btn) {
    var panelId = btn.getAttribute('aria-controls');
    var panel = panelId ? document.getElementById(panelId) : null;
    if (!panel) return;

    btn.addEventListener('click', function () {
      var willOpen = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(willOpen));
      panel.hidden = !willOpen;
    });
  });
})();
