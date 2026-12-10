/* Glass folder: a back panel holding generated artwork, the enquiry's files, and a frosted front panel on a
   bottom hinge. Rest: closed. Hover/focus: the glass leans and the files lift. Open (click, Enter, Space): the
   files rise and fan, each one a button. The ··· key opens a small menu. Ported to plain JS from a React
   component; the artwork is a domain-warped noise field shaded as a liquid surface, painted over a few frames. */
(() => {
  const BRAND = {style: 'marble', colors: ['#060607', '#141417', '#2c2d33', '#0d0c0a', '#6b5428', '#c9a66b', '#efe2c4'], scale: .7, warp: 3.3, angle: -.5, gloss: .42, veins: .45};
  const STEEL = {style: 'streak', colors: ['#0b0b0d', '#1d1e22', '#4a4d55', '#9ba1ab', '#2a2b30', '#c9a66b', '#e9eaec'], scale: .7, warp: 1.5, angle: -.62, gloss: .25, veins: 0};
  const hex = h => { h = h.replace('#', ''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

  function makeFbm(seed) {
    const r = rng(seed), perm = new Uint8Array(512), grad = new Float32Array(512), p = [];
    for (let i = 0; i < 256; i++) p.push(i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    for (let i = 0; i < 256; i++) { const a = r() * Math.PI * 2; grad[i * 2] = Math.cos(a); grad[i * 2 + 1] = Math.sin(a); }
    const noise = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
      const h00 = perm[X + perm[Y]] * 2, h10 = perm[X + 1 + perm[Y]] * 2, h01 = perm[X + perm[Y + 1]] * 2, h11 = perm[X + 1 + perm[Y + 1]] * 2;
      const d00 = grad[h00] * xf + grad[h00 + 1] * yf, d10 = grad[h10] * (xf - 1) + grad[h10 + 1] * yf;
      const d01 = grad[h01] * xf + grad[h01 + 1] * (yf - 1), d11 = grad[h11] * (xf - 1) + grad[h11 + 1] * (yf - 1);
      const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
      return d00 + u * (d10 - d00) + v * (d01 - d00 + u * (d11 - d01 - d10 + d00));
    };
    return (x, y, oct) => { let s = 0, amp = .5; for (let i = 0; i < oct; i++) { s += amp * noise(x, y); const nx = 1.6 * x + 1.2 * y + 7.1; y = -1.2 * x + 1.6 * y + 3.3; x = nx; amp *= .5; } return s; };
  }

  function artJob(width, height, recipe, seed) {
    const w = Math.max(1, Math.round(width)), h = Math.max(1, Math.round(height));
    const stops = recipe.colors.map((c, i) => ({t: i / (recipe.colors.length - 1), c: hex(c)}));
    const {scale = .7, warp = 3, gloss = .4, veins = 0} = recipe, streak = recipe.style === 'streak';
    const fbm = makeFbm(seed * 977 + 13), r = rng(seed + 1), ox = r() * 50, oy = r() * 50;
    const angle = (recipe.angle || 0) + (r() - .5) * .5, ca = Math.cos(angle), sa = Math.sin(angle), m = Math.min(w, h);
    const gw = Math.ceil(w / 2) + 3, gh = Math.ceil(h / 2) + 3;
    const G = new Float32Array(gw * gh), GQ = new Float32Array(gw * gh), F = new Float32Array(w * h), Q = new Float32Array(w * h), px = new Uint8ClampedArray(w * h * 4);
    let row = 0;
    const field = gy => {
      for (let gx = 0; gx < gw; gx++) {
        const u = ((gx - 1) * 2 - w / 2) / m, v = ((gy - 1) * 2 - h / 2) / m;
        let x = (u * ca - v * sa) * scale, y = (u * sa + v * ca) * scale;
        if (streak) { x *= .14; y *= 2.2; }
        x += ox; y += oy;
        const qx = fbm(x, y, 3), qy = fbm(x + 5.2, y + 1.3, 3);
        const rx = fbm(x + warp * qx + 1.7, y + warp * qy + 9.2, 3), ry = fbm(x + warp * qx + 8.3, y + warp * qy + 2.8, 3);
        G[gy * gw + gx] = fbm(x + warp * rx, y + warp * ry, 4); GQ[gy * gw + gx] = Math.sqrt(qx * qx + qy * qy);
      }
    };
    const cr = (a, b, c, d) => (-a + 9 * b + 9 * c - d) / 16;
    const upsample = () => {
      const T = new Float32Array(w * gh);
      for (let gy = 0; gy < gh; gy++) { const rr = gy * gw; for (let x = 0; x < w; x++) { const c = (x >> 1) + 1; T[gy * w + x] = x & 1 ? cr(G[rr + c - 1], G[rr + c], G[rr + c + 1], G[rr + c + 2]) : G[rr + c]; } }
      for (let y = 0; y < h; y++) {
        const c = (y >> 1) + 1;
        for (let x = 0; x < w; x++) {
          F[y * w + x] = y & 1 ? cr(T[(c - 1) * w + x], T[c * w + x], T[(c + 1) * w + x], T[(c + 2) * w + x]) : T[c * w + x];
          const gx = (x >> 1) + 1, q0 = GQ[c * gw + gx], qx = x & 1 ? (q0 + GQ[c * gw + gx + 1]) / 2 : q0;
          const q1 = y & 1 ? (x & 1 ? (GQ[(c + 1) * gw + gx] + GQ[(c + 1) * gw + gx + 1]) / 2 : GQ[(c + 1) * gw + gx]) : qx;
          Q[y * w + x] = (qx + q1) / 2;
        }
      }
    };
    const colorize = () => {
      const s = [], stride = Math.max(1, Math.floor(F.length / 4096));
      for (let i = 0; i < F.length; i += stride) s.push(F[i]);
      s.sort((a, b) => a - b);
      const lo = s[Math.floor(s.length * .02)], hi = s[Math.floor(s.length * .98)], k = 1 / (hi - lo || 1), slope = k * m * .012;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; let t = Math.min(1, Math.max(0, (F[i] - lo) * k)), j = 1;
        while (j < stops.length - 1 && stops[j].t < t) j++;
        const a = stops[j - 1], b = stops[j]; let f = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t || 1))); f = f * f * (3 - 2 * f);
        const gx = (F[x < w - 1 ? i + 1 : i] - F[x > 0 ? i - 1 : i]) * slope, gy = (F[y < h - 1 ? i + w : i] - F[y > 0 ? i - w : i]) * slope;
        const nd = (gx * .55 + gy * .65 + .52) / Math.sqrt(gx * gx + gy * gy + 1);
        const spec = Math.pow(Math.max(0, nd), 24) * gloss * 255, silk = 1 + .035 * Math.sin(t * 150 + Q[i] * 24);
        const vein = veins * Math.max(0, 1 - Math.abs(Q[i] - .42) * 14) * .6, lit = (.82 + .28 * nd) * silk * (1 - vein);
        for (let ch = 0; ch < 3; ch++) px[i * 4 + ch] = (a.c[ch] + (b.c[ch] - a.c[ch]) * f) * lit + spec;
        px[i * 4 + 3] = 255;
      }
    };
    return {w, h, px, step(rows) { if (row >= gh) return true; const end = Math.min(gh, row + rows); while (row < end) field(row++); if (row < gh) return false; upsample(); colorize(); return true; }};
  }

  // One shared painter: a few milliseconds a frame, so opening an enquiry never janks.
  const cache = new Map(), queue = []; let pumping = false;
  function pump() {
    if (pumping) return; pumping = true;
    const tick = () => {
      const until = performance.now() + 7;
      while (queue.length && performance.now() < until) {
        const q = queue[0];
        if (q.job.step(4)) { queue.shift(); const c = document.createElement('canvas'); c.width = q.job.w; c.height = q.job.h; c.getContext('2d').putImageData(new ImageData(q.job.px, c.width, c.height), 0, 0); q.done(c); }
      }
      if (queue.length) requestAnimationFrame(tick); else pumping = false;
    };
    requestAnimationFrame(tick);
  }
  function paint(recipe, seed, w, h) {
    const key = JSON.stringify([recipe, seed, w, h]);
    if (!cache.has(key)) cache.set(key, new Promise(done => { queue.push({job: artJob(w, h, recipe, seed), done}); pump(); }));
    return cache.get(key);
  }
  function artCanvas(recipe, seed, w, h, cls) {
    const c = document.createElement('canvas'), d = Math.min(1.5, devicePixelRatio || 1);
    c.className = cls; c.style.width = w + 'px'; c.style.height = h + 'px'; c.setAttribute('aria-hidden', 'true');
    paint(recipe, seed, Math.round(w * d), Math.round(h * d)).then(src => { c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); c.dataset.ready = 1; });
    return c;
  }

  const W = 340, H = 272, HEAD = 54, FH = 198;
  const BACK = 'M0 56A22 22 0 0 1 22 34L146 34C170 34 172 0 198 0L318 0A22 22 0 0 1 340 22L340 250A22 22 0 0 1 318 272L22 272A22 22 0 0 1 0 250Z';
  const FRONT = `M0 22A22 22 0 0 1 22 0L118 0C144 0 146 32 172 32L318 32A22 22 0 0 1 340 54L340 ${FH - 22}A22 22 0 0 1 318 ${FH}L22 ${FH}A22 22 0 0 1 0 ${FH - 22}Z`;
  const mk = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  let uid = 0;

  /* files: [{name, meta, art?:true, onSelect}], menu: [{label, onSelect, danger}] */
  function GlassFolder({label, meta, files, menu = [], seed = 3, width = 340}) {
    const id = ++uid, k = width / W;
    const root = mk('div', 'gf-root'); root.dataset.tone = 'dark'; root.style.width = width + 'px'; root.style.height = (H + HEAD) * k + 'px';
    const stage = mk('div', 'gf-stage'); stage.style.transform = `translateY(${HEAD * k}px) scale(${k})`;
    const tilt = mk('div', 'gf-tilt'); stage.append(tilt); root.append(stage);
    tilt.append(Object.assign(mk('div', 'gf-shadow'), {ariaHidden: 'true'}));
    const back = mk('div', 'gf-back'); back.style.clipPath = `path('${BACK}')`; back.setAttribute('aria-hidden', 'true');
    back.append(artCanvas(BRAND, seed, W + 24, H + 24, 'gf-art'), mk('div', 'gf-back-sheen'));
    tilt.append(back);
    tilt.insertAdjacentHTML('beforeend', `<svg class="gf-rim gf-back-rim" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${BACK}"/></svg>`);

    const front = mk('div', 'gf-front'); front.style.clipPath = `path('${FRONT}')`;
    front.insertAdjacentHTML('beforeend', `<div class="gf-tint" aria-hidden="true"></div><div class="gf-spec" aria-hidden="true"></div>
      <svg class="gf-rim gf-front-rim" viewBox="0 0 ${W} ${FH}" aria-hidden="true"><defs><linearGradient id="gf-rim-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient></defs><path d="${FRONT}" stroke="url(#gf-rim-${id})"/></svg>`);
    const hit = mk('button', 'gf-hit'); hit.type = 'button';
    const lab = mk('div', 'gf-label'); lab.append(mk('span', 'gf-title', label), mk('span', 'gf-meta', meta || files.length + (files.length === 1 ? ' item' : ' items')));
    front.append(hit, lab);
    tilt.append(front);

    const box = mk('div', 'gf-files'); box.setAttribute('role', 'list'); box.setAttribute('aria-label', label + ' contents');
    const vis = files.slice(-4);
    vis.forEach((f, v) => {
      const slot = vis.length <= 1 ? 0 : (v / (vis.length - 1)) * 2 - 1, j = rng(hash(f.name) + v);
      const b = mk('button', 'gf-sheet' + (f.art ? ' gf-sheet--art' : '')); b.type = 'button';
      b.style.cssText = `--gf-slot:${slot};--gf-depth:${vis.length - 1 - v};--gf-jx:${((j() - .5) * 10).toFixed(2)}px;--gf-jr:${((j() - .5) * 3.2).toFixed(2)}deg;z-index:${v + 1}`;
      if (f.art) b.append(artCanvas(STEEL, hash(f.name) % 997, 272, 184, 'gf-sheet-art'));
      else { const ln = mk('span', 'gf-lines'); ln.setAttribute('aria-hidden', 'true'); [86, 92, 64, 88, 42].forEach(p => { const i = mk('i'); i.style.width = p + '%'; ln.append(i); }); b.append(ln); }
      const hd = mk('span', 'gf-sheet-head'); hd.append(mk('span', 'gf-sheet-name', f.name)); if (f.meta) hd.append(mk('span', 'gf-sheet-meta', f.meta));
      b.append(hd); b.onclick = () => f.onSelect && f.onSelect();
      const li = mk('div', 'gf-sheet-slot'); li.setAttribute('role', 'listitem'); li.append(b); box.append(li);
    });
    tilt.append(box);

    let open = false, menuOpen = false;
    const key = mk('button', 'gf-key gf-key--more'); key.type = 'button'; key.setAttribute('aria-haspopup', 'menu'); key.setAttribute('aria-expanded', 'false');
    key.setAttribute('aria-label', 'More options for ' + label); key.setAttribute('aria-controls', 'gf-menu-' + id);
    key.innerHTML = '<svg class="gf-glyph gf-glyph--more" viewBox="0 0 30 12" aria-hidden="true"><rect x="1" y="1.5" width="8" height="9" rx="3.4"/><rect x="11" y="1.5" width="8" height="9" rx="3.4"/><rect x="21" y="1.5" width="8" height="9" rx="3.4"/></svg>';
    const mn = mk('div', 'gf-menu'); mn.id = 'gf-menu-' + id; mn.setAttribute('role', 'menu'); mn.setAttribute('aria-label', label + ' options');
    tilt.append(key, mn);

    const setOpen = v => {
      open = v; root.toggleAttribute('data-open', v); box.inert = !v;
      hit.setAttribute('aria-expanded', String(v)); hit.setAttribute('aria-label', (v ? 'Close ' : 'Open ') + label + ', ' + files.length + (files.length === 1 ? ' item' : ' items'));
      paintMenu();
    };
    const setMenu = v => { menuOpen = v; mn.toggleAttribute('data-open', v); key.setAttribute('aria-expanded', String(v)); $$items().forEach(b => b.disabled = !v); if (v) $$items()[0]?.focus(); };
    const $$items = () => [...mn.querySelectorAll('[role=menuitem]')];
    function paintMenu() {
      mn.replaceChildren(...[{label: open ? 'Close folder' : 'Open folder', onSelect: () => setOpen(!open)}, ...menu].map(it => {
        const b = mk('button', 'gf-menu-item' + (it.danger ? ' gf-menu-item--danger' : ''), it.label); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.tabIndex = -1; b.disabled = !menuOpen;
        b.onclick = () => { setMenu(false); key.focus(); it.onSelect && it.onSelect(); };
        return b;
      }));
    }
    mn.onkeydown = e => {
      const it = $$items(), at = it.indexOf(document.activeElement), go = i => { e.preventDefault(); it[(i + it.length) % it.length].focus(); };
      if (e.key === 'ArrowDown') go(at + 1); else if (e.key === 'ArrowUp') go(at - 1); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(it.length - 1); else if (e.key === 'Tab') setMenu(false);
    };
    hit.onclick = () => { setMenu(false); setOpen(!open); };
    key.onclick = () => setMenu(!menuOpen);
    setOpen(false);

    const onKey = e => { if (e.key !== 'Escape' || !root.isConnected) return; if (menuOpen) { setMenu(false); key.focus(); } else if (open) { setOpen(false); hit.focus(); } };
    const onDown = e => { if (!root.isConnected) return cleanup(); if (menuOpen && !mn.contains(e.target) && !key.contains(e.target)) setMenu(false); if (open && !menuOpen && !root.contains(e.target)) setOpen(false); };
    const cleanup = () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
    document.addEventListener('keydown', onKey); document.addEventListener('pointerdown', onDown);

    // light and parallax follow the cursor
    let raf = 0, px = 0, py = 0;
    const write = () => { raf = 0; root.style.setProperty('--gf-px', px.toFixed(3)); root.style.setProperty('--gf-py', py.toFixed(3)); };
    root.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = root.getBoundingClientRect(); px = (e.clientX - r.left) / r.width * 2 - 1; py = (e.clientY - r.top) / r.height * 2 - 1; if (!raf) raf = requestAnimationFrame(write); });
    root.addEventListener('pointerleave', () => { px = py = 0; if (!raf) raf = requestAnimationFrame(write); });

    // assemble the first time it is on screen
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); setTimeout(() => root.dataset.entered = '', 80); } }, {threshold: .25}); io.observe(root); }
    else root.dataset.entered = '';
    return root;
  }
  window.GlassFolder = GlassFolder;
})();
