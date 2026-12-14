/* ==========================================================================
   SCRIPT GLOBAL — CERCLE INTERNATIONAL DU CHÂTEAU DE MIREMONT
   FR/EN, Newsletter, Carte RGPD, Filtres Nos News, Intranet Affaires
   ========================================================================== */

(function () {
  'use strict';

  /* 1. Sélecteur de langue FR / EN */
  var langSelect = document.querySelector('[data-lang-select]');
  var applyLang = function (lang) {
    var safeLang = lang === 'en' ? 'en' : 'fr';
    document.documentElement.lang = safeLang;
    try { localStorage.setItem('miremont-lang', safeLang); } catch (e) {}
    document.querySelectorAll('[data-fr][data-en]').forEach(function (el) {
      el.textContent = el.getAttribute('data-' + safeLang);
    });
    if (langSelect) langSelect.value = safeLang;
  };

  if (langSelect) {
    var saved = 'fr';
    try { saved = localStorage.getItem('miremont-lang') || 'fr'; } catch (e) {}
    applyLang(saved);
    langSelect.addEventListener('change', function () {
      applyLang(langSelect.value);
    });
  }

  /* 2. Formulaire Newsletter */
  document.querySelectorAll('[data-newsletter-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.querySelector('input[type="email"]');
      var status = form.querySelector('[data-form-status]');
      if (!input || !input.value.trim()) return;
      if (status) {
        status.textContent = document.documentElement.lang === 'en'
          ? 'Thank you. Your subscription request has been recorded.'
          : 'Merci. Votre inscription à la lettre privée du Cercle a bien été enregistrée.';
      }
      input.value = '';
    });
  });

  /* 3. Formulaire de contact (e-mail uniquement) */
  var contactForm = document.querySelector('[data-contact-form]');
  if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = contactForm.querySelector('[data-form-status]');
      if (status) {
        status.textContent = document.documentElement.lang === 'en'
          ? 'Your message is ready to be sent to info@cercle.international.du.chateau.de.miremont.be.'
          : 'Votre message a bien été préparé pour info@cercle.international.du.chateau.de.miremont.be (branchement serveur à activer à la mise en ligne).';
      }
      contactForm.reset();
    });
  }

  /* 4. Carte Google Maps RGPD (chargement au clic) */
  var mapBtn = document.querySelector('[data-load-map]');
  if (mapBtn) {
    mapBtn.addEventListener('click', function () {
      var box = mapBtn.closest('.map-consent-box');
      if (!box) return;
      box.innerHTML = '<iframe title="Carte du Château de Miremont — 20 chaussée de Marche, 7181 Feluy" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=20+Chauss%C3%A9e+de+Marche,+7181+Feluy,+Belgique&output=embed"></iframe>';
    });
  }

  /* 5. Filtres de catégories sur Nos News */
  var filterBtns = document.querySelectorAll('[data-news-filter]');
  var newsItems = document.querySelectorAll('[data-news-category]');
  if (filterBtns.length && newsItems.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-news-filter');
        filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        newsItems.forEach(function (item) {
          var match = cat === 'all' || item.getAttribute('data-news-category') === cat;
          item.hidden = !match;
        });
      });
    });
  }

  /* 6. Intranet Affaires (portail membre de démonstration) */
  var loginForm = document.querySelector('[data-intranet-login]');
  var gate = document.getElementById('intranet-gate');
  var board = document.getElementById('intranet-board');
  if (loginForm && gate && board) {
    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      gate.hidden = true;
      board.hidden = false;
      board.scrollIntoView({ behavior: 'smooth' });
    });
  }

  var dealForm = document.querySelector('[data-deal-form]');
  var dealList = document.getElementById('intranet-deals-list');
  if (dealForm && dealList) {
    dealForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var title = dealForm.querySelector('#deal-title').value.trim();
      var cat = dealForm.querySelector('#deal-category').value;
      var desc = dealForm.querySelector('#deal-desc').value.trim();
      if (!title || !desc) return;

      var article = document.createElement('article');
      article.className = 'deal-card';
      article.innerHTML =
        '<span class="deal-tag"></span>' +
        '<h3></h3>' +
        '<p></p>' +
        '<small>Publié à l\'instant · Espace Membre (aperçu local)</small>';
      article.querySelector('.deal-tag').textContent = cat;
      article.querySelector('h3').textContent = title;
      article.querySelector('p').textContent = desc;
      dealList.prepend(article);
      dealForm.reset();
    });
  }

  /* 7. Lecture vidéo à la demande (Le Journal du Cercle) */
  document.querySelectorAll('[data-inline-video]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var box = btn.closest('.video-thumb-box');
      if (!box) return;
      var src = btn.getAttribute('data-inline-video');
      var poster = btn.getAttribute('data-poster') || '';
      box.innerHTML = '';
      var v = document.createElement('video');
      v.controls = true;
      v.autoplay = true;
      v.playsInline = true;
      if (poster) v.poster = poster;
      var s = document.createElement('source');
      s.src = src;
      s.type = 'video/mp4';
      v.appendChild(s);
      box.appendChild(v);
      v.play().catch(function () {});
    });
  });
})();

