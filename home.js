/* Home page: the trusted-by logo strip. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = s => (window.tr ? window.tr(s) : s);

  /* ---- Trusted-by strip: hexagon logos from the partner wall, two endless rows ---- */
  const strip = document.querySelector('.ts');
  const wall = document.querySelectorAll('#client-network .pt-cell');
  if (!strip || !wall.length) return;
  const rows = [['client', 30], ['contractor', -24]].map(([role, speed]) => {
    const row = document.createElement('div'); row.className = 'ts-row';
    const track = document.createElement('ul'); track.className = 'ts-track';
    const cells = [...wall].filter(c => c.dataset.role === role);
    for (let copy = 0; copy < 2; copy++) cells.forEach(cell => {
      const tile = cell.querySelector('.pt-tile'), name = tile.dataset.name, badge = tile.querySelector('.pt-badge');
      const n = badge && !badge.hidden ? +badge.textContent : 0;
      const li = document.createElement('li');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ts-hex';
      if (copy) { b.tabIndex = -1; li.setAttribute('aria-hidden', 'true'); }
      const img = document.createElement('img'); img.src = tile.querySelector('img').getAttribute('src'); img.alt = copy ? '' : name; img.loading = 'lazy'; img.decoding = 'async';
      const tip = document.createElement('span'); tip.className = 'ts-tip';
      tip.textContent = name + ' · ' + (n ? T(n + (n === 1 ? ' project' : ' projects')) : T(role === 'client' ? 'Client' : 'EPC contractor'));
      b.append(img, tip); b.setAttribute('aria-label', tip.textContent);
      b.addEventListener('click', () => tile.click());
      li.append(b); track.append(li);
    });
    row.append(track); strip.append(row);
    return {row, track, speed, x: 0, hold: 0, f: 1};
  });
  if (reduced) { strip.classList.add('ts-still'); return; }
  let boost = 0, lastY = scrollY, lastT = performance.now(), visible = false, raf = 0;
  addEventListener('scroll', () => {
    const now = performance.now(), v = Math.abs(scrollY - lastY) / Math.max(now - lastT, 1);
    boost = Math.min(Math.max(boost, v * 2.4), 5); lastY = scrollY; lastT = now;
  }, {passive: true});
  rows.forEach(o => {
    o.row.addEventListener('pointerenter', () => o.hold = 1); o.row.addEventListener('pointerleave', () => o.hold = 0);
    o.row.addEventListener('focusin', () => o.hold = 1); o.row.addEventListener('focusout', () => o.hold = 0);
  });
  let prev = performance.now();
  const step = now => {
    const dt = Math.min((now - prev) / 1000, .05); prev = now;
    boost *= Math.pow(.04, dt);
    rows.forEach(o => {
      o.f += ((o.hold ? 0 : 1) - o.f) * Math.min(dt * 6, 1);
      const half = o.track.scrollWidth / 2;
      o.x += o.speed * (1 + boost) * o.f * dt;
      if (half) { o.x = ((o.x % half) + half) % half; o.track.style.transform = `translate3d(${-o.x}px,0,0)`; }
    });
    raf = visible ? requestAnimationFrame(step) : 0;
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { prev = performance.now(); raf = requestAnimationFrame(step); } }).observe(strip);
})();
