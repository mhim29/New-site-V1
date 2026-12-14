/* ==========================================================================
   MEMBRES D'HONNEUR — ESPRIT DU CERCLE
   Portraits en cercle · 1er clic = modale biographie complète · 2e clic = ferme
   ========================================================================== */
(function () {
  'use strict';

  var marraineSlot = document.getElementById('marraine-slot');
  var grid = document.getElementById('honneur-grid');
  if (!grid || !window.HONNEUR_DATA) return;

  function formatBioParagraphs(text) {
    return (text || '')
      .split(/\n\n+/)
      .filter(Boolean)
      .map(function (p) { return '<p>' + p.replace(/\n/g, '<br>') + '</p>'; })
      .join('');
  }

  /* Création unique de la modale centrée sur fond flouté */
  var backdrop = document.createElement('div');
  backdrop.className = 'honneur-modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'hm-name');
  backdrop.hidden = true;
  backdrop.innerHTML =
    '<div class="honneur-modal-card">' +
      '<div class="honneur-modal-body">' +
        '<div class="honneur-modal-avatar"><img id="hm-img" src="" alt=""></div>' +
        '<div>' +
          '<span class="honneur-modal-pill">Biographie complète</span>' +
          '<h3 id="hm-name" class="honneur-modal-name"></h3>' +
          '<p id="hm-role" class="honneur-modal-role"></p>' +
          '<p id="hm-resume" class="honneur-modal-resume"></p>' +
          '<div id="hm-bio" class="honneur-modal-bio"></div>' +
        '</div>' +
      '</div>' +
      '<div class="honneur-modal-foot">' +
        '<span>Échap ou clic extérieur pour fermer</span>' +
        '<span class="honneur-modal-close-hint">Cliquer à nouveau pour refermer ↺</span>' +
      '</div>' +
    '</div>';
  document.body.appendChild(backdrop);

  var hmImg = document.getElementById('hm-img');
  var hmName = document.getElementById('hm-name');
  var hmRole = document.getElementById('hm-role');
  var hmResume = document.getElementById('hm-resume');
  var hmBio = document.getElementById('hm-bio');

  function closeModal() {
    backdrop.hidden = true;
    document.body.style.overflow = '';
  }

  function openModal(m) {
    hmImg.src = m.photo;
    hmImg.alt = m.nom;
    hmName.textContent = m.nom;
    hmRole.textContent = m.fonction || '';
    hmResume.textContent = m.resume || '';
    hmResume.hidden = !m.resume;
    hmBio.innerHTML = formatBioParagraphs(m.bio || '');
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  /* 2e clic (sur la carte modale ou sur l'arrière-plan) ou Échap = ferme */
  backdrop.addEventListener('click', closeModal);
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !backdrop.hidden) closeModal();
  });

  function bindCard(card, member) {
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.addEventListener('click', function () { openModal(member); });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openModal(member);
      }
    });
  }

  window.HONNEUR_DATA.forEach(function (m) {
    var imgSrc = m.photo;

    if (m.marraine && marraineSlot) {
      var mCard = document.createElement('article');
      mCard.className = 'marraine-card';
      mCard.innerHTML =
        '<div class="honneur-avatar"><img src="' + imgSrc + '" alt="' + m.nom + '" loading="lazy"></div>' +
        '<div>' +
          '<span class="honneur-tag">Marraine d\'Honneur</span>' +
          '<h3>' + m.nom + '</h3>' +
          '<p class="honneur-role">' + m.fonction + '</p>' +
          '<span class="honneur-cta">Lire la biographie</span>' +
        '</div>';
      marraineSlot.appendChild(mCard);
      bindCard(mCard, m);
      return;
    }

    var card = document.createElement('article');
    card.className = 'honneur-card';
    card.innerHTML =
      '<div class="honneur-avatar"><img src="' + imgSrc + '" alt="' + m.nom + '" loading="lazy"></div>' +
      '<h3>' + m.nom + '</h3>' +
      '<p class="honneur-role">' + m.fonction + '</p>' +
      '<span class="honneur-cta">Lire la biographie</span>';
    grid.appendChild(card);
    bindCard(card, m);
  });
})();

