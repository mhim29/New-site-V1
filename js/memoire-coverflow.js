(() => {
  const D = window.MEMOIRE_DATA;
  if (!D) return;

  // 1. Coverflow 3D + Fil d'or lumineux chronologique
  const track = document.getElementById('cfTrack');
  const dotsWrap = document.getElementById('cfDots');
  const threadWrap = document.getElementById('cfThread');
  const threadFill = document.getElementById('cfThreadFill');
  let activeIdx = 0;

  const cards = D.lignee.map((item, idx) => {
    const el = document.createElement('article');
    el.className = 'cf-card';
    el.innerHTML = `
      <div class="cf-card-media"><img src="${item.photo}" alt="${item.nom}" loading="lazy" /></div>
      <div class="cf-card-body">
        <div class="cf-year">${item.annee}</div>
        <h3 class="cf-name">${item.nom}</h3>
        <p class="cf-text">${item.resume}</p>
        <div class="cf-footer">
          <span class="cf-pill">${item.dates}</span>
          <span>${item.generation}</span>
        </div>
      </div>
    `;
    el.addEventListener('click', () => { activeIdx = idx; updateCoverflow(); });
    track.appendChild(el);
    return el;
  });

  const stepBtns = D.lignee.map((item, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cf-step-btn';
    b.innerHTML = `<span class="cf-step-pearl" aria-hidden="true"></span><span>${item.annee}</span>`;
    b.addEventListener('click', () => { activeIdx = idx; updateCoverflow(); });
    threadWrap.appendChild(b);
    return b;
  });

  const dots = D.lignee.map((_, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cf-dot';
    b.setAttribute('aria-label', `Étape ${idx + 1}`);
    b.addEventListener('click', () => { activeIdx = idx; updateCoverflow(); });
    dotsWrap.appendChild(b);
    return b;
  });

  function updateCoverflow() {
    cards.forEach((card, i) => {
      const offset = i - activeIdx;
      const abs = Math.abs(offset);
      const tx = offset * 245;
      const tz = -abs * 140;
      const rotY = offset === 0 ? 0 : (offset < 0 ? 34 : -34);
      const scale = offset === 0 ? 1 : Math.max(0.72, 1 - abs * 0.13);
      const opacity = abs > 2 ? 0 : (offset === 0 ? 1 : Math.max(0.35, 1 - abs * 0.28));

      card.style.transform = `translate3d(${tx}px, 0, ${tz}px) rotateY(${rotY}deg) scale(${scale})`;
      card.style.opacity = opacity;
      card.style.zIndex = 20 - abs;
      card.style.pointerEvents = abs > 2 ? 'none' : 'auto';
    });

    dots.forEach((d, i) => d.classList.toggle('active', i === activeIdx));
    stepBtns.forEach((b, i) => {
      b.classList.toggle('active', i === activeIdx);
      b.classList.toggle('lit', i <= activeIdx);
    });
    const pct = D.lignee.length > 1 ? (activeIdx / (D.lignee.length - 1)) * 100 : 100;
    threadFill.style.width = `${pct}%`;
  }

  document.getElementById('cfPrev').addEventListener('click', () => {
    activeIdx = (activeIdx - 1 + D.lignee.length) % D.lignee.length;
    updateCoverflow();
  });
  document.getElementById('cfNext').addEventListener('click', () => {
    activeIdx = (activeIdx + 1) % D.lignee.length;
    updateCoverflow();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { activeIdx = (activeIdx - 1 + D.lignee.length) % D.lignee.length; updateCoverflow(); }
    if (e.key === 'ArrowRight') { activeIdx = (activeIdx + 1) % D.lignee.length; updateCoverflow(); }
  });
  updateCoverflow();

  // 2. Galerie Archives familiales (format Modèle 4 « Club Privé ») + Lightbox
  const albumGrid = document.getElementById('albumGrid');
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lbImg');
  const lbCap = document.getElementById('lbCap');

  D.album.forEach((p) => {
    const fig = document.createElement('figure');
    fig.className = `m4-gal-tile ${p.tileClass || 'm4-gal-d'}`;
    fig.innerHTML = `<img src="${p.photo}" alt="${p.legende}" loading="lazy" /><figcaption>${p.legende}</figcaption>`;
    fig.addEventListener('click', () => {
      lbImg.src = p.photo;
      lbImg.alt = p.legende;
      lbCap.textContent = p.legende;
      lightbox.classList.add('open');
    });
    albumGrid.appendChild(fig);
  });

  document.getElementById('lbClose').addEventListener('click', () => lightbox.classList.remove('open'));
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.classList.remove('open'); });

  // 3. Blasons d'origine
  const blasonsGrid = document.getElementById('blasonsGrid');
  D.blasons.forEach((b) => {
    const card = document.createElement('article');
    card.className = 'blason-card';
    card.innerHTML = `
      <img src="${b.image}" alt="${b.famille}" loading="lazy" />
      <h3>${b.famille}</h3>
      <p>${b.armoiries}</p>
    `;
    blasonsGrid.appendChild(card);
  });
})();