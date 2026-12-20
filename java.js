// animasi nav dan interaksi halaman
document.addEventListener('DOMContentLoaded', () => {
  const navLinks = document.querySelectorAll('nav a');
  const statusText = document.getElementById('statusText');
  const currentYear = document.getElementById('currentYear');
  const pesanInput = document.getElementById('pesan');
  const charCount = document.getElementById('charCount');
  const contactForm = document.getElementById('contactForm');
  const formMessage = document.getElementById('formMessage');
  const backToTopButton = document.getElementById('backtotop');

  if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
  }

  if (backToTopButton) {
    backToTopButton.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  const shardLayer = document.createElement('div');
  shardLayer.className = 'shard-layer';
  document.body.appendChild(shardLayer);

  function simpleShatter(link) {
    if (link.dataset.shattered === 'true') return;
    link.dataset.shattered = 'true';

    const rect = link.getBoundingClientRect();
    link.classList.remove('is-reforming');
    link.classList.add('is-broken');

    const cols = 4;
    const rows = 2;
    const pieceW = rect.width / cols;
    const pieceH = rect.height / rows;
    const pieces = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const el = document.createElement('div');
        el.className = 'shard';
        el.style.width = Math.max(6, pieceW - 2) + 'px';
        el.style.height = Math.max(6, pieceH - 2) + 'px';
        el.style.left = rect.left + c * pieceW + 'px';
        el.style.top = rect.top + r * pieceH + 'px';
        el.style.background = (r + c) % 2 === 0 ? '#fef6d4' : '#F5CD2F';
        shardLayer.appendChild(el);

        const dirX = (c - (cols - 1) / 2) * 1.4 + (Math.random() - 0.5) * 2;
        const dirY = (r - (rows - 1) / 2) * 1.2 - 1.5 - Math.random() * 1.5;

        pieces.push({
          el,
          x: 0,
          y: 0,
          vx: dirX,
          vy: dirY,
          rot: 0,
          vRot: (Math.random() - 0.5) * 14,
          opacity: 1
        });
      }
    }

    const start = performance.now();
    const frameDuration = 1000 / 60;

    function animate(now) {
      const elapsed = now - start;
      const frame = elapsed / frameDuration;

      for (const p of pieces) {
        p.x = p.vx * frame;
        p.y = p.vy * frame + 0.12 * frame * frame;
        p.rot = p.vRot * frame;
        p.opacity = Math.max(0, 1 - Math.max(0, elapsed - 200) / 450);

        p.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) rotate(${p.rot.toFixed(1)}deg)`;
        p.el.style.opacity = p.opacity.toFixed(2);
      }

      if (elapsed < 650) {
        requestAnimationFrame(animate);
      } else {
        pieces.forEach((p) => p.el.remove());
        link.classList.remove('is-broken');
        link.classList.add('is-reforming');
        link.dataset.shattered = 'false';

        const finishReforming = (event) => {
          if (event.animationName !== 'reform') return;
          link.classList.remove('is-reforming');
          link.removeEventListener('animationend', finishReforming);
        };
        link.addEventListener('animationend', finishReforming);
      }
    }

    requestAnimationFrame(animate);
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      navLinks.forEach((item) => item.classList.remove('is-active'));
      link.classList.add('is-active');

      if (statusText) {
        statusText.textContent = 'Aktif: ' + link.textContent.trim();
      }

      const href = link.getAttribute('href');
      if (!href || href.startsWith('#')) {
        simpleShatter(link);
      }
    });
  });

  if (pesanInput && charCount) {
    pesanInput.addEventListener('input', () => {
      charCount.textContent = `${pesanInput.value.length}/300 karakter`;
    });
  }

  if (contactForm) {
    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const nama = document.getElementById('nama')?.value.trim() || 'Teman';
      if (formMessage) {
        formMessage.textContent = `Terima kasih, ${nama}! Pesan kamu sudah tercatat.`;
      }
      contactForm.reset();
      if (charCount) charCount.textContent = '0/300 karakter';
    });
  }
});