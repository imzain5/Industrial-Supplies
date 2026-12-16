/* Clients & contractors: interactive partner wall.
   Projects come from projects-data.js (the company profile register). A client is linked only
   where the project name names it; a contractor where the register lists it as contractor. */
(() => {
  const root = document.querySelector('.pt');
  if (!root) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const T = s => (window.tr ? window.tr(s) : s);
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const P = window.PROJECTS || [];

  const CLIENT = {
    'Sadara': [/sadara/i, 'Petrochemicals'],
    'Petro Rabigh': [/rabigh/i, 'Refining & petrochemicals'],
    'YASREF': [/yasref|yerp/i, 'Refining'],
    'SAMREF': [/samref/i, 'Refining'],
    'Tasnee': [/tasnee/i, 'Petrochemicals'],
    'NATPET': [/natpet/i, 'Petrochemicals'],
    'SASREF': [/sasref/i, 'Refining'],
    'SABIC': [/sabic/i, 'Petrochemicals'],
    'Emirates Global Aluminium': [null, 'Aluminium'],
    'Advanced Petrochemical Company': [null, 'Petrochemicals'],
    'Sahara Petrochemicals': [/sahara/i, 'Petrochemicals'],
    'Yanpet': [null, 'Petrochemicals'],
    'Ma’aden Phosphate Company': [null, 'Mining & phosphates'],
    'Saudi Electricity Company': [null, 'Power'],
    'Sharjah Electricity, Water and Gas Authority': [null, 'Utilities'],
    'Saline Water Conversion Corporation': [/swcc/i, 'Desalination'],
    'Marafiq': [null, 'Utilities'],
    'Qassim Cement': [null, 'Cement'],
    'DUGAS': [null, 'Gas'],
    'SATORP': [/satorp/i, 'Refining'],
    'Sipchem': [/sipchem/i, 'Petrochemicals'],
    'S-Chem': [/s-chem/i, 'Chemicals'],
    'Cristal': [null, 'Titanium dioxide']
  };
  const CONTRACTOR = {
    'SNC-Lavalin': 'SNC', 'Saipem': 'Saipem', 'WorleyParsons': 'Worley', 'Daewoo E&C': 'Daewoo', 'Fluor Arabia Limited': 'Fluor',
    'JGC': 'JGC', 'Hyundai Engineering & Construction': 'Hyundai', 'Bechtel': 'Bechtel', 'Daelim': 'Daelim', 'Samsung': 'Samsung',
    'Técnicas Reunidas': 'Técnicas', 'Technip': 'Technip', 'Tecnimont Arabia': 'Tecnimont', 'Enppi': 'Enppi', 'Doosan': 'Doosan',
    'Bonatti': 'Bonatti', 'Gulf Consolidated Contractors': 'Gulf Consolidated', 'CTCI': 'CTCI', 'Sinopec': 'Sinopec', 'Anabeeb': 'ANABEEB', 'AYTB': 'AYTB'
  };
  function projectsFor(name, role) {
    if (role === 'client') { const re = CLIENT[name]?.[0]; return re ? P.filter(p => re.test(p[0])) : []; }
    const key = CONTRACTOR[name]; return key ? P.filter(p => p[1].includes(key)) : [];
  }

  /* Tiles: badges, staggered entrance, pointer spotlight */
  const cells = $$('.pt-cell', root);
  cells.forEach((cell, i) => {
    const tile = $('.pt-tile', cell), name = tile.dataset.name, role = cell.dataset.role, list = projectsFor(name, role);
    tile._list = list;
    const badge = $('.pt-badge', tile);
    if (list.length) { badge.hidden = false; badge.textContent = list.length; badge.title = list.length + ' projects'; cell.classList.add('has-projects'); }
    const sector = role === 'client' ? CLIENT[name]?.[1] : 'EPC contractor';
    $('.pt-cap small', tile).textContent = T(list.length ? list.length + (list.length === 1 ? ' project' : ' projects') : (sector || (role === 'client' ? 'Client' : 'Contractor')));
    tile.setAttribute('aria-label', name + (list.length ? ', ' + list.length + ' projects' : '') + '. ' + T('View details'));
    cell.style.setProperty('--i', i);
    tile.addEventListener('pointermove', e => {
      const r = tile.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      tile.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); tile.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      if (!reduced()) tile.style.setProperty('--tilt', `rotateX(${((.5 - y) * 6).toFixed(2)}deg) rotateY(${((x - .5) * 8).toFixed(2)}deg)`);
    });
    tile.addEventListener('pointerleave', () => tile.style.removeProperty('--tilt'));
    tile.addEventListener('click', () => open(tile, name, role, sector));
  });

  /* Reveal on scroll */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    root.classList.add('pt-on'); count(); io.disconnect();
  }), { threshold: 0, rootMargin: '0px 0px -20% 0px' });
  io.observe(root);
  function count() {
    $$('.pt-stats dd', root).forEach(dd => {
      const to = +dd.dataset.to, from = to > 1000 ? to - 40 : 0;
      if (reduced()) return;
      const t0 = performance.now(), f = now => {
        const p = Math.min(1, (now - t0) / 1600), e = 1 - Math.pow(1 - p, 4);
        dd.textContent = Math.round(from + (to - from) * e); if (p < 1) requestAnimationFrame(f);
      };
      dd.textContent = from; requestAnimationFrame(f);
    });
  }

  /* Tabs with sliding ink */
  const tabs = $('.pt-tabs', root), ink = $('.pt-tabs-ink', tabs);
  const place = b => { ink.style.width = b.offsetWidth + 'px'; ink.style.transform = `translateX(${b.offsetLeft}px)`; };
  $$('button', tabs).forEach(b => b.addEventListener('click', () => {
    $$('button', tabs).forEach(x => x.setAttribute('aria-pressed', String(x === b))); place(b);
    const f = b.dataset.f; let n = 0;
    cells.forEach(c => {
      const show = f === 'all' || c.dataset.role === f; c.hidden = !show;
      if (show && !reduced()) { c.style.setProperty('--i', n++); c.classList.remove('pt-pop'); void c.offsetWidth; c.classList.add('pt-pop'); }
    });
  }));
  requestAnimationFrame(() => place($('[aria-pressed=true]', tabs)));
  addEventListener('resize', () => place($('[aria-pressed=true]', tabs)));

  /* Partner panel */
  const dlg = document.createElement('dialog'); dlg.className = 'pt-dialog'; dlg.setAttribute('aria-labelledby', 'pt-d-title');
  document.body.append(dlg);
  const shut = HTMLDialogElement.prototype.close;
  const close = () => { if (!dlg.open || dlg.classList.contains('closing')) return; if (reduced()) return shut.call(dlg); dlg.classList.add('closing'); setTimeout(() => { shut.call(dlg); dlg.classList.remove('closing'); }, 300); };
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  function open(tile, name, role, sector) {
    const list = tile._list || [];
    dlg.replaceChildren();
    const x = el('button', 'pt-d-x', '×'); x.type = 'button'; x.setAttribute('aria-label', T('Close')); x.onclick = close;
    const head = el('div', 'pt-d-head');
    const logo = el('div', 'pt-d-logo'); const im = new Image(); im.src = $('img', tile).src; im.alt = name; logo.append(im);
    const id = el('div', 'pt-d-id');
    id.append(el('p', 'pt-d-role', role === 'client' ? T('Client') + (sector ? ' · ' + T(sector) : '') : T('EPC contractor')), el('h3', null, name));
    id.lastChild.id = 'pt-d-title';
    head.append(logo, id);
    const body = el('div', 'pt-d-body');
    if (list.length) {
      const countries = [...new Set(list.map(p => p[2]))];
      const facts = el('dl', 'pt-d-facts');
      [[T('Projects supplied'), list.length], [T(countries.length === 1 ? 'Country' : 'Countries'), countries.length]].forEach(([k, v]) => { const d = el('div'); d.append(el('dt', null, k), el('dd', null, v)); facts.append(d); });
      body.append(facts, el('h4', null, T('Projects supplied together')));
      const ol = el('ol', 'pt-d-list');
      list.forEach((p, i) => {
        const li = el('li'); li.style.setProperty('--i', i);
        const t = el('div'); t.append(el('b', null, T(p[0])), el('small', null, [role === 'client' && p[1] ? T('with') + ' ' + p[1] : '', T(p[2])].filter(Boolean).join(' · ')));
        li.append(el('span', 'pt-d-n', String(i + 1).padStart(2, '0')), t, el('em', null, T(p[3])));
        ol.append(li);
      });
      body.append(ol);
    } else {
      body.append(el('p', 'pt-d-note', T(role === 'client'
        ? 'A long-standing client of Industrial Supplies. Ask us about the materials we supply for their plants.'
        : 'An EPC contractor we supply on major projects across the region. Ask us about our work together.')));
    }
    const ctas = el('div', 'pt-d-ctas');
    const reg = el('a', 'pt-d-reg'); reg.href = 'projects.html#register'; reg.append(el('span', null, T('Full project register')), el('i', null, '→'));
    const wa = el('a', 'pt-d-wa'); wa.target = '_blank'; wa.rel = 'noopener';
    wa.href = (window.waLink || (t => 'https://wa.me/971556892085?text=' + encodeURIComponent(t)))('Hello, I would like to discuss materials for a ' + name + ' project.');
    wa.innerHTML = window.waIcon || ''; wa.append(el('span', null, T('Discuss a project')));
    ctas.append(reg, wa); body.append(ctas);
    dlg.append(x, head, body);
    logo.classList.add('pt-glow');
    $$('.pt-d-list li, .pt-d-note', body).forEach(n => n.classList.add('pt-glow'));
    dlg.dataset.glow = role === 'client' ? 'client' : 'contractor';
    dlg.style.setProperty('--go', '0');
    dlg.classList.remove('closing'); dlg.showModal(); x.focus();
  }

  /* Spotlight glow (after the "Spotlight card" component, 21st.dev): one soft light follows the
     pointer across the panel and lights the edges of every card it passes over, so neighbouring
     project rows glow together. Each card gets the pointer in its own coordinates, as the panel
     scrolls and animates. Blue for a client, gold for a contractor; the hue drifts a little with x.
     Colour only, no motion, so it stays on under reduced motion. Touch lights where you tap. */
  let gf = 0, gp = null;
  const glow = () => {
    gf = 0;
    if (!gp || !dlg.open) return;
    const r = dlg.getBoundingClientRect();
    dlg.style.setProperty('--gxp', Math.max(0, Math.min(1, (gp.x - r.left) / r.width)).toFixed(3));
    $$('.pt-glow', dlg).forEach(n => {
      const b = n.getBoundingClientRect();
      n.style.setProperty('--gx', (gp.x - b.left).toFixed(1) + 'px');
      n.style.setProperty('--gy', (gp.y - b.top).toFixed(1) + 'px');
    });
  };
  const aim = e => { gp = {x: e.clientX, y: e.clientY}; dlg.style.setProperty('--go', '1'); if (!gf) gf = requestAnimationFrame(glow); };
  dlg.addEventListener('pointermove', aim);
  dlg.addEventListener('pointerdown', aim);
  dlg.addEventListener('scroll', () => { if (gp && !gf) gf = requestAnimationFrame(glow); }, {passive: true});
  dlg.addEventListener('pointerleave', () => dlg.style.setProperty('--go', '0'));

  /* Drifting strip pauses while the pointer is on the board */
  const strip = $('.pt-strip', root);
  root.addEventListener('pointerenter', () => strip.classList.add('slow'));
  root.addEventListener('pointerleave', () => strip.classList.remove('slow'));
})();
