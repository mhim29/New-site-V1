/* ==========================================================================
   SCRIPTS PARTAGÉS — CERCLE INTERNATIONAL – CHÂTEAU DE MIREMONT
   Navigation accessible, carrousels WCAG 2.1, vidéo à la demande, scroll reveal
   ========================================================================== */

(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReduced) {
    document.documentElement.classList.add('js-ready');
  }

  /* 1. En-tête réactif au défilement */
  var header = document.querySelector('[data-site-header]');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 36);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* 2. Menus déroulants accessibles (clavier + clic extérieur + Échap) */
  var dropdowns = document.querySelectorAll('[data-dropdown]');
  var closeAllDropdowns = function (except) {
    dropdowns.forEach(function (dd) {
      if (dd === except) return;
      var btn = dd.querySelector('[data-dropdown-btn]');
      var panel = dd.querySelector('[data-dropdown-panel]');
      if (btn && panel) {
        btn.setAttribute('aria-expanded', 'false');
        panel.hidden = true;
      }
    });
  };

  dropdowns.forEach(function (dd) {
    var btn = dd.querySelector('[data-dropdown-btn]');
    var panel = dd.querySelector('[data-dropdown-panel]');
    if (!btn || !panel) return;

    btn.addEventListener('click', function () {
      var willOpen = btn.getAttribute('aria-expanded') !== 'true';
      closeAllDropdowns(dd);
      btn.setAttribute('aria-expanded', String(willOpen));
      panel.hidden = !willOpen;
    });

    dd.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        btn.setAttribute('aria-expanded', 'false');
        panel.hidden = true;
        btn.focus();
      }
    });
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-dropdown]')) {
      closeAllDropdowns(null);
    }
  });

  /* 3. Menu mobile avec masquage strict (hidden / visibility: hidden) */
  var mobileOpenBtn = document.querySelector('[data-mobile-open]');
  var mobileCloseBtn = document.querySelector('[data-mobile-close]');
  var mobileDrawer = document.querySelector('[data-mobile-drawer]');

  if (mobileOpenBtn && mobileDrawer) {
    var setMobileOpen = function (open) {
      mobileOpenBtn.setAttribute('aria-expanded', String(open));
      mobileDrawer.hidden = !open;
      document.body.style.overflow = open ? 'hidden' : '';
      if (open && mobileCloseBtn) {
        mobileCloseBtn.focus();
      } else if (!open) {
        mobileOpenBtn.focus();
      }
    };

    mobileOpenBtn.addEventListener('click', function () {
      setMobileOpen(mobileDrawer.hidden);
    });

    if (mobileCloseBtn) {
      mobileCloseBtn.addEventListener('click', function () {
        setMobileOpen(false);
      });
    }

    mobileDrawer.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMobileOpen(false);
    });

    mobileDrawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setMobileOpen(false);
      });
    });
  }

  /* 4. Sélecteur de langue FR / EN / DE / HI (retour discret en maquette) */
  var langSelects = document.querySelectorAll('[data-lang-select]');
  var langToast = document.querySelector('[data-lang-toast]');
  var langLabels = {
    fr: 'Version française affichée (FR)',
    en: 'English version ready for full site build (EN)',
    de: 'Deutsche Version für die vollständige Umsetzung vorgesehen (DE)',
    hi: 'हिन्दी संस्करण पूर्ण निर्माण के लिए तैयार (HI)'
  };
  var toastTimer = null;

  langSelects.forEach(function (sel) {
    sel.addEventListener('change', function () {
      var val = sel.value;
      langSelects.forEach(function (other) { other.value = val; });
      if (langToast) {
        langToast.textContent = langLabels[val] || '';
        langToast.hidden = false;
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(function () {
          langToast.hidden = true;
        }, 3200);
      }
    });
  });

  /* 5. Apparitions discrètes au scroll (IntersectionObserver + filet de sécurité) */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if (revealEls.length) {
    if (prefersReduced || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.14, rootMargin: '0px 0px -30px 0px' });

      revealEls.forEach(function (el) { io.observe(el); });
    }
  }

  /* 6. Carrousel WCAG 2.1 : clavier (flèches), Pause/Lecture, statut accessible */
  document.querySelectorAll('[data-miremont-carousel]').forEach(function (root) {
    var track = root.querySelector('[data-carousel-track]');
    var slides = track ? Array.prototype.slice.call(track.children) : [];
    var n = slides.length;
    if (n < 2) return;

    var prevBtn = root.querySelector('[data-carousel-prev]');
    var nextBtn = root.querySelector('[data-carousel-next]');
    var toggleBtn = root.querySelector('[data-carousel-toggle]');
    var dotsWrap = root.querySelector('[data-carousel-dots]');
    var statusEl = root.querySelector('[data-carousel-status]');
    var autoplay = root.getAttribute('data-autoplay') === 'true' && !prefersReduced;
    var intervalMs = parseInt(root.getAttribute('data-interval'), 10) || 6000;

    var index = 0;
    var playing = autoplay;
    var timer = null;
    var dots = [];

    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      dots = slides.map(function (_, idx) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'm-carousel-dot';
        b.setAttribute('aria-label', 'Diapositive ' + (idx + 1) + ' sur ' + n);
        b.addEventListener('click', function () {
          go(idx);
          if (playing) restart();
        });
        dotsWrap.appendChild(b);
        return b;
      });
    }

    var render = function () {
      track.style.transform = 'translateX(' + (-index * 100) + '%)';
      slides.forEach(function (s, idx) {
        s.setAttribute('aria-hidden', String(idx !== index));
      });
      dots.forEach(function (d, idx) {
        if (idx === index) {
          d.setAttribute('aria-current', 'true');
        } else {
          d.removeAttribute('aria-current');
        }
      });
      if (statusEl) {
        statusEl.textContent = 'Diapositive ' + (index + 1) + ' sur ' + n;
      }
    };

    var go = function (k) {
      index = ((k % n) + n) % n;
      render();
    };

    var stop = function () {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    var start = function () {
      stop();
      if (!playing || document.hidden) return;
      timer = window.setInterval(function () { go(index + 1); }, intervalMs);
    };

    var restart = function () {
      stop();
      start();
    };

    var updateToggleUI = function () {
      if (!toggleBtn) return;
      toggleBtn.setAttribute('aria-pressed', String(!playing));
      toggleBtn.textContent = playing ? 'Pause' : 'Lecture';
    };

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        go(index - 1);
        if (playing) restart();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        go(index + 1);
        if (playing) restart();
      });
    }
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        playing = !playing;
        updateToggleUI();
        if (playing) start(); else stop();
      });
      updateToggleUI();
    }

    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(index + 1);
        if (playing) restart();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(index - 1);
        if (playing) restart();
      }
    });

    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', start);
    root.addEventListener('focusin', stop);
    root.addEventListener('focusout', start);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });

    render();
    if (playing) start();
  });

  /* 7. Vidéo à la demande (évite de charger 54 Mo au chargement initial) */
  document.querySelectorAll('[data-video-facade]').forEach(function (box) {
    var btn = box.querySelector('[data-video-play]');
    var src = box.getAttribute('data-video-src');
    var poster = box.getAttribute('data-video-poster');
    if (!btn || !src) return;

    btn.addEventListener('click', function () {
      var video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.autoplay = true;
      video.preload = 'metadata';
      if (poster) video.poster = poster;

      var source = document.createElement('source');
      source.src = src;
      source.type = 'video/mp4';
      video.appendChild(source);

      box.innerHTML = '';
      box.appendChild(video);
      video.focus();
    });
  });
})();
