// Organ Farmer deck: 31 clicks (0–30), same numbering as the presenter script.
// Pure HTML/CSS — no 3D engine, no sound — so it runs smoothly on any laptop.
(() => {
  const slides = [...document.querySelectorAll('.slide')];
  const LAST = 30;
  const heart = document.getElementById('heart');
  const prog = document.getElementById('prog');
  const count = document.getElementById('count');
  const stamp = document.getElementById('stamp');
  const photo = (n) => (window.__PHOTOS && window.__PHOTOS[n]) || `assets/photos/${n}`;
  document.querySelectorAll('img[data-photo]').forEach((img) => {
    img.src = photo(img.dataset.photo);
    img.onerror = () => { const d = document.createElement('div'); d.className = 'noimg'; d.textContent = img.alt.split(' ')[0]; img.replaceWith(d); };
  });
  let step = -1, countTimer = 0, stampTimer = 0;

  function animateCount() {
    cancelAnimationFrame(countTimer);
    const t0 = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / 2200), e = 1 - Math.pow(1 - k, 3);
      count.textContent = Math.round(100000 * e).toLocaleString('en-US') + (k >= 1 ? '+' : '');
      if (k < 1) countTimer = requestAnimationFrame(tick);
    };
    countTimer = requestAnimationFrame(tick);
  }

  function show(n, instant) {
    const prev = step;
    step = Math.max(0, Math.min(LAST, n));
    let heartOn = false;
    for (const s of slides) {
      const on = step >= +s.dataset.from && step <= +s.dataset.to;
      s.classList.toggle('on', on);
      if (on && s.hasAttribute('data-heart')) heartOn = true;
      s.querySelectorAll('.b').forEach((b) => b.classList.toggle('on', on && step >= +b.dataset.step));
    }
    heart.classList.toggle('on', heartOn);
    prog.style.width = (step / LAST) * 100 + '%';
    if (step === 9 && prev !== 9) animateCount();
    if (step < 9) count.textContent = '0';
    if (step >= 10 && step <= 10) count.textContent = '100,000+';
    clearTimeout(stampTimer);
    stamp.classList.remove('on');
    if (step === 26) stampTimer = setTimeout(() => stamp.classList.add('on'), instant ? 0 : 2200);
    location.hash = step;
  }

  const next = () => show(step + 1);
  const prev = () => show(step - 1, true);
  let digits = '';
  addEventListener('keydown', (e) => {
    const k = e.key;
    if (/^[0-9]$/.test(k)) { digits += k; return; }
    if (k === 'Enter' && digits) { show(parseInt(digits, 10), true); digits = ''; return; }
    digits = '';
    if (['ArrowRight', ' ', 'PageDown', 'Enter', 'ArrowDown'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp', 'ArrowUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'f' || k === 'F') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); }
    else if (k === 'Home') show(0, true);
    else if (k === 'End') show(LAST, true);
  });
  addEventListener('pointerdown', (e) => { if (e.button === 0) next(); else if (e.button === 2) prev(); });
  addEventListener('contextmenu', (e) => e.preventDefault());
  show(parseInt(location.hash.slice(1), 10) || 0, true);
})();
