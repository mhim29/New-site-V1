(() => {
  const allMembers = Array.isArray(window.COMITE_DATA) ? window.COMITE_DATA : [];
  const honneurMembers = Array.isArray(window.HONNEUR_DATA) ? window.HONNEUR_DATA : [];

  const wheelRing = document.getElementById('wheelRing');
  const wheelStage = document.getElementById('wheelStage');
  const directoryView = document.getElementById('directoryView');
  const sectorFilters = document.getElementById('sectorFilters');
  const wheelCenterTitle = document.getElementById('wheelCenterTitle');
  const countBadge = document.getElementById('memberCount');
  const btnWheel = document.getElementById('btnWheel');
  const btnDir = document.getElementById('btnDir');
  const marraineSlot = document.getElementById('marraineSlot');
  const honneurGrid = document.getElementById('honneurGrid');

  const backdrop = document.getElementById('focusBackdrop');
  const focusCard = document.getElementById('focusCard');
  const focusPhoto = document.getElementById('focusPhoto');
  const focusName = document.getElementById('focusName');
  const focusRole = document.getElementById('focusRole');
  const focusSummary = document.getElementById('focusSummary');
  const focusBio = document.getElementById('focusBio');
  const stepBadge = document.getElementById('stepBadge');
  const ctaHint = document.getElementById('ctaHint');

  let activeSector = 'Tous';
  let filteredMembers = [...allMembers];

  let angle = 0;
  const velocity = 0.0022;
  let isHovering = false;
  let isDragging = false;
  let dragStartX = 0;
  let dragMoved = false;
  let clickStage = 0;
  const cards = [];

  function buildSectorFilters() {
    const sectors = ['Tous', ...Array.from(new Set(allMembers.map(m => m.secteur).filter(Boolean)))];
    sectorFilters.innerHTML = '';
    sectors.forEach((sec) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-chip' + (sec === activeSector ? ' active' : '');
      btn.textContent = sec;
      btn.addEventListener('click', () => {
        activeSector = sec;
        filteredMembers = sec === 'Tous' ? [...allMembers] : allMembers.filter(m => m.secteur === sec);
        angle = 0;
        buildSectorFilters();
        updateCenterLabel();
        buildWheel();
        buildDirectory();
      });
      sectorFilters.appendChild(btn);
    });
  }

  function updateCenterLabel() {
    if (wheelCenterTitle) {
      wheelCenterTitle.textContent = activeSector === 'Tous' ? 'Le Cercle' : activeSector;
    }
    if (countBadge) {
      const n = filteredMembers.length;
      countBadge.textContent = `${n} membre${n > 1 ? 's' : ''}`;
    }
  }

  function buildWheel() {
    wheelRing.innerHTML = '';
    cards.length = 0;
    filteredMembers.forEach((m, idx) => {
      const el = document.createElement('div');
      el.className = 'member-card';
      el.innerHTML = `
        <div class="member-tooltip">
          <strong>${m.nom}</strong>
          <span>${m.fonction}</span>
        </div>
        <div class="member-card-inner">
          <img src="${m.photo}" alt="${m.nom}" loading="lazy" />
        </div>
      `;
      el.addEventListener('mouseenter', () => { isHovering = true; });
      el.addEventListener('mouseleave', () => { isHovering = false; });
      el.addEventListener('click', (e) => {
        if (dragMoved) return;
        e.stopPropagation();
        openMemberSummary(m);
      });
      wheelRing.appendChild(el);
      cards.push({ el, idx });
    });
  }

  function buildDirectory() {
    directoryView.innerHTML = '';
    filteredMembers.forEach((m) => {
      const card = document.createElement('article');
      card.className = 'dir-card';
      card.innerHTML = `
        <img src="${m.photo}" alt="${m.nom}" loading="lazy" />
        <h4>${m.nom}</h4>
        <p>${m.fonction}</p>
      `;
      card.addEventListener('click', () => openMemberSummary(m));
      directoryView.appendChild(card);
    });
  }

  function buildHonneur() {
    const marraine = honneurMembers.find(m => m.marraine);
    const others = honneurMembers.filter(m => !m.marraine);

    if (marraine && marraineSlot) {
      marraineSlot.innerHTML = `
        <article class="marraine-card" tabindex="0">
          <div class="marraine-media">
            <img src="${marraine.photo}" alt="${marraine.nom}" loading="lazy" />
          </div>
          <div class="marraine-content">
            <span class="honneur-tag">Marraine du Cercle</span>
            <h3>${marraine.nom}</h3>
            <p>${marraine.resume}</p>
            <span class="honneur-cta">Découvrir la biographie</span>
          </div>
        </article>
      `;
      marraineSlot.querySelector('.marraine-card').addEventListener('click', () => openMemberSummary(marraine));
    }

    if (honneurGrid) {
      honneurGrid.innerHTML = '';
      others.forEach((m) => {
        const card = document.createElement('article');
        card.className = 'honneur-card';
        card.tabIndex = 0;
        card.innerHTML = `
          <div class="honneur-media">
            <img src="${m.photo}" alt="${m.nom}" loading="lazy" />
          </div>
          <div class="honneur-card-body">
            <h4>${m.nom}</h4>
            <p class="honneur-role">Membre d'Honneur</p>
            <p class="honneur-keywords">${m.motsCles || ''}</p>
            <span class="honneur-cta">Lire le portrait</span>
          </div>
        `;
        card.addEventListener('click', () => openMemberSummary(m));
        honneurGrid.appendChild(card);
      });
    }
  }

  function openMemberSummary(member) {
    clickStage = 1;
    focusPhoto.src = member.photo;
    focusPhoto.alt = member.nom;
    focusName.textContent = member.nom;
    focusRole.textContent = member.secteur ? `${member.fonction} · ${member.secteur}` : member.fonction;
    focusSummary.textContent = member.resume;
    focusBio.textContent = member.bio || `${member.resume}\n\nMembre du Cercle International du Château de Miremont.`;
    stepBadge.textContent = '1er clic · Aperçu';
    ctaHint.textContent = 'Cliquer sur la fiche pour la biographie complète →';
    focusCard.classList.remove('expanded');
    backdrop.classList.add('open');
  }

  function advanceClickStage() {
    if (clickStage === 1) {
      clickStage = 2;
      focusCard.classList.add('expanded');
      stepBadge.textContent = '2e clic · Biographie complète';
      ctaHint.textContent = 'Cliquer à nouveau pour refermer ↺';
    } else if (clickStage === 2) {
      closeOverlay();
    }
  }

  function closeOverlay() {
    clickStage = 0;
    backdrop.classList.remove('open');
    focusCard.classList.remove('expanded');
  }

  focusCard.addEventListener('click', (e) => {
    e.stopPropagation();
    advanceClickStage();
  });
  backdrop.addEventListener('click', closeOverlay);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && clickStage > 0) closeOverlay();
  });

  wheelStage.addEventListener('pointerdown', (e) => {
    isDragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
  });
  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    if (Math.abs(dx) > 5) dragMoved = true;
    dragStartX = e.clientX;
    angle += dx * 0.0045;
  });
  window.addEventListener('pointerup', () => { isDragging = false; });
  wheelStage.addEventListener('wheel', (e) => {
    if (clickStage > 0) return;
    e.preventDefault();
    angle += (e.deltaY + e.deltaX) * 0.0008;
  }, { passive: false });

  btnWheel.addEventListener('click', () => {
    btnWheel.classList.add('active');
    btnDir.classList.remove('active');
    wheelStage.classList.remove('hidden');
    directoryView.classList.remove('active');
  });
  btnDir.addEventListener('click', () => {
    btnDir.classList.add('active');
    btnWheel.classList.remove('active');
    wheelStage.classList.add('hidden');
    directoryView.classList.add('active');
  });

  function render() {
    if (!isHovering && !isDragging && clickStage === 0) {
      angle += velocity;
    }
    const n = cards.length || 1;
    const rx = Math.min(window.innerWidth * 0.39, 440);
    const ry = Math.min(window.innerWidth * 0.13, 145);
    const tilt = -0.12;

    for (let i = 0; i < n; i++) {
      const a = angle + (i / n) * Math.PI * 2;
      const x0 = Math.cos(a) * rx;
      const y0 = Math.sin(a) * ry;
      const x = x0 * Math.cos(tilt) - y0 * Math.sin(tilt);
      const y = x0 * Math.sin(tilt) + y0 * Math.cos(tilt);

      const depth = (Math.sin(a) + 1) / 2;
      const scale = 0.56 + depth * 0.62;
      const opacity = 0.32 + depth * 0.68;
      const zIndex = Math.round(depth * 100);

      const el = cards[i].el;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = zIndex;
    }

    requestAnimationFrame(render);
  }

  buildSectorFilters();
  updateCenterLabel();
  buildWheel();
  buildDirectory();
  buildHonneur();
  requestAnimationFrame(render);
})();


