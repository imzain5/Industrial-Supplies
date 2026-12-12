/* Product experience (body.pd): hero entrance, magnifier, gallery crossfade,
   reading progress, pipe studio, technical file (frosted folder), spec filters
   and the mill-to-site flow. Everything idles until the reader interacts. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
  // Full experience (Pipes) or technical-file-only pages (the rest of the page stays as designed).
  const full = !!$('#studio');
  if (full) {
    document.body.classList.add('pd');
    requestAnimationFrame(() => document.body.classList.add('pd-in'));
  }

  /* ---------- Reading progress + section rail ---------- */
  const bar = document.createElement('div');
  bar.className = 'pd-progress'; bar.setAttribute('aria-hidden', 'true'); bar.innerHTML = '<i></i>';
  if (full) document.body.prepend(bar);
  const fill = bar.firstChild;
  const railLinks = $$('.product-nav div a[href^="#"]');
  const railTargets = railLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  let queued = false;
  const onScroll = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    fill.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0).toFixed(4) + ')';
    let on = -1;
    railTargets.forEach((t, i) => { if (t.getBoundingClientRect().top < innerHeight * .45) on = i; });
    railLinks.forEach((a, i) => a.classList.toggle('on', i === on));
    flow();
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, {passive: true});

  /* ---------- Reveal on scroll ---------- */
  const io = 'IntersectionObserver' in window && !reduced ? new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), {rootMargin: '0px 0px -8% 0px'}) : null;
  $$('.pd-rv').forEach((el, i) => {
    if (!io) { el.classList.add('in'); return; }
    const sib = [...el.parentElement.children].filter(c => c.classList.contains('pd-rv'));
    el.style.transitionDelay = Math.min(sib.indexOf(el), 4) * 90 + 'ms';
    io.observe(el);
  });

  /* ---------- Gallery: crossfade + magnifier ---------- */
  const gallery = $('.multi'), portrait = $('#portrait');
  if (full && gallery && portrait && !reduced) {
    // Wrap the swap made by app.js in a soft blur crossfade.
    const desc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    let last = portrait.src;
    Object.defineProperty(portrait, 'src', {
      get() { return desc.get.call(this); },
      set(v) {
        const abs = new URL(v, location.href).href;
        if (abs === last) return;
        last = abs;
        const pre = new Image(); pre.src = abs;
        portrait.classList.add('pd-swap');
        const go = () => { desc.set.call(portrait, abs); requestAnimationFrame(() => portrait.classList.remove('pd-swap')); };
        Promise.all([pre.decode().catch(() => {}), new Promise(r => setTimeout(r, 180))]).then(go);
      }
    });
  }
  if (full && gallery && portrait && fine) {
    const photo = $('.photo', gallery);
    const lens = document.createElement('div');
    lens.className = 'pd-lens'; lens.setAttribute('aria-hidden', 'true'); lens.innerHTML = '<b>2.4× DETAIL</b>';
    photo.append(lens);
    const Z = 2.4;
    let raf = 0, px = 0, py = 0;
    const box = () => {
      // Where the picture actually sits inside the <img> box (object-fit contain or cover).
      const r = portrait.getBoundingClientRect(), nw = portrait.naturalWidth || 1, nh = portrait.naturalHeight || 1;
      const fit = getComputedStyle(portrait).objectFit;
      const s = fit === 'contain' ? Math.min(r.width / nw, r.height / nh) : Math.max(r.width / nw, r.height / nh);
      const w = nw * s, h = nh * s;
      return {r, w, h, x: r.left + (r.width - w) / 2, y: r.top + (r.height - h) / 2};
    };
    const draw = () => {
      raf = 0;
      if (gallery.classList.contains('enlarged')) { lens.classList.remove('on'); return; }
      const b = box(), pr = photo.getBoundingClientRect();
      const size = lens.offsetWidth;
      lens.style.left = (px - pr.left - size / 2) + 'px';
      lens.style.top = (py - pr.top - size / 2) + 'px';
      lens.style.backgroundImage = 'url("' + portrait.currentSrc + '")';
      lens.style.backgroundSize = (b.w * Z) + 'px ' + (b.h * Z) + 'px';
      lens.style.backgroundPosition = (-(px - b.x) * Z + size / 2) + 'px ' + (-(py - b.y) * Z + size / 2) + 'px';
    };
    // Off by default; the visitor's choice is remembered.
    let enabled = false;
    try { enabled = localStorage.getItem('is-magnifier') === 'on'; } catch {}
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'pd-lens-btn';
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M15.4 15.4 21 21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path class="plus" d="M10.5 7.8v5.4M7.8 10.5h5.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><span></span>';
    const sync = () => {
      btn.setAttribute('aria-pressed', String(enabled));
      btn.setAttribute('aria-label', enabled ? 'Turn magnifier off' : 'Turn magnifier on');
      btn.lastChild.textContent = enabled ? 'Magnifier on' : 'Magnifier';
      photo.classList.toggle('pd-lensing', enabled);
      if (!enabled) lens.classList.remove('on');
    };
    btn.addEventListener('click', e => {
      e.stopPropagation();
      enabled = !enabled;
      try { localStorage.setItem('is-magnifier', enabled ? 'on' : 'off'); } catch {}
      sync();
    });
    photo.append(btn); sync();
    photo.addEventListener('pointermove', e => {
      if (!enabled || e.pointerType !== 'mouse' || e.target.closest('button')) { lens.classList.remove('on'); return; }
      px = e.clientX; py = e.clientY; lens.classList.add('on');
      if (!raf) raf = requestAnimationFrame(draw);
    });
    photo.addEventListener('pointerleave', () => lens.classList.remove('on'));
  }

  /* ---------- Spec table filters ---------- */
  const gradeSearch = $('#grade-search'), specs = $('#specifications .tablewrap');
  if (full && gradeSearch && specs) {
    const chips = [['All', ''], ['Pipe', 'pipe'], ['Tube', 'tube'], ['Carbon steel', 'carbon'], ['Stainless', 'stainless'], ['Duplex', 'duplex'], ['Alloy steel', 'alloy steel'], ['Nickel alloys', 'nickel'], ['Titanium', 'titanium']]
      .filter(([, q]) => !q || specs.textContent.toLowerCase().includes(q));
    if (chips.length > 2) {
      const wrap = document.createElement('div');
      wrap.className = 'pd-filters'; wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', 'Filter materials');
      chips.forEach(([label, q], i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', String(!i));
        b.onclick = () => {
          $$('button', wrap).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
          gradeSearch.value = q;
          gradeSearch.dispatchEvent(new Event('input'));
          if (!reduced) $$('tbody tr:not([hidden])', specs).forEach((tr, j) => {
            tr.classList.remove('pd-flash'); void tr.offsetWidth;
            tr.style.animationDelay = j * 35 + 'ms'; tr.classList.add('pd-flash');
          });
        };
        wrap.append(b);
      });
      specs.before(wrap);
    }
  }

  /* ---------- Mill-to-site flow (scroll-linked line) ---------- */
  const flowEl = $('.pd-flow'), steps = $$('.pd-step');
  function flow() {
    if (!flowEl) return;
    const r = flowEl.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (innerHeight * .8 - r.top) / (r.height + innerHeight * .3)));
    flowEl.style.setProperty('--flow', reduced ? 1 : t.toFixed(3));
    steps.forEach((s, i) => s.classList.toggle('lit', reduced || t >= i / steps.length + .02));
  }
  onScroll();

  /* ---------- WhatsApp buttons in the page ---------- */
  const product = $('h1')?.textContent.trim() || 'your products';
  const waHref = text => (window.waLink || (t => 'https://wa.me/971556892085?text=' + encodeURIComponent(t)))(text);
  const waIcon = window.waIcon || '';
  $$('.pd-wa').forEach(a => {
    a.insertAdjacentHTML('afterbegin', waIcon);
    a.target = '_blank'; a.rel = 'noopener';
    a.href = waHref('Hello Industrial Supplies, I would like a quotation for ' + product + '.');
  });
  // The quote dock (experience.js) gets a WhatsApp shortcut once it exists.
  setTimeout(() => {
    const dock = $('.quote-dock');
    if (!full || !dock || $('.pd-dock-wa', dock)) return;
    const a = document.createElement('a');
    a.className = 'tool pd-dock-wa'; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = waIcon; a.setAttribute('aria-label', 'Ask on WhatsApp');
    a.href = waHref('Hello Industrial Supplies, I would like a quotation for ' + product + '.');
    dock.lastElementChild.before(a);
  }, 0);

  /* =====================================================================
     Pipe studio: live dimensional model of the selection (ASME B36.10M / B36.19M)
     ===================================================================== */
  const studio = $('#studio');
  const docs = {};               // live documents in the technical file
  let current = null;            // the current computed selection
  const listeners = [];

  if (studio) {
    // NPS, DN, OD (mm) and wall thickness by schedule, ASME B36.10M / B36.19M.
    const NPS = ['½', '¾', '1', '1¼', '1½', '2', '2½', '3', '4', '6', '8', '10', '12', '14', '16', '18', '20', '24'];
    const DN = [15, 20, 25, 32, 40, 50, 65, 80, 100, 150, 200, 250, 300, 350, 400, 450, 500, 600];
    const OD = [21.3, 26.7, 33.4, 42.2, 48.3, 60.3, 73.0, 88.9, 114.3, 168.3, 219.1, 273.0, 323.8, 355.6, 406.4, 457.0, 508.0, 610.0];
    const SCH = {
      '10': [2.11, 2.11, 2.77, 2.77, 2.77, 2.77, 3.05, 3.05, 3.05, 3.40, 3.76, 4.19, 4.57, 6.35, 6.35, 6.35, 6.35, 6.35],
      '40': [2.77, 2.87, 3.38, 3.56, 3.68, 3.91, 5.16, 5.49, 6.02, 7.11, 8.18, 9.27, 10.31, 11.13, 12.70, 14.27, 15.09, 17.48],
      '80': [3.73, 3.91, 4.55, 4.85, 5.08, 5.54, 7.01, 7.62, 8.56, 10.97, 12.70, 15.09, 17.48, 19.05, 21.44, 23.83, 26.19, 30.96],
      '160': [4.78, 5.56, 6.35, 6.35, 7.14, 8.74, 9.53, 11.13, 13.49, 18.26, 23.01, 28.58, 33.32, 35.71, 40.49, 45.24, 50.01, 59.54],
      'XXS': [7.47, 7.82, 9.09, 9.70, 10.15, 11.07, 14.02, 15.24, 17.12, 21.95, 22.23, 25.40, 25.40, 0, 0, 0, 0, 0]
    };
    // Full ASME B36.10M / B36.19M range from the reference data, when loaded.
    const PD = window.DIMS && window.DIMS.pipes;
    if (PD && PD.length) {
      const frac = t => t.replace(/^(\d+) (\d\/\d)$/, '$1$2').replace(/1\/8/, '⅛').replace(/1\/4/, '¼').replace(/3\/8/, '⅜').replace(/1\/2/, '½').replace(/3\/4/, '¾');
      const order = ['5', '10', '20', '30', '40', 'STD', '60', '80', 'XS', '100', '120', '140', '160', 'XXS', '5S', '10S', '40S', '80S'];
      NPS.length = DN.length = OD.length = 0;
      Object.keys(SCH).forEach(k => delete SCH[k]);
      order.forEach(k => { SCH[k] = []; });
      const ssRows = Object.fromEntries((window.DIMS.ss || []).map(r => [r[0], r.slice(1)]));
      PD.forEach((p, i) => {
        NPS.push(frac(p.s)); DN.push(+p.dn); OD.push(p.od);
        order.forEach(k => { SCH[k][i] = 0; });
        p.sch.forEach(r => { SCH[r[0]][i] = r[1]; });
        (ssRows[p.s] || []).forEach((w, j) => { SCH[['5S', '10S', '40S', '80S'][j]][i] = w || 0; });
      });
      Object.keys(SCH).forEach(k => { if (!SCH[k].some(Boolean)) delete SCH[k]; });
    }
    const SCH_KEYS = PD && PD.length ? ['5', '10', '20', '30', '40', 'STD', '60', '80', 'XS', '100', '120', '140', '160', 'XXS', '5S', '10S', '40S', '80S'].filter(k => SCH[k]) : Object.keys(SCH);
    const schName = k => /^\d/.test(k) ? 'Sch ' + k : k;
    const I4 = NPS.indexOf('4'), I12 = NPS.indexOf('12');
    const TUBE_OD = [6, 8, 10, 12, 16, 19.05, 25.4, 32, 38.1, 42];
    const TUBE_WT = [0.89, 1.24, 1.65, 2.11, 2.77, 3.05];
    // Material families: density (g/cm³) and grades per form, each with its standard.
    const MAT = {
      cs: {name: 'Carbon steel', rho: 7.85, chem: [['C', .22, .30], ['Mn', .9, 1.2], ['Si', .25, .5], ['P', .012, .035], ['S', .006, .035]], mech: ['≥ 240 MPa', '≥ 415 MPa', '≥ 30 %'],
        pipe: [['A106 Gr. B', 'ASTM A106'], ['A106 Gr. C', 'ASTM A106'], ['API 5L Gr. B', 'API 5L PSL2'], ['API 5L X52', 'API 5L PSL2'], ['API 5L X65', 'API 5L PSL2'], ['A333 Gr. 6', 'ASTM A333']],
        tube: [['A179', 'ASTM A179'], ['A210 Gr. A1', 'ASTM A210']]},
      as: {name: 'Alloy steel', rho: 7.85, chem: [['C', .1, .15], ['Cr', 2.2, 10], ['Mo', .95, 1.1], ['Mn', .45, .6], ['Si', .3, .5]], mech: ['≥ 205 MPa', '≥ 415 MPa', '≥ 30 %'],
        pipe: [['P11', 'ASTM A335'], ['P22', 'ASTM A335'], ['P5', 'ASTM A335'], ['P9', 'ASTM A335'], ['P91', 'ASTM A335'], ['P92', 'ASTM A335']],
        tube: [['T11', 'ASTM A213'], ['T22', 'ASTM A213'], ['T91', 'ASTM A213']]},
      ss: {name: 'Stainless', rho: 7.93, chem: [['Cr', 16.8, 20], ['Ni', 10.1, 14], ['Mo', 2.1, 3], ['Mn', 1.4, 2], ['C', .021, .03]], mech: ['≥ 170 MPa', '≥ 485 MPa', '≥ 35 %'],
        pipe: [['TP304/304L', 'ASTM A312'], ['TP316/316L', 'ASTM A312'], ['TP321', 'ASTM A312'], ['TP347H', 'ASTM A312'], ['904L', 'ASTM A312'], ['S31254', 'ASTM A312']],
        tube: [['TP304L', 'ASTM A269 / A213'], ['TP316L', 'ASTM A269 / A213'], ['TP321', 'ASTM A213'], ['TP347', 'ASTM A213']]},
      dx: {name: 'Duplex', rho: 7.8, chem: [['Cr', 22.4, 26], ['Ni', 5.6, 8], ['Mo', 3.1, 4], ['N', .17, .3], ['C', .018, .03]], mech: ['≥ 450 MPa', '≥ 620 MPa', '≥ 25 %'],
        pipe: [['S31803', 'ASTM A790'], ['S32750', 'ASTM A790'], ['S32760', 'ASTM A790']],
        tube: [['S31803', 'ASTM A789'], ['S32750', 'ASTM A789']]},
      ni: {name: 'Nickel alloy', rho: 8.44, chem: [['Ni', 58.6, 70], ['Cr', 21.4, 23], ['Mo', 8.6, 10], ['Fe', 3.1, 5], ['Nb', 3.4, 4.2]], mech: ['≥ 415 MPa', '≥ 830 MPa', '≥ 30 %'],
        pipe: [['Alloy 625', 'ASTM B444'], ['Alloy 825', 'ASTM B423'], ['C276', 'ASTM B622'], ['Alloy 600', 'ASTM B167'], ['Monel 400', 'ASTM B165']],
        tube: [['Alloy 625', 'ASTM B444'], ['Alloy 825', 'ASTM B163'], ['C276', 'ASTM B622']]},
      cn: {name: 'Copper-nickel', rho: 8.9, chem: [['Cu', 88.2, 90], ['Ni', 10.1, 11], ['Fe', 1.5, 1.8], ['Mn', .7, 1], ['Zn', .1, .5]], mech: ['≥ 105 MPa', '≥ 275 MPa', '≥ 30 %'],
        pipe: [['90/10 C70600', 'ASTM B466 / EEMUA 144'], ['70/30 C71500', 'ASTM B466']], tube: []},
      ti: {name: 'Titanium', rho: 4.51, chem: [['Ti', 99.2, 100], ['Fe', .12, .3], ['O', .14, .25], ['C', .01, .08], ['N', .01, .03]], mech: ['≥ 275 MPa', '≥ 345 MPa', '≥ 20 %'],
        pipe: [], tube: [['Grade 2', 'ASTM B338'], ['Grade 1', 'ASTM B338']]}
    };
    const S = {form: 'pipe', make: 'Seamless', mat: 'cs', grade: 0, size: NPS.indexOf('6'), sch: '40', tsize: 4, twt: 2, ends: 'Bevelled'};

    const ctrl = $('.pd-ctrl', studio);
    const group = (key, label) => {
      const g = document.createElement('div'); g.className = 'pd-group'; g.dataset.g = key;
      g.innerHTML = '<p>' + label + '<b></b></p><div class="pd-chips" role="group" aria-label="' + label + '"></div>';
      return g;
    };
    const gForm = group('form', 'Product form'), gMake = group('make', 'Manufacture'), gMat = group('mat', 'Material'),
      gGrade = group('grade', 'Grade & standard'), gSch = group('sch', 'Schedule / wall'), gEnds = group('ends', 'Ends');
    const gSize = document.createElement('div');
    gSize.className = 'pd-group pd-size';
    gSize.innerHTML = '<p>Nominal size<b></b></p><div class="pd-size-val"><strong></strong><span></span></div><input class="pd-range" type="range" min="0" step="1" aria-label="Nominal size"><div class="pd-scale"><span></span><span></span></div>';
    const spec = document.createElement('div');
    spec.className = 'pd-spec';
    spec.innerHTML = '<p>Your specification</p><output aria-live="polite"></output>';
    ctrl.prepend(gForm, gMake, gMat, gGrade, gSize, gSch, gEnds, spec);
    const range = $('.pd-range', gSize);

    const chips = (g, items, isOn, onPick, isOff) => {
      const box = $('.pd-chips', g); box.replaceChildren();
      items.forEach((it, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'pd-chip'; b.textContent = it.label;
        b.setAttribute('aria-pressed', String(isOn(it, i)));
        if (isOff && isOff(it, i)) b.disabled = true;
        b.onclick = () => { onPick(it, i); render(); };
        box.append(b);
      });
    };

    // Cross-section drawing
    const svg = $('.pd-svg', studio);
    const frame=document.createElement('div');
    svg.before(frame);frame.append(svg);
    const model=window.engineeringViewer?.(frame,'pipe');
    const ring = $('#pd-ring', svg), bore = $('#pd-bore', svg), shine = $('#pd-shine', svg);
    const odLine = $('#pd-od', svg), odTxt = $('#pd-od-t', svg), idLine = $('#pd-id', svg), idTxt = $('#pd-id-t', svg);
    const wtLead = $('#pd-wt', svg), wtTxt = $('#pd-wt-t', svg), wtDot = $('#pd-wt-dot', svg);
    const readout = {od: $('[data-r=od]', studio), wt: $('[data-r=wt]', studio), id: $('[data-r=id]', studio), kg: $('[data-r=kg]', studio), odi: $('[data-r=odi]', studio), sch: $('[data-r=sch]', studio)};
    let shown = {R: 0, r: 0, od: 0, wt: 0, id: 0, kg: 0}, anim = 0;
    const C = 300;
    const geom = (R, r) => {
      ring.setAttribute('d', `M${C - R},${C}a${R},${R} 0 1,0 ${2 * R},0a${R},${R} 0 1,0 ${-2 * R},0ZM${C - r},${C}a${r},${r} 0 1,1 ${2 * r},0a${r},${r} 0 1,1 ${-2 * r},0Z`);
      bore.setAttribute('r', r);
      shine.setAttribute('d', `M${C - R * .94},${C - R * .34}A${R * .99},${R * .99} 0 0 1 ${C + R * .34},${C - R * .94}`);
      const y = C - R - 30;
      odLine.setAttribute('d', `M${C - R},${y}H${C + R}M${C - R},${y - 7}v14M${C + R},${y - 7}v14M${C - R},${y + 7}V${C - 4}M${C + R},${y + 7}V${C - 4}`);
      odTxt.setAttribute('y', y - 12);
      idLine.setAttribute('d', `M${C - r},${C}H${C + r}`);
      idTxt.setAttribute('y', C + Math.max(18, Math.min(r * .5, 40)));
      const a = -Math.PI / 4, m = (R + r) / 2, px = C + Math.cos(a) * m, py = C + Math.sin(a) * m;
      const lx = C + R * .9 + 30, ly = C - R * .9 - 4;
      wtLead.setAttribute('d', `M${px},${py}L${lx - 10},${ly}H${lx + 4}`);
      wtDot.setAttribute('cx', px); wtDot.setAttribute('cy', py);
      wtTxt.setAttribute('x', lx + 8); wtTxt.setAttribute('y', ly + 5);
    };
    const fmt = (v, d) => v.toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d});
    const tween = target => {
      cancelAnimationFrame(anim);
      const from = {...shown}, t0 = performance.now(), dur = reduced ? 0 : 750;
      const tick = now => {
        const t = dur ? Math.min(1, Math.max(0, now - t0) / dur) : 1, e = 1 - Math.pow(1 - t, 4);
        for (const k in target) shown[k] = from[k] + (target[k] - from[k]) * e;
        geom(shown.R, shown.r);
        readout.od.firstChild.nodeValue = fmt(shown.od, 1);
        readout.wt.firstChild.nodeValue = fmt(shown.wt, 2);
        readout.id.firstChild.nodeValue = fmt(shown.id, 1);
        readout.kg.firstChild.nodeValue = fmt(shown.kg, shown.kg < 10 ? 2 : 1);
        odTxt.textContent = 'OD ' + fmt(shown.od, 1) + ' mm';
        idTxt.textContent = 'ID ' + fmt(shown.id, 1);
        wtTxt.textContent = 'WT ' + fmt(shown.wt, 2);
        if (t < 1) anim = requestAnimationFrame(tick);
      };
      anim = requestAnimationFrame(tick);
    };

    const out = $('output', spec);
    let typed = 0;
    const type = text => {
      clearInterval(typed);
      if (reduced) { out.textContent = text; return; }
      let keep = 0; const old = out.textContent;
      while (keep < old.length && old[keep] === text[keep]) keep++;
      let i = keep; out.textContent = text.slice(0, i);
      typed = setInterval(() => { i += 2; out.textContent = text.slice(0, i); if (i >= text.length) clearInterval(typed); }, 14);
    };

    const config = $('.config'), typeSel = $('#type');
    const studioWa = $('.pd-wa', studio);
    function render() {
      const pipe = S.form === 'pipe', M = MAT[S.mat];
      // Keep the choice valid for the form.
      if (!M[S.form].length) S.mat = 'cs';
      const grades = MAT[S.mat][S.form];
      if (S.grade >= grades.length) S.grade = 0;
      const makes = pipe ? ['Seamless', 'Welded ERW', 'Welded LSAW'] : ['Seamless', 'Welded'];
      if (!makes.includes(S.make)) S.make = 'Seamless';
      const ends = pipe ? ['Plain', 'Bevelled', 'Threaded'] : ['Plain'];
      if (!ends.includes(S.ends)) S.ends = pipe ? 'Bevelled' : 'Plain';
      if (pipe && S.ends === 'Threaded' && S.size > I4) S.ends = 'Bevelled';
      if (pipe && /^\d+S$/.test(S.sch) && !['ss', 'dx', 'ni'].includes(S.mat)) S.sch = S.sch.slice(0, -1);
      if (pipe && !(SCH[S.sch] && SCH[S.sch][S.size])) S.sch = ['40', 'STD', '80', 'XS', ...Object.keys(SCH)].find(k => SCH[k] && SCH[k][S.size]);
      if (pipe && S.make === 'Welded LSAW' && S.size < I12) S.make = 'Seamless';

      chips(gForm, [{label: 'Pipe', v: 'pipe'}, {label: 'Tube', v: 'tube'}], it => it.v === S.form, it => { S.form = it.v; });
      chips(gMake, makes.map(v => ({label: v, v})), it => it.v === S.make, it => { S.make = it.v; }, it => pipe && it.v === 'Welded LSAW' && S.size < I12);
      chips(gMat, Object.entries(MAT).map(([k, m]) => ({label: m.name, v: k})), it => it.v === S.mat, it => { S.mat = it.v; S.grade = 0; }, it => !MAT[it.v][S.form].length);
      const G = MAT[S.mat][S.form];
      chips(gGrade, G.map(([g]) => ({label: g})), (it, i) => i === S.grade, (it, i) => { S.grade = i; });
      $('p b', gGrade).textContent = G[S.grade][1];
      chips(gEnds, ends.map(v => ({label: v, v})), it => it.v === S.ends, it => { S.ends = it.v; }, it => it.v === 'Threaded' && S.size > I4);

      let od, wt, sizeLabel, sizeSub, schLabel;
      if (pipe) {
        range.max = NPS.length - 1; range.value = S.size;
        od = OD[S.size]; wt = SCH[S.sch][S.size];
        sizeLabel = NPS[S.size] + '″'; sizeSub = 'NPS ' + NPS[S.size] + ' · DN ' + DN[S.size];
        const alloyS = ['ss', 'dx', 'ni'].includes(S.mat);
        chips(gSch, SCH_KEYS.filter(k => alloyS || !/^\d+S$/.test(k)).map(k => ({label: schName(k), v: k})), it => it.v === S.sch, it => { S.sch = it.v; }, it => !SCH[it.v][S.size]);
        schLabel = schName(S.sch).toUpperCase();
        $('p', gSch).firstChild.nodeValue = 'Schedule';
        $('.pd-scale', gSize).innerHTML = '<span>' + NPS[0] + '″</span><span>' + NPS[NPS.length - 1] + '″</span>';
      } else {
        range.max = TUBE_OD.length - 1; range.value = S.tsize;
        od = TUBE_OD[S.tsize];
        const ok = TUBE_WT.map(w => w < od / 4);
        if (!ok[S.twt]) S.twt = ok.lastIndexOf(true);
        wt = TUBE_WT[S.twt];
        sizeLabel = fmt(od, od % 1 ? 2 : 0) + ' mm'; sizeSub = 'OD ' + fmt(od / 25.4, 3) + '″';
        chips(gSch, TUBE_WT.map((w, i) => ({label: fmt(w, 2) + ' mm', i})), (it, i) => i === S.twt, (it, i) => { S.twt = i; }, (it, i) => !ok[i]);
        schLabel = 'WT ' + fmt(wt, 2) + ' MM';
        $('p', gSch).firstChild.nodeValue = 'Wall thickness';
        $('.pd-scale', gSize).innerHTML = '<span>6 mm</span><span>42 mm</span>';
      }
      range.style.setProperty('--p', (range.value / range.max * 100) + '%');
      $('strong', gSize).textContent = sizeLabel;
      $('.pd-size-val span', gSize).textContent = sizeSub;
      $('p b', gSize).textContent = pipe ? 'ASME B36.10M' : 'Precision tube';
      $('p b', gMat).textContent = MAT[S.mat].rho.toFixed(2) + ' g/cm³';
      $('p b', gSch).textContent = pipe ? (/^\d+S$/.test(S.sch) || S.mat === 'ss' || S.mat === 'dx' || S.mat === 'ni' ? 'B36.19M' : 'B36.10M') : '';
      $('p b', gForm).textContent = pipe ? NPS[0] + '″–' + NPS[NPS.length - 1] + '″ shown' : '6–42 mm shown';

      const id = od - 2 * wt, kg = (od - wt) * wt * 0.02466 * (MAT[S.mat].rho / 7.85);
      // Visual radius grows with size so the change is felt; the wall keeps true proportion.
      const lo = pipe ? OD[0] : TUBE_OD[0], hi = pipe ? OD[OD.length - 1] : TUBE_OD[TUBE_OD.length - 1];
      const R = 108 + 108 * Math.sqrt((od - lo) / (hi - lo));
      const r = Math.max(R - Math.max(R * wt / od * 2, 4), 6) ;
      model?.update({od,inner:id,radius:.23+.19*Math.sqrt(od/hi),half:.99,measure:'Ø '+od+' × '+wt+' mm'}, {type:S.form});
      tween({R, r: Math.min(r, R - 4), od, wt, id, kg});
      readout.odi.textContent = fmt(od / 25.4, 3) + '″';
      readout.sch.textContent = schLabel;
      $('[data-r=kgft]', studio).textContent = fmt(kg * 0.671969, 2) + ' lb/ft';
      $('[data-r=idp]', studio).textContent = fmt(id / od * 100, 0) + '% of OD';

      const [grade, std] = G[S.grade];
      const gradeOnly = grade.replace(/^(A\d+|API 5L)\s*/, '');
      const material = (std + ' ' + gradeOnly).trim();
      const schHuman = pipe ? schName(S.sch) + ' (' + fmt(wt, 2) + ' mm)' : 'WT ' + fmt(wt, 2) + ' mm';
      const text = [pipe ? 'Pipe' : 'Tube', S.make, material, pipe ? 'NPS ' + NPS[S.size] + ' (' + fmt(od, 1) + ' mm)' : 'OD ' + fmt(od, 2) + ' mm', schHuman, S.ends + ' ends'].join(' · ');
      type(text.toUpperCase());
      current = {pipe, od, wt, id, kg, grade: gradeOnly, std, make: S.make, ends: S.ends, mat: MAT[S.mat], text, size: pipe ? S.size : -1, sch: S.sch, sizeLabel: pipe ? 'NPS ' + NPS[S.size] : 'OD ' + fmt(od, 2) + ' mm', schLabel, NPS, OD, SCH, DN};
      // Feed the enquiry form and WhatsApp.
      if (typeSel) typeSel.value = pipe ? 'Pipe' : 'Tube';
      if (config) {
        config.elements.note.value = text;
        $$('.specs tr.selected-row').forEach(r => r.classList.remove('selected-row'));
      }
      if (studioWa) studioWa.href = waHref('Hello Industrial Supplies, please quote:\n' + text + '\nQuantity: ' + (config ? config.elements.quantity.value + ' ' + config.elements.unit.value : ''));
      listeners.forEach(f => f(current));
    }
    range.addEventListener('input', () => { if (S.form === 'pipe') S.size = +range.value; else S.tsize = +range.value; render(); });
    if (config) config.addEventListener('input', e => { if (e.target.name === 'quantity' || e.target.name === 'unit') render(); });
    // Picking a row in the spec table hands the material to the studio when it maps cleanly.
    const pickRow = b => {
      const t = b.dataset.material.toLowerCase();
      const m = t.includes('duplex') ? 'dx' : t.includes('stainless') ? 'ss' : t.includes('nickel') ? 'ni' : t.includes('alloy steel') ? 'as' : t.includes('copper') ? 'cn' : t.includes('titanium') ? 'ti' : 'cs';
      const f = t.includes('— tube') ? 'tube' : 'pipe';
      const note = config.elements.note.value;
      S.form = f; S.mat = m; S.grade = 0; render();
      config.elements.note.value = note; // keep the table's wording, which buyer.js just set
    };
    $$('.line-enquiry').forEach(b => b.addEventListener('click', () => pickRow(b)));
    // Pause the decorative motion when the studio is off screen.
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => studio.classList.toggle('pd-paused', !e.isIntersecting)).observe(studio);
    // Arriving from search or the finder with ?row=N: show that row's material and keep the pre-filled note.
    const rowN = new URLSearchParams(location.search).get('row');
    const rowBtn = /^\d+$/.test(rowN || '') && $$('.specs tbody tr')[+rowN]?.querySelector('.line-enquiry');
    if (rowBtn && config) pickRow(rowBtn); else render();
  }

  /* =====================================================================
     Technical file: a frosted document folder. Ported from the 21st.dev
     "Frosted Folder Lookbook" (springs, layout and pose maths unchanged).
     ===================================================================== */
  const fileRoot = $('#pd-folder');
  if (fileRoot) {
    const docSpec = c => `<div class="doc"><div class="doc-h"><b>IS</b><span>Specification sheet<br>IS-PT-${c.pipe ? 'P' : 'T'}-${String(c.size + 1).padStart(2, '0')}</span></div><span class="doc-tag">${c.make}</span><h4>${c.pipe ? 'Process pipe' : 'Precision tube'}</h4><dl><div><dt>Standard</dt><dd>${c.std}</dd></div><div><dt>Grade</dt><dd>${c.grade || 'As standard'}</dd></div><div><dt>Size</dt><dd>${c.sizeLabel}</dd></div><div><dt>Outside dia.</dt><dd>${c.od.toFixed(1)} mm</dd></div><div><dt>Wall</dt><dd>${c.wt.toFixed(2)} mm · ${c.schLabel.replace(/^WT.*/, 'specified')}</dd></div><div><dt>Mass</dt><dd>${c.kg.toFixed(2)} kg/m</dd></div><div><dt>Ends</dt><dd>${c.ends}</dd></div></dl><div class="doc-foot"><span>Industrial Supplies (FZE)<br>Sharjah · UAE</span><i class="doc-bars"></i></div></div>`;
    const docDim = c => {
      if (!c.pipe) return `<div class="doc"><div class="doc-h"><b>IS</b><span>Dimensions<br>Precision tube</span></div><h4>Tube data</h4><dl><div><dt>Outside dia.</dt><dd>${c.od.toFixed(2)} mm</dd></div><div><dt>Outside dia. (in)</dt><dd>${(c.od / 25.4).toFixed(3)}″</dd></div><div><dt>Wall</dt><dd>${c.wt.toFixed(2)} mm</dd></div><div><dt>Bore</dt><dd>${c.id.toFixed(2)} mm</dd></div><div><dt>Mass</dt><dd>${c.kg.toFixed(3)} kg/m</dd></div><div><dt>Tolerance</dt><dd>per ${c.std}</dd></div></dl><div class="doc-foot"><span>Values are nominal</span><i class="doc-bars"></i></div></div>`;
      const from = Math.max(0, Math.min(c.size - 3, c.OD.length - 7));
      const rows = c.OD.slice(from, from + 7).map((od, k) => {
        const i = from + k;
        return `<tr class="${i === c.size ? 'row' : ''}"><td>${c.NPS[i]}″</td><td>${od.toFixed(1)}</td>${['10', '40', '80', '160'].map(s => `<td class="${i === c.size && s === c.sch ? 'hi' : ''}">${c.SCH[s] && c.SCH[s][i] ? c.SCH[s][i].toFixed(2) : '–'}</td>`).join('')}</tr>`;
      }).join('');
      return `<div class="doc"><div class="doc-h"><b>IS</b><span>Dimensions<br>ASME B36.10M</span></div><h4>Wall by schedule</h4><table><thead><tr><th>NPS</th><th>OD</th><th>10</th><th>40</th><th>80</th><th>160</th></tr></thead><tbody>${rows}</tbody></table><div class="doc-foot"><span>Millimetres · nominal</span><i class="doc-bars"></i></div></div>`;
    };
    const docCert = c => `<div class="doc"><div class="doc-h"><b>IS</b><span>Inspection certificate<br>EN 10204 · 3.1</span></div><span class="doc-tag">Specimen layout</span><h4>${c.std.split(' (')[0]} ${c.grade}</h4><div class="doc-chem">${c.mat.chem.map(([el, v, max]) => `<div><b>${el}</b><i style="--v:${Math.round(v / max * 100)}%"></i><span>${v < 1 ? v.toFixed(3) : v.toFixed(1)}%</span></div>`).join('')}</div><dl><div><dt>Yield</dt><dd>${c.mat.mech[0]}</dd></div><div><dt>Tensile</dt><dd>${c.mat.mech[1]}</dd></div><div><dt>Elongation</dt><dd>${c.mat.mech[2]}</dd></div></dl><div class="doc-stamp">IS · QC<br>REVIEWED</div><div class="doc-foot"><span>Heat no. on order<br>Mill certificate per lot</span><i class="doc-bars"></i></div></div>`;
    const docInsp = c => `<div class="doc"><div class="doc-h"><b>IS</b><span>Inspection &amp; test plan<br>${c.pipe ? 'Pipe' : 'Tube'} · ${c.mat.name}</span></div><h4>Before dispatch</h4><ul class="doc-check"><li><span>Visual &amp; dimensional<small>OD, wall, length, ends</small></span></li><li><span>PMI verification<small>XRF alloy check per piece</small></span></li><li><span>Hydrostatic / NDT<small>As per ${c.std.split(' (')[0]}</small></span></li><li><span>MTC review<small>Heat numbers traced to marking</small></span></li><li><span>Marking &amp; packing<small>End caps, bundles, export crates</small></span></li></ul><div class="doc-foot"><span>Third-party inspection<br>on request</span><i class="doc-bars"></i></div></div>`;
    // Generic documents for products without a configurator (data in FILES below).
    const head = (a, b) => `<div class="doc-h"><b>IS</b><span>${a}<br>${b}</span></div>`;
    const foot = s => `<div class="doc-foot"><span>${s}</span><i class="doc-bars"></i></div>`;
    const dl = rows => `<dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
    const gSpec = d => `<div class="doc">${head('Specification sheet', d.ref)}<span class="doc-tag">${d.tag}</span><h4>${d.title}</h4>${dl(d.rows)}${foot('Industrial Supplies (FZE)<br>Sharjah · UAE')}</div>`;
    const gDim = d => `<div class="doc">${head('Dimensions', d.ref)}<h4>${d.title}</h4><table><thead><tr>${d.head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${d.rows.map((r, i) => `<tr class="${i === d.hi[0] ? 'row' : ''}">${r.map((v, k) => `<td class="${i === d.hi[0] && k === d.hi[1] ? 'hi' : ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>${foot(d.foot)}</div>`;
    const gCert = d => `<div class="doc">${head('Inspection certificate', 'EN 10204 · 3.1')}<span class="doc-tag">Specimen layout</span><h4>${d.title}</h4><div class="doc-chem">${d.chem.map(([el, v, max]) => `<div><b>${el}</b><i style="--v:${Math.round(v / max * 100)}%"></i><span>${v < 1 ? v.toFixed(3) : v.toFixed(2)}%</span></div>`).join('')}</div>${dl(d.mech)}<div class="doc-stamp">IS · QC<br>REVIEWED</div>${foot('Heat no. on order<br>Mill certificate per lot')}</div>`;
    const gInsp = d => `<div class="doc">${head('Inspection &amp; test plan', d.sub)}<h4>Before dispatch</h4><ul class="doc-check">${d.items.map(([a, b]) => `<li><span>${a}<small>${b}</small></span></li>`).join('')}</ul>${foot('Third-party inspection<br>on request')}</div>`;
    const SS = [['Cr', 16.9, 18], ['Ni', 10.2, 14], ['Mo', 2.08, 3], ['Mn', 1.42, 2], ['C', .021, .03]];
    const SS_MECH = [['Yield', '≥ 170 MPa'], ['Tensile', '≥ 485 MPa'], ['Elongation', '≥ 30 %']];
    const FILES = {
      'butt-weld': {
        spec: {ref: 'IS-BW-04', tag: 'Seamless', title: '90° long radius elbow', rows: [['Standard', 'ASTM A403'], ['Grade', 'WP316L-S'], ['Size', 'NPS 4 · DN 100'], ['Schedule', 'Sch 40S · 6.02 mm'], ['Dimensions', 'ASME B16.9'], ['Ends', 'Bevelled, ASME B16.25'], ['Finish', 'Pickled &amp; passivated']], detail: 'ASTM A403 WP316L-S'},
        dims: {ref: 'ASME B16.9', title: 'Centre to end', head: ['NPS', 'OD', '90° LR', '45° LR', 'Tee'], rows: [['1½″', '48.3', '57', '29', '57'], ['2″', '60.3', '76', '35', '64'], ['3″', '88.9', '114', '51', '86'], ['4″', '114.3', '152', '64', '105'], ['6″', '168.3', '229', '95', '143'], ['8″', '219.1', '305', '127', '178'], ['10″', '273.0', '381', '159', '216']], hi: [3, 2], foot: 'Millimetres · nominal', detail: 'NPS 4 · 90° LR · 152 mm'},
        cert: {title: 'ASTM A403 WP316L', chem: SS, mech: [['Yield', '≥ 170 MPa'], ['Tensile', '≥ 485 MPa'], ['Elongation', '≥ 28 %']]},
        insp: {sub: 'Butt-weld fittings · Stainless', items: [['Visual &amp; dimensional', 'ASME B16.9 tolerances'], ['PMI verification', 'XRF alloy check per piece'], ['Bevel check', '37.5° ± 2.5° to B16.25'], ['Heat treatment record', 'Solution annealed'], ['Marking &amp; packing', 'MSS SP-25 marking, crated']]}
      },
      flanges: {
        spec: {ref: 'IS-FL-06', tag: 'Forged', title: 'Weld neck flange', rows: [['Standard', 'ASTM A182'], ['Grade', 'F316L'], ['Size', 'NPS 6 · DN 150'], ['Pressure class', 'Class 300'], ['Facing', 'Raised face, 125–250 AARH'], ['Bore', 'To Sch 40S'], ['Dimensions', 'ASME B16.5']], detail: 'ASTM A182 F316L · Class 300'},
        dims: {ref: 'ASME B16.5 · Class 300', title: 'Flange dimensions', head: ['NPS', 'OD', 'Thk.', 'PCD', 'Bolts'], rows: [['2″', '165', '22.3', '127.0', '8 × ⅝″'], ['3″', '210', '28.6', '168.1', '8 × ¾″'], ['4″', '254', '31.8', '200.2', '8 × ¾″'], ['6″', '318', '36.6', '269.9', '12 × ¾″'], ['8″', '381', '41.3', '330.2', '12 × ⅞″'], ['10″', '445', '47.7', '387.4', '16 × 1″'], ['12″', '521', '50.8', '450.8', '16 × 1⅛″']], hi: [3, 1], foot: 'Millimetres · nominal', detail: 'NPS 6 · Class 300 · 318 mm OD'},
        cert: {title: 'ASTM A182 F316L', chem: SS, mech: SS_MECH},
        insp: {sub: 'Flanges · Stainless', items: [['Visual &amp; dimensional', 'OD, PCD, bore, hub per B16.5'], ['Face finish', 'Raised face 125–250 AARH'], ['PMI verification', 'XRF alloy check per piece'], ['Ultrasonic test', 'On request, per ASTM A388'], ['Marking &amp; packing', 'Face protectors, crated']]}
      },
      forged: {
        spec: {ref: 'IS-FF-01', tag: 'Forged', title: 'Socket-weld 90° elbow', rows: [['Standard', 'ASTM A182'], ['Grade', 'F316L'], ['Size', 'NPS 1 · DN 25'], ['Pressure class', 'Class 3000'], ['Ends', 'Socket weld'], ['Dimensions', 'ASME B16.11'], ['Finish', 'Machined, pickled']], detail: 'ASTM A182 F316L · Class 3000'},
        dims: {ref: 'ASME B16.11 · Socket weld', title: '90° elbow', head: ['NPS', 'Bore', 'Depth', 'A 3000', 'A 6000'], rows: [['½″', '21.95', '10', '15.5', '19.0'], ['¾″', '27.30', '13', '19.5', '22.5'], ['1″', '34.05', '13', '22.5', '27.0'], ['1¼″', '42.80', '13', '27.0', '32.0'], ['1½″', '48.90', '13', '32.0', '38.0'], ['2″', '61.35', '16', '38.0', '41.0']], hi: [2, 3], foot: 'Millimetres · nominal', detail: 'NPS 1 · Class 3000 · A 22.5 mm'},
        cert: {title: 'ASTM A182 F316L', chem: SS, mech: SS_MECH},
        insp: {sub: 'Forged fittings · Stainless', items: [['Visual &amp; dimensional', 'ASME B16.11 tolerances'], ['Socket &amp; thread gauging', 'Go / no-go per piece'], ['PMI verification', 'XRF alloy check per piece'], ['Hardness check', 'Sample basis'], ['Marking &amp; packing', 'MSS SP-25 marking, boxed']]}
      },
      bars: {
        spec: {ref: 'IS-RB-50', tag: 'Bright bar', title: 'Round bar', rows: [['Standard', 'ASTM A276 / A479'], ['Grade', '316L'], ['Diameter', 'Ø 50 mm'], ['Tolerance', 'h9 (0 / −0.062 mm)'], ['Condition', 'Solution annealed'], ['Finish', 'Peeled &amp; polished'], ['Length', '3–6 m random']], detail: 'ASTM A479 316L · Ø 50 mm'},
        dims: {ref: 'Bright bar · h9', title: 'Diameter &amp; mass', head: ['Ø mm', 'Ø in', 'kg/m', 'h9 tol.'], rows: [['20', '0.787', '2.49', '−0.052'], ['25', '0.984', '3.89', '−0.052'], ['32', '1.260', '6.38', '−0.062'], ['40', '1.575', '9.96', '−0.062'], ['50', '1.969', '15.57', '−0.062'], ['63', '2.480', '24.72', '−0.074'], ['80', '3.150', '39.86', '−0.074']], hi: [4, 2], foot: 'Mass for 316L · 7.93 g/cm³', detail: 'Ø 50 mm · 15.57 kg/m'},
        cert: {title: 'ASTM A479 316L', chem: SS, mech: SS_MECH},
        insp: {sub: 'Round bars · Stainless', items: [['Visual &amp; dimensional', 'Diameter, ovality, length'], ['Ultrasonic test', 'Per ASTM A388 on request'], ['Straightness', 'Checked per bar'], ['PMI verification', 'XRF alloy check per bar'], ['Marking &amp; packing', 'Heat no. stamped, bundled']]}
      },
      valves: {
        spec: {ref: 'IS-GV-02', tag: 'Flanged RF', title: 'Globe valve', rows: [['Design', 'API 623 / BS 1873'], ['Body', 'ASTM A351 CF8M'], ['Size', 'NPS 2 · DN 50'], ['Pressure class', 'Class 150'], ['Face to face', 'ASME B16.10'], ['Operation', 'Handwheel, rising stem'], ['Testing', 'API 598']], detail: 'ASTM A351 CF8M · NPS 2'},
        dims: {ref: 'ASME B16.10 · Globe', title: 'Face to face', head: ['NPS', 'DN', 'Cl. 150', 'Cl. 300'], rows: [['1″', '25', '127', '203'], ['1½″', '40', '165', '229'], ['2″', '50', '203', '267'], ['3″', '80', '241', '318'], ['4″', '100', '292', '356'], ['6″', '150', '406', '444'], ['8″', '200', '495', '559']], hi: [2, 2], foot: 'Millimetres · raised face', detail: 'NPS 2 · Class 150 · 203 mm'},
        cert: {title: 'ASTM A351 CF8M', chem: [['Cr', 18.6, 21], ['Ni', 10.4, 12], ['Mo', 2.3, 3], ['Mn', .9, 1.5], ['C', .06, .08]], mech: [['Yield', '≥ 205 MPa'], ['Tensile', '≥ 485 MPa'], ['Elongation', '≥ 30 %']]},
        insp: {sub: 'Industrial valves · CF8M', items: [['Shell test', 'Hydrostatic per API 598'], ['Seat test', 'High and low pressure'], ['Backseat test', 'Per API 598'], ['PMI verification', 'Body, bonnet and trim'], ['Marking &amp; packing', 'MSS SP-25 tag, ends capped']]}
      }
    };
    const preset = !studio && FILES[$('.multi')?.dataset.key];
    const SHEETS = [
      {code: 'Doc 01', title: 'Specification sheet', make: c => c.preset ? gSpec(c.preset.spec) : docSpec(c), detail: c => c.preset ? c.preset.spec.detail : c.std + ' ' + c.grade},
      {code: 'Doc 02', title: 'Dimensions', make: c => c.preset ? gDim(c.preset.dims) : docDim(c), detail: c => c.preset ? c.preset.dims.detail : c.sizeLabel + ' · ' + c.schLabel},
      {code: 'Doc 03', title: 'Mill certificate', make: c => c.preset ? gCert(c.preset.cert) : docCert(c), detail: () => 'EN 10204 type 3.1'},
      {code: 'Doc 04', title: 'Inspection plan', make: c => c.preset ? gInsp(c.preset.insp) : docInsp(c), detail: c => c.preset ? c.preset.insp.items.slice(0, 3).map(i => i[0].split(' ')[0]).join(' · ') : 'PMI · NDT · MTC'}
    ];
    const n = SHEETS.length;

    // #region geometry (from the original component)
    const ASPECT = .75, SPINE = .07, HINT_H = 26, PRINT_RATIO = 1.36;
    const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
    const PAPER = [{dx: .05, dy: -.04, w: .9, h: .955, r: -1.6}, {dx: .062, dy: .004, w: .94, h: .93, r: 1.1}, {dx: .055, dy: .036, w: .86, h: .96, r: -.5}];
    const STACK = [{dx: -.02, r: -2.2}, {dx: .025, r: 1.4}, {dx: -.01, r: -.8}, {dx: .015, r: .6}];
    const SPREAD_R = [-3, 1.6, -1.4, 2.8];
    function layoutFor(W, H, n) {
      const compact = W < 700;
      const g = compact ? 16 : W < 1100 ? 40 : 56;
      const vp = compact ? 18 : 28;
      const cy = (H - vp - HINT_H) / 2;
      const areaH = cy * 2 - vp * 2;
      const fh = Math.max(120, Math.round(compact ? Math.min(areaH / 1.14, (W - g * 2) / 1.1 / ASPECT) : Math.min(areaH / 1.3, H * .66, (W / 2 - g) / 1.23 / ASPECT)));
      const fw = Math.round(fh * ASPECT);
      const closed = {x: W / 2 - fw / 2, y: cy - fh / 2};
      const cols = compact ? 2 : Math.max(1, n);
      const rows = Math.ceil(Math.max(1, n) / cols);
      const gap = Math.max(12, Math.round(fw * .06));
      const turn = Math.sin(((compact ? 1.5 : 3) * Math.PI) / 180) * (PRINT_RATIO / 2);
      const pw = Math.floor(Math.min((W - g * 2 - gap * (cols - 1)) / (cols + turn * 2), fw * .66, compact ? (fh * 1.1 - gap * (rows - 1)) / rows / PRINT_RATIO : fw));
      const ph = Math.round(pw * PRINT_RATIO);
      const cards = [];
      for (let i = 0; i < n; i++) {
        const c = i % cols, r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols);
        cards.push({x: W / 2 + (c - (inRow - 1) / 2) * (pw + gap), y: cy + (r - (rows - 1) / 2) * (ph + gap), r: compact ? SPREAD_R[i % 4] * .5 : SPREAD_R[i % 4]});
      }
      const bcW = fw * (compact ? .24 : .27);
      const jaw = {x: closed.x + fw - (bcW * 8) / 120, y: closed.y + fh * .415};
      const hintTop = H - vp - HINT_H;
      const rest = compact ? {x: W / 2 + fw * .3, y: closed.y + fh + (hintTop - closed.y - fh) * .52, r: -16} : {x: jaw.x + fw * .43 + bcW * .92, y: closed.y + fh * .97, r: 18};
      const via = compact ? {x: jaw.x + bcW * .55, y: jaw.y + (rest.y - jaw.y) * .35} : {x: jaw.x + (rest.x - jaw.x) * .85, y: jaw.y};
      return {W, H, compact, g, vp, cy, fw, fh, closed, pw, ph, gap, cards, n, bcW, jaw, rest, via};
    }
    const restState = (n, open) => { const v = open ? 1 : 0; return {cover: v, vc: 0, clip: v, vk: 0, prints: Array.from({length: n}, () => v), vp: Array.from({length: n}, () => 0)}; };
    function step(S, open, ms) {
      const n = S.prints.length;
      let left = Math.min(ms, 100) / 1000;
      while (left > 1e-6) {
        const dt = Math.min(left, .008); left -= dt;
        const clipTo = open || S.cover > .02 ? 1 : 0;
        S.vk += ((clipTo - S.clip) * 110 - S.vk * 19) * dt; S.clip += S.vk * dt;
        let home = true;
        for (let i = 0; i < n; i++) if (S.prints[i] > .06) home = false;
        const coverTo = open ? (S.clip > .4 || S.cover > .001 ? 1.07 : -.07) : home ? -.07 : 1.07;
        S.vc += ((coverTo - S.cover) * 22 - S.vc * 5.4) * dt; S.cover += S.vc * dt;
        if (S.cover > 1) { S.cover = 1; S.vc = S.vc > .3 ? -S.vc * .3 : 0; } else if (S.cover < 0) { S.cover = 0; S.vc = S.vc < -.3 ? -S.vc * .24 : 0; }
        for (let i = 0; i < n; i++) {
          const p = S.prints[i];
          const to = open ? ((S.cover > .56 && (i === n - 1 || S.prints[i + 1] > .2)) || p > .02 ? 1 : 0) : (i === 0 || S.prints[i - 1] < .8 || p < .98 ? 0 : 1);
          S.vp[i] += ((to - p) * 90 - S.vp[i] * 15.5) * dt; S.prints[i] = p + S.vp[i] * dt;
        }
      }
      const goal = open ? 1 : 0;
      let still = Math.abs(S.clip - goal) < .002 && Math.abs(S.vk) < .02 && S.cover === goal && S.vc === 0;
      for (let i = 0; i < n; i++) if (Math.abs(S.prints[i] - goal) > .002 || Math.abs(S.vp[i]) > .02) still = false;
      if (still) { S.clip = goal; S.vk = 0; for (let i = 0; i < n; i++) { S.prints[i] = goal; S.vp[i] = 0; } }
      return still;
    }
    function pose(L, S, lift) {
      const angle = clamp01(S.cover) * 180, cos = Math.cos((angle * Math.PI) / 180);
      const leftEdge = L.compact ? 0 : Math.min(0, SPINE * L.fw + (1 - SPINE) * L.fw * cos);
      const bx = L.W / 2 - (leftEdge + L.fw) / 2, by = L.closed.y;
      const prints = [];
      for (let i = 0; i < L.n; i++) {
        const k = STACK[i % 4], p = S.prints[i], pc = clamp01(p);
        const hx = bx + L.fw * (.535 + k.dx);
        const hy = by + L.fh * (.04 + i * .012) + L.ph / 2 - lift * (1 - clamp01(S.cover * 6)) * (.06 + .012 * i) * L.fh;
        const c = L.cards[i];
        const swing = Math.max(-5, Math.min(5, S.vp[i] * 1.5)) * (c.x < hx ? 1 : -1);
        prints.push({x: hx + (c.x - hx) * p, y: hy + (c.y - hy) * p, r: k.r + (c.r - k.r) * p + swing * Math.sin(pc * Math.PI), p});
      }
      const u = Math.max(0, Math.min(1.02, S.clip));
      const jx = (1 - u) * (1 - u) * L.jaw.x + 2 * (1 - u) * u * L.via.x + u * u * L.rest.x;
      const jy = (1 - u) * (1 - u) * L.jaw.y + 2 * (1 - u) * u * L.via.y + u * u * L.rest.y;
      return {bx, by, angle, front: angle < 90, flash: Math.sin((angle * Math.PI) / 180) * .2, clip: {x: jx, y: jy, r: L.rest.r * u}, prints};
    }
    // #endregion

    const U = 'pdf';
    fileRoot.className = 'ffl-root';
    fileRoot.innerHTML = `<div class="ffl-glow" aria-hidden="true"></div><div class="ffl-rig"><div class="ffl-shell">
      <div class="ffl-back" aria-hidden="true"></div><div class="ffl-tab" aria-hidden="true"></div>
      ${PAPER.map((k, i) => `<div class="ffl-paper${i === PAPER.length - 1 ? ' ffl-ruled' : ''}" aria-hidden="true" style="left:${((.5 + k.dx - k.w / 2) * 100).toFixed(2)}%;top:${((.5 + k.dy - k.h / 2) * 100).toFixed(2)}%;width:${(k.w * 100).toFixed(2)}%;height:${(k.h * 100).toFixed(2)}%;transform:rotate(${k.r}deg)"></div>`).join('')}
      ${SHEETS.map(s => `<div class="ffl-sheet" role="button" tabindex="-1" aria-label="${esc(s.title)}, open larger"><div class="ffl-in"><div class="ffl-doc-slot"></div><div class="ffl-cap"><span class="ffl-name">${esc(s.title)}</span><span class="ffl-code">${esc(s.code)}</span><span class="ffl-det"></span></div></div></div>`).join('')}
      <div class="ffl-cover" style="left:${SPINE * 100}%;transform-origin:0 50%"><div class="ffl-sheen" aria-hidden="true"></div><div class="ffl-face">
        <div class="ffl-head"><h3 class="ffl-title">Technical file</h3><p>${esc($('h1').textContent)}</p><p>Sharjah · Est. 1993</p></div>
        <div class="ffl-foot"><p>Industrial Supplies</p>
          <svg class="ffl-mark" viewBox="0 0 300 84" role="img" aria-label="IS"><defs>
            <linearGradient id="${U}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset=".42" stop-color="#c9a66b"/><stop offset=".56" stop-color="#fff4dc"/><stop offset="1" stop-color="#8f6f3a"/></linearGradient>
            <filter id="${U}f" x="-8%" y="-30%" width="116%" height="160%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.016 0.03" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="24" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="1.4" result="b"/><feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -6" result="goo"/><feGaussianBlur in="goo" stdDeviation="1.6" result="h"/><feSpecularLighting in="h" surfaceScale="4" specularConstant="1.25" specularExponent="18" lighting-color="#ffffff" result="s"><feDistantLight azimuth="235" elevation="44"/></feSpecularLighting><feComposite in="s" in2="goo" operator="in" result="sp"/><feComposite in="goo" in2="sp" operator="arithmetic" k1="0" k2="0.78" k3="0.7" k4="0"/></filter></defs>
            <text x="150" y="62" text-anchor="middle" font-family="'Instrument Serif',Georgia,serif" font-style="italic" font-size="74" fill="none" stroke="url(#${U}c)" stroke-width="3.6" stroke-linejoin="round" filter="url(#${U}f)">IS · 1993</text></svg></div>
        <svg class="ffl-pclip" viewBox="0 0 24 94" aria-hidden="true"><defs><linearGradient id="${U}p" x1="0" y1="0" x2="1" y2="0" gradientTransform="rotate(18 .5 .5)"><stop offset="0" stop-color="#9aa3ad"/><stop offset=".3" stop-color="#f6f8fa"/><stop offset=".5" stop-color="#7f8891"/><stop offset=".72" stop-color="#eef1f4"/><stop offset="1" stop-color="#6d767f"/></linearGradient></defs><path d="M9 26V72a4.5 4.5 0 0 0 9 0V12a8 8 0 0 0-16 0V80a10 10 0 0 0 20 0V30" fill="none" stroke="url(#${U}p)" stroke-width="2.1" stroke-linecap="round"/></svg>
      </div></div>
      <div class="ffl-spine" style="width:${SPINE * 100}%" aria-hidden="true"></div>
      <svg class="ffl-bclip" viewBox="0 0 120 64" aria-hidden="true" style="transform-origin:80% 50%"><defs><linearGradient id="${U}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f5f8"/><stop offset=".5" stop-color="#8b939c"/><stop offset="1" stop-color="#dfe4ea"/></linearGradient><linearGradient id="${U}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2c3134"/><stop offset=".35" stop-color="#0c0e0f"/><stop offset="1" stop-color="#1b1f21"/></linearGradient><linearGradient id="${U}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="${U}k"><path d="M76 5h30a5 5 0 0 1 5 5v44a5 5 0 0 1-5 5H76z"/></clipPath></defs><path d="M80 15C60 19 46 27 31 23.5a9 9 0 1 0 0 17C46 37 60 45 80 49" fill="none" stroke="url(#${U}w)" stroke-width="2.6" stroke-linecap="round"/><path d="M76 5h30a5 5 0 0 1 5 5v44a5 5 0 0 1-5 5H76z" fill="url(#${U}b)"/><g clip-path="url(#${U}k)"><rect class="gloss" x="86" y="5" width="9" height="54" fill="url(#${U}g)"/></g><path d="M76 5v54" stroke="#3b4246" stroke-width="1.4"/></svg>
    </div></div>
    <button type="button" class="ffl-hint" aria-expanded="false"><i aria-hidden="true"></i><span>Open the file</span></button>`;

    const shell = $('.ffl-shell', fileRoot), cover = $('.ffl-cover', fileRoot), face = $('.ffl-face', fileRoot), rig = $('.ffl-rig', fileRoot);
    const sheetEls = $$('.ffl-sheet', fileRoot), bclip = $('.ffl-bclip', fileRoot), pclip = $('.ffl-pclip', fileRoot), hint = $('.ffl-hint', fileRoot), tab = $('.ffl-tab', fileRoot);
    const grad = $(`#${U}p`, fileRoot), light = $('feDistantLight', fileRoot), gloss = $('.gloss', fileRoot);
    const m = {L: null, S: restState(n, false), open: false, raf: 0, last: 0, mx: 0, my: 0, tx: 0, ty: 0, vx: 0, vy: 0, hover: 0, lift: 0, vl: 0};

    const fillDocs = c => sheetEls.forEach((el, i) => {
      $('.ffl-doc-slot', el).innerHTML = SHEETS[i].make(c);
      $('.ffl-det', el).textContent = SHEETS[i].detail(c);
    });
    listeners.push(fillDocs);
    if (current) fillDocs(current); else if (preset) fillDocs({preset});

    function paint() {
      const L = m.L; if (!L) return;
      const P = pose(L, m.S, m.lift);
      const amp = 10 - 7.5 * (P.angle / 180);
      shell.style.transformOrigin = (L.W / 2 - P.bx).toFixed(1) + 'px ' + (L.cy - P.by).toFixed(1) + 'px';
      shell.style.transform = 'translate3d(' + P.bx.toFixed(2) + 'px,' + P.by.toFixed(2) + 'px,0) rotateX(' + (-m.ty * amp).toFixed(3) + 'deg) rotateY(' + (m.tx * amp).toFixed(3) + 'deg)';
      shell.style.setProperty('--ffl-lx', (50 + m.tx * 40).toFixed(1) + '%');
      shell.style.setProperty('--ffl-ly', (38 + m.ty * 34).toFixed(1) + '%');
      shell.style.setProperty('--ffl-fl', P.flash.toFixed(3));
      cover.style.transform = 'rotateY(' + (-P.angle).toFixed(2) + 'deg)';
      face.style.opacity = P.front ? '1' : '0';
      P.prints.forEach((q, i) => {
        const el = sheetEls[i];
        const deep = (1 - Math.max(0, Math.min(1, q.p))) * L.fw * .007 * (1 + i * .2);
        el.style.transform = 'translate3d(' + (q.x - L.pw / 2 - P.bx - m.tx * deep).toFixed(2) + 'px,' + (q.y - L.ph / 2 - P.by - m.ty * deep).toFixed(2) + 'px,0) rotate(' + q.r.toFixed(3) + 'deg)';
        el.style.zIndex = P.front ? '2' : '6';
      });
      bclip.style.transform = 'translate3d(' + (P.clip.x - L.jaw.x - (P.bx - L.closed.x)).toFixed(2) + 'px,' + (P.clip.y - L.jaw.y).toFixed(2) + 'px,0) rotate(' + P.clip.r.toFixed(2) + 'deg)';
      grad.setAttribute('gradientTransform', 'rotate(' + (18 + m.tx * 50 + m.ty * 24).toFixed(1) + ' .5 .5)');
      light.setAttribute('azimuth', (235 + m.tx * 70).toFixed(1));
      gloss.setAttribute('x', (86 + m.tx * 9).toFixed(1));
    }
    function kick() {
      if (m.raf) return;
      m.last = 0;
      const tick = () => {
        const now = performance.now(), dt = m.last ? Math.min(100, now - m.last) : 16;
        m.last = now;
        let still = true;
        if (reduced) { m.S = restState(n, m.open); m.tx = m.ty = m.vx = m.vy = m.lift = m.vl = 0; }
        else {
          still = step(m.S, m.open, dt);
          let left = dt / 1000;
          while (left > 1e-6) {
            const h = Math.min(left, .008); left -= h;
            m.vx += ((m.mx - m.tx) * 70 - m.vx * 11.5) * h; m.tx += m.vx * h;
            m.vy += ((m.my - m.ty) * 70 - m.vy * 11.5) * h; m.ty += m.vy * h;
            m.vl += ((m.hover - m.lift) * 150 - m.vl * 14) * h; m.lift += m.vl * h;
          }
          if (Math.abs(m.mx - m.tx) > .002 || Math.abs(m.my - m.ty) > .002 || Math.abs(m.vx) > .01 || Math.abs(m.vy) > .01) still = false;
          if (Math.abs(m.hover - m.lift) > .003 || Math.abs(m.vl) > .01) still = false;
        }
        paint();
        m.raf = still ? 0 : requestAnimationFrame(tick);
      };
      m.raf = requestAnimationFrame(tick);
    }
    function layout() {
      const W = fileRoot.clientWidth, H = fileRoot.clientHeight;
      if (W < 10 || H < 10) return;
      const L = m.L = layoutFor(W, H, n);
      shell.style.width = L.fw + 'px'; shell.style.height = L.fh + 'px';
      tab.style.display = L.compact ? 'none' : '';
      sheetEls.forEach(el => { el.style.width = L.pw + 'px'; el.style.height = L.ph + 'px'; });
      fileRoot.style.setProperty('--ffl-t', Math.max(11, Math.min(19, L.fw * .031)).toFixed(2) + 'px');
      fileRoot.style.setProperty('--ffl-s', Math.max(7, Math.min(10.5, L.fw * .0165)).toFixed(2) + 'px');
      fileRoot.style.setProperty('--ffl-c', Math.max(9.5, Math.min(13, L.pw * .056)).toFixed(2) + 'px');
      fileRoot.style.setProperty('--ffl-m', Math.max(6, Math.round(L.pw * .05)) + 'px');
      const pcH = L.fh * .17;
      pclip.setAttribute('width', pcH * 24 / 94); pclip.setAttribute('height', pcH); pclip.style.top = (-pcH * .13) + 'px';
      bclip.setAttribute('width', L.bcW); bclip.setAttribute('height', L.bcW * 64 / 120);
      bclip.style.marginLeft = (L.fw - L.bcW * 104 / 120) + 'px'; bclip.style.marginTop = (L.fh * .415 - L.bcW * 32 / 120) + 'px';
      hint.style.bottom = L.vp + 'px'; hint.style.height = HINT_H + 'px';
      rig.style.visibility = 'visible';
      paint();
    }
    new ResizeObserver(layout).observe(fileRoot);
    layout();

    function toggle(next) {
      const to = next === undefined ? !m.open : next;
      if (to === m.open) return;
      m.open = to; if (to) m.hover = 0;
      fileRoot.classList.toggle('ffl-open', to);
      hint.setAttribute('aria-expanded', String(to));
      $('span', hint).textContent = to ? 'Close the file' : 'Open the file';
      sheetEls.forEach(el => el.tabIndex = to ? 0 : -1);
      kick();
    }
    shell.addEventListener('click', () => toggle());
    hint.addEventListener('click', () => toggle());
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && m.open && !$('.pd-doc-dialog[open]')) toggle(false); });
    fileRoot.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || reduced) return;
      const r = fileRoot.getBoundingClientRect();
      m.mx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      m.my = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      kick();
    });
    fileRoot.addEventListener('pointerleave', () => { m.mx = m.my = 0; m.hover = 0; kick(); });
    shell.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !reduced) { m.hover = m.open ? 0 : 1; kick(); } });
    shell.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { m.hover = 0; kick(); } });

    // Open a document full size.
    const dlg = document.createElement('dialog');
    dlg.className = 'pd-doc-dialog'; dlg.setAttribute('aria-label', 'Document');
    document.body.append(dlg);
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    sheetEls.forEach((el, i) => {
      const show = e => {
        if (!m.open) return;
        e.stopPropagation();
        dlg.innerHTML = '<button type="button" class="close" aria-label="Close document">×</button>';
        dlg.append($('.ffl-in', el).cloneNode(true));
        $('.close', dlg).onclick = () => dlg.close();
        dlg.showModal();
      };
      el.addEventListener('click', show);
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(e); } });
    });
  }
})();
