/* Project morph cards.
   Each featured project (.rail .pcase) becomes a card with two faces. At rest: the project
   photograph, full bleed, with name and partner on top, a frosted "Request a quote" pill and
   the facts along the bottom. On hover, focus or tap, the card turns ivory: the photograph
   insets into a rounded frame that becomes a small carousel, the name travels under it and
   grows, the pill drops to the bottom as a gold button and a short note settles in.
   Both faces are laid out for real as hidden "ghost" layouts and measured; every live layer
   is driven between its two boxes from one critically damped spring. Text carries two inks
   (light over the photograph, navy on the card) split at the frame's lower edge.
   Vanilla port of the "Reading Morph Card" pattern. */
(() => {
  const cards = [...document.querySelectorAll('.rail .track-x .pcase')];
  if (!cards.length) return;
  const T = s => (window.tr ? window.tr(s) : s);
  const AR = document.documentElement.lang === 'ar';
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  // Extra material per project, keyed by the project name as it appears on the card.
  // supplied: one or two lines on what was delivered. slides: more images for the carousel.
  const EXTRA = window.PROJECT_EXTRA || {};
  const SHORT = {'United Arab Emirates': 'UAE'};

  const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (x, a, b) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lead = (p, k) => 1 - Math.pow(1 - clamp01(p), k);
  const springStep = (x, v, target, w, dt) => { const d = x - target, c = v + w * d, e = Math.exp(-w * dt); return [target + (d + c * dt) * e, (c - w * (d + c * dt)) * e]; };
  const ringOffset = (j, s, n) => j + n * Math.round((s - j) / n) - s;
  const inkCut = (y, h, fb) => { const cut = Math.min(Math.max(fb - y, 0), h); return [h - cut, cut]; };
  const R_OUT = 22, INSET = 7, R_IN = R_OUT - INSET;
  const reducedMQ = matchMedia('(prefers-reduced-motion: reduce)');

  cards.forEach(card => {
    const img = card.querySelector('img'), meta = [...card.querySelectorAll('.meta span')].map(s => s.textContent.trim());
    const title = card.querySelector('h3')?.textContent.trim() || '', partner = card.querySelector('p')?.textContent.trim() || '';
    const key = card.dataset.key || title, extra = EXTRA[key] || {};
    const country = meta[0] || '', year = meta[1] || '';
    const scenes = [{src: img.getAttribute('src'), alt: img.getAttribute('alt') || ''}, ...(extra.slides || [])];
    const stats = [{v: T(SHORT[country] || country), l: T('Country')}, {v: year, l: T('Year')}];
    const synopsis = extra.supplied ? T(extra.supplied) : T('Ask us for the materials list behind this reference, or for a quotation on a similar scope.');
    const btnLabel = T('Request a quote');
    const n = scenes.length;

    // ---- markup --------------------------------------------------------------
    card.classList.add('mc');
    card.replaceChildren();
    card.tabIndex = 0;
    card.setAttribute('role', 'group');
    card.setAttribute('aria-label', title + ', ' + partner);
    const statBlock = s => { const f = document.createDocumentFragment(); f.append(el('span', 'mc-sv', s.v), el('span', 'mc-sl', s.l)); return f; };

    const A = el('div', 'mc-ghost mc-ghost-a'); A.setAttribute('aria-hidden', 'true');
    const head = el('div', 'mc-head'), headTxt = el('div', 'mc-headtxt');
    headTxt.append(el('span', 'mc-t mc-t-a', title), el('span', 'mc-a', partner));
    head.append(headTxt, el('span', 'mc-gbtn', btnLabel));
    const gsA = el('div', 'mc-gstats');
    stats.forEach((s, i) => { const w = el('div'); w.style.position = 'relative'; if (i) { const d = el('span', 'mc-gdiv'); w.append(d); } const g = el('div', 'mc-gstat'), gs = el('span', 'mc-gs'); gs.append(statBlock(s)); g.append(gs); w.append(g); gsA.append(w); });
    A.append(head, gsA);

    const B = el('div', 'mc-ghost mc-ghost-b'); B.setAttribute('aria-hidden', 'true');
    const body = el('div', 'mc-body'), foot = el('div', 'mc-foot'), gsB = el('div', 'mc-gstats');
    stats.forEach(s => { const g = el('div', 'mc-gstat'), gs = el('span', 'mc-gs'); gs.append(statBlock(s)); g.append(gs); gsB.append(g); });
    foot.append(gsB, el('span', 'mc-gbtn', btnLabel));
    body.append(el('span', 'mc-t mc-t-b', title), el('span', 'mc-a', partner), el('p', 'mc-syn', synopsis), foot);
    B.append(el('div', 'mc-gframe'), body);

    const frame = el('div', 'mc-frame');
    const slides = scenes.map((sc, j) => { const im = el('img', 'mc-slide'); im.src = sc.src; im.alt = j ? '' : sc.alt; im.draggable = false; im.decoding = 'async'; im.loading = 'lazy'; frame.append(im); return im; });
    const scrim = el('div', 'mc-scrim'), ctl = el('div', 'mc-ctl');
    let index = 0;
    const dots = [];
    if (n > 1) {
      const arrow = (dir, label, d) => { const b = el('button', 'mc-arrow'); b.type = 'button'; b.setAttribute('aria-label', T(label)); b.style[dir] = '10px'; b.innerHTML = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`; return b; };
      const prev = arrow('left', 'Previous image', 'M10 3.5 5.5 8l4.5 4.5'), next = arrow('right', 'Next image', 'M6 3.5 10.5 8 6 12.5');
      prev.onclick = () => go(-1); next.onclick = () => go(1);
      const dw = el('div', 'mc-dots');
      scenes.forEach((_, j) => { const d = el('button', 'mc-dot'); d.type = 'button'; d.setAttribute('aria-label', T('Image') + ' ' + (j + 1) + ' / ' + n); d.onclick = () => goTo(j); dots.push(d); dw.append(d); });
      ctl.append(prev, next, dw);
    }
    frame.append(scrim, ctl);

    const ink = (cls, inner) => { const w = el('div', 'mc-live mc-ink'); const l = el('span', 'mc-inkl'), d = el('span', 'mc-inkd'); d.setAttribute('aria-hidden', 'true'); l.append(inner()); d.append(inner()); w.append(l, d); return w; };
    const liveTitle = ink('', () => el('span', 'mc-t', title)); liveTitle.querySelectorAll('.mc-t').forEach(t => { t.style.fontSize = 'inherit'; });
    const liveAuthor = ink('', () => el('span', 'mc-a', partner));
    const liveSyn = el('p', 'mc-live mc-syn', synopsis); liveSyn.style.opacity = 0;
    const liveStats = stats.map(s => ink('', () => statBlock(s)));
    const liveDivs = stats.slice(1).map(() => { const d = el('div', 'mc-live mc-div'); d.setAttribute('aria-hidden', 'true'); return d; });
    const btnShadow = el('div', 'mc-btnshadow'); btnShadow.setAttribute('aria-hidden', 'true');
    const btn = el('button', 'mc-btn'); btn.type = 'button';
    const glass = el('span', 'mc-glass'), solid = el('span', 'mc-solid'), labelL = el('span', 'mc-bl mc-bl-l', btnLabel), labelD = el('span', 'mc-bl mc-bl-d', btnLabel);
    labelD.setAttribute('aria-hidden', 'true');
    btn.append(glass, solid, labelL, labelD);
    btn.onclick = e => { e.stopPropagation(); const o = document.querySelector('.open-list'); if (o) o.click(); else location.href = 'contact.html'; };
    card.append(A, B, frame, liveTitle, liveAuthor, liveSyn, ...liveStats, ...liveDivs, btnShadow, btn);

    // ---- geometry ------------------------------------------------------------
    let geo = null;
    const st = {m: 0, mv: 0, s: 0, sv: 0, raf: 0, last: 0};
    const tg = {m: 0, s: 0};
    const box = (e, cr) => { if (!e) return {x: 0, y: 0, w: 0, h: 0}; const q = e.getBoundingClientRect(); return {x: q.left - cr.left, y: q.top - cr.top, w: q.width, h: q.height}; };
    const measure = () => {
      const cr = card.getBoundingClientRect(); if (!cr.width) return;
      const r = e => box(e, cr);
      const sA = [...A.querySelectorAll('.mc-gs')].map(r), sB = [...B.querySelectorAll('.mc-gs')].map(r);
      geo = {
        frame: [{x: -1, y: -1, w: cr.width + 2, h: cr.height + 2}, r(B.querySelector('.mc-gframe'))],
        title: [r(A.querySelector('.mc-t')), r(B.querySelector('.mc-t'))],
        author: [r(A.querySelector('.mc-a')), r(B.querySelector('.mc-a'))],
        btn: [r(A.querySelector('.mc-gbtn')), r(B.querySelector('.mc-gbtn'))],
        stats: sA.map((a, i) => [a, sB[i] || a]),
        dividers: [...A.querySelectorAll('.mc-gdiv')].map(r),
        syn: r(B.querySelector('.mc-syn')),
      };
      draw();
    };
    const at = (p, k) => ({x: lerp(p[0].x, p[1].x, k), y: lerp(p[0].y, p[1].y, k), w: lerp(p[0].w, p[1].w, k), h: lerp(p[0].h, p[1].h, k)});
    const place = (e, b) => { e.style.transform = `translate3d(${b.x}px,${b.y}px,0)`; };
    const inkClip = (e, b, fb) => { const c = inkCut(b.y, b.h, fb); e.children[0].style.clipPath = `inset(0 -40px ${c[0]}px -40px)`; e.children[1].style.clipPath = `inset(${c[1]}px -40px 0 -40px)`; };
    const tA = 22, tB = 27;
    function draw() {
      if (!geo) return;
      const m = seg(st.m, 0, 1), mf = lead(m, 1.5), mt = lead(m, 2.4), mb = lead(m, 3);
      const f = at(geo.frame, mf), fb = f.y + f.h;
      place(frame, f); frame.style.width = f.w + 'px'; frame.style.height = f.h + 'px'; frame.style.borderRadius = lerp(R_OUT + 1, R_IN, mf) + 'px';
      scrim.style.opacity = String(1 - seg(m, 0, .5));
      const c = seg(m, .9, 1); ctl.style.opacity = String(c); ctl.style.pointerEvents = c > .6 ? 'auto' : 'none';
      slides.forEach((im, j) => { const o = ringOffset(j, st.s, n), near = Math.abs(o) < .999; im.style.transform = `translate3d(${(near ? o : 2) * f.w * (AR ? -1 : 1)}px,0,0)`; im.style.visibility = near ? 'visible' : 'hidden'; });
      const t = at(geo.title, mt); place(liveTitle, t); liveTitle.style.width = t.w + 1 + 'px'; liveTitle.style.fontSize = lerp(tA, tB, mt) + 'px'; inkClip(liveTitle, t, fb);
      const a = at(geo.author, mt); place(liveAuthor, a); liveAuthor.style.width = a.w + 1 + 'px'; inkClip(liveAuthor, a, fb);
      const b = at(geo.btn, mb), cut = inkCut(b.y, b.h, fb);
      [btn, btnShadow].forEach(e => { place(e, b); e.style.width = b.w + 'px'; e.style.height = b.h + 'px'; });
      btnShadow.style.opacity = String(cut[1] / Math.max(b.h, 1));
      const top = `inset(0 0 ${cut[0]}px 0)`, bottom = `inset(${cut[1]}px 0 0 0)`;
      glass.style.clipPath = labelL.style.clipPath = top; solid.style.clipPath = labelD.style.clipPath = bottom;
      geo.stats.forEach((p, i) => { const r = at(p, m); place(liveStats[i], r); inkClip(liveStats[i], r, fb); });
      geo.dividers.forEach((d, i) => { const e = liveDivs[i]; if (!e) return; place(e, d); e.style.height = d.h + 'px'; e.style.opacity = String(1 - seg(m, 0, .2)); });
      const sy = seg(m, .84, 1); liveSyn.style.transform = `translate3d(${geo.syn.x}px,${geo.syn.y + (1 - sy) * 8}px,0)`; liveSyn.style.width = geo.syn.w + 'px'; liveSyn.style.opacity = String(sy);
      card.classList.toggle('is-open', st.m > .5);
    }
    const kick = () => {
      if (st.raf) return;
      st.last = 0;
      const step = now => {
        const dt = st.last ? Math.min((now - st.last) / 1000, 1 / 30) : 1 / 60; st.last = now;
        if (reducedMQ.matches) { st.m = tg.m; st.mv = 0; st.s = tg.s; st.sv = 0; }
        else { [st.m, st.mv] = springStep(st.m, st.mv, tg.m, 6, dt); [st.s, st.sv] = springStep(st.s, st.sv, tg.s, 7.5, dt); }
        const settled = Math.abs(st.m - tg.m) < 5e-4 && Math.abs(st.mv) < 5e-3 && Math.abs(st.s - tg.s) < 5e-4 && Math.abs(st.sv) < 5e-3;
        if (settled) { st.m = tg.m; st.mv = 0; st.s = tg.s; st.sv = 0; }
        draw();
        st.raf = settled ? 0 : requestAnimationFrame(step);
      };
      st.raf = requestAnimationFrame(step);
    };

    // ---- state ---------------------------------------------------------------
    let hovered = false, focused = false, tapped = false;
    const sync = () => { tg.m = hovered || focused || tapped ? 1 : 0; card.dataset.open = String(!!tg.m); kick(); };
    const current = () => ((index % n) + n) % n;
    const syncDots = () => dots.forEach((d, j) => d.setAttribute('aria-current', String(j === current())));
    const go = d => { index += d; tg.s = index; syncDots(); slides.forEach((im, j) => { im.alt = j === current() ? scenes[j].alt : ''; }); kick(); };
    const goTo = j => { let d = j - current(); if (d > n / 2) d -= n; if (d < -n / 2) d += n; go(d); };
    syncDots();
    card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovered = true; sync(); } });
    card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hovered = false; sync(); } });
    card.addEventListener('pointerup', e => { if (e.pointerType === 'mouse' || e.target.closest('button')) return; tapped = !tapped; sync(); });
    document.addEventListener('pointerdown', e => { if (tapped && !card.contains(e.target)) { tapped = false; sync(); } });
    card.addEventListener('focusin', e => { let v = true; try { v = e.target.matches(':focus-visible'); } catch {} if (v) { focused = true; sync(); } });
    card.addEventListener('focusout', e => { if (!card.contains(e.relatedTarget)) { focused = false; sync(); } });
    card.addEventListener('keydown', e => {
      if (e.key === 'Escape') { focused = tapped = false; sync(); return; }
      if (!tg.m || n < 2) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(AR ? -1 : 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(AR ? 1 : -1); }
    });
    // Re-measure on resize and when web fonts or translations change the text.
    const ro = new ResizeObserver(() => measure());
    ro.observe(card);
    [A, B].forEach(g => g.querySelectorAll('.mc-t,.mc-a,.mc-gbtn,.mc-gs,.mc-syn,.mc-gframe').forEach(x => ro.observe(x)));
    if (document.fonts) document.fonts.ready.then(measure);
    measure();
  });
})();
