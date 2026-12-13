/* Enquiry desk. Reads and updates enquiries through /api/admin.
   Motion reused from the site: word reveal (words.js), gold border beam (search panel), critically damped
   springs (morph-card.js) for the view switch, stage track, detail morph and board drag, and the steel rail
   with swinging tags (enquiry panel). Every customer value is written with textContent, never as HTML. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON = {
    reply: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 6 6v4', copy: 'M9 9h10v10H9zM5 15V5h10', down: 'M12 4v11M7 10l5 5 5-5M5 20h14',
    mail: 'M4 6h16v12H4zM4 7l8 6 8-6', trash: 'M5 7h14M10 11v6M14 11v6M7 7l1 12h8l1-12M9 7V4h6v3', back: 'M15 18l-6-6 6-6', send: 'M5 12h14M13 6l6 6-6 6'
  };
  const STAGES = [['new', 'New'], ['quoting', 'Quoting'], ['quoted', 'Quoted'], ['won', 'Won'], ['lost', 'Lost']];
  const LABEL = Object.fromEntries(STAGES);
  const color = s => `var(--s-${s})`;

  /* ── springs ───────────────────────────────────────────── */
  // Critically damped spring towards a target. Returns a function that retargets.
  function spring(apply, {omega = 7, from = 0} = {}) {
    let x = from, v = 0, to = from, raf = 0, last = 0;
    const step = now => {
      const dt = Math.min(.04, (now - (last || now)) / 1000) || .016; last = now;
      const d = x - to, e = Math.exp(-omega * dt);
      const nx = to + (d + (v + omega * d) * dt) * e;
      v = (v - omega * (v + omega * d) * dt) * e; x = nx;
      if (Math.abs(x - to) < .0005 && Math.abs(v) < .0005) { x = to; v = 0; apply(x); raf = 0; last = 0; return; }
      apply(x); raf = requestAnimationFrame(step);
    };
    return (target, jump) => {
      to = target;
      if (jump || reduced()) { x = to; v = 0; cancelAnimationFrame(raf); raf = 0; apply(x); return; }
      if (!raf) raf = requestAnimationFrame(step);
    };
  }
  const seg = (m, a, b) => Math.max(0, Math.min(1, (m - a) / (b - a)));

  /* ── word reveal ───────────────────────────────────────── */
  function reveal(root) {
    if (!root || root.dataset.split) return; root.dataset.split = 1;
    let i = 0;
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(w); return; }
          const s = el('span', 'ad-w', w); s.style.setProperty('--d', (i++ * 90) + 'ms'); frag.append(s);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) { if (c.childNodes.length === 1 && c.firstChild.nodeType === 3 && c.textContent.length < 3) { c.classList.add('ad-w'); c.style.setProperty('--d', (i++ * 90) + 'ms'); } else walk(c); }
    });
    walk(root);
  }

  /* ── api ───────────────────────────────────────────────── */
  async function api(a, body, q = '') {
    const opt = body ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)} : {};
    const r = await fetch('/api/admin?a=' + a + q, {credentials: 'same-origin', ...opt});
    let j = {}; try { j = await r.json(); } catch {}
    if (r.status === 401 && a !== 'login') { showLogin(); throw new Error(j.message || 'Sign in to continue.'); }
    if (!r.ok) { const e = new Error(j.message || 'Something went wrong.'); e.status = r.status; e.data = j; throw e; }
    return j;
  }

  /* ── toast ─────────────────────────────────────────────── */
  let toastT;
  function toast(text, action) {
    const t = $('.ad-toast'); t.replaceChildren(el('span', null, text));
    if (action) { const b = el('button', null, action.label); b.onclick = () => { action.run(); t.classList.remove('on'); }; t.append(b); }
    t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), action ? 6000 : 2600);
  }

  /* ── boot / sign in ────────────────────────────────────── */
  // Preview: the desk with sample enquiries only, no password and no server calls.
  let guest = false;
  function preview() {
    guest = true; clearInterval(poll);
    try { localStorage.setItem('ad-demo', 'on'); } catch {}
    $('.ad-login').hidden = true; $('.ad-setup').hidden = true;
    $('.ad-demo-x').textContent = 'Sign in';
    startDesk();
  }
  $$('.ad-preview').forEach(b => b.onclick = preview);
  async function boot() {
    if (/[#?&]preview\b/.test(location.href)) return preview();
    try { await api('me'); startDesk(); }
    catch (e) {
      if (e.data && e.data.setup) { document.body.classList.remove('is-booting'); $('.ad-setup').hidden = false; return; }
      if (!$('.ad-app').hidden) return;
      showLogin(e.status && e.status !== 401 ? e.message : '');
    }
  }
  function showLogin(msg) {
    document.body.classList.remove('is-booting');
    $('.ad-app').hidden = true; $('.ad-login').hidden = false; clearInterval(poll);
    reveal($('#ad-login-title'));
    const f = $('.ad-lcard', $('.ad-login')), m = $('.ad-lmsg');
    m.textContent = msg || ''; m.classList.toggle('bad', !!msg);
    f.classList.remove('leaving');
    setTimeout(() => f.elements.password.focus(), 300);
    f.onsubmit = async e => {
      e.preventDefault(); m.classList.remove('bad'); m.textContent = 'Checking…';
      try {
        await api('login', {password: f.elements.password.value});
        f.elements.password.value = ''; m.textContent = '';
        if (reduced()) { $('.ad-login').hidden = true; startDesk(); return; }
        f.classList.add('leaving'); setTimeout(() => { $('.ad-login').hidden = true; startDesk(); }, 480);
      } catch (err) {
        m.textContent = err.message; m.classList.add('bad');
        f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
        f.elements.password.select();
      }
    };
  }
  $('.ad-out').onclick = async () => { if (guest) { location.href = location.pathname; return; } try { await api('logout', {}); } catch {} real = []; items = []; showLogin('Signed out.'); $('.ad-lmsg').classList.remove('bad'); };

  /* ── state ─────────────────────────────────────────────── */
  let items = [], real = [], sel = null, view = 'over', stage = 'all', query = '', poll = 0, known = null;
  const byId = id => items.find(e => e.id === id);

  /* ── sample enquiries (shown until real ones arrive, or when switched on) ── */
  let samples = null;
  const demoPref = () => { try { return localStorage.getItem('ad-demo'); } catch { return null; } };
  const demoOn = () => guest || demoPref() !== 'off';
  function mergeItems() {
    if (demoOn() && !samples) samples = window.adminSamples ? window.adminSamples() : [];
    items = [...real, ...(demoOn() ? samples : [])].sort((a, b) => b.at - a.at);
    const on = demoOn() && samples.length;
    $('.ad-demo').hidden = !on;
    $('.ad-samples').setAttribute('aria-pressed', String(!!on));
  }
  function setDemo(on) {
    try { localStorage.setItem('ad-demo', on ? 'on' : 'off'); } catch {}
    if (!on && sel && byId(sel)?.demo) { sel = null; blank(); }
    mergeItems(); render();
    toast(on ? 'Showing sample enquiries' : 'Sample enquiries hidden');
  }
  $('.ad-demo-x').onclick = () => guest ? (location.href = location.pathname) : setDemo(false);
  $('.ad-samples').onclick = () => guest ? toast('This is a preview with sample enquiries. Sign in to see real ones.') : setDemo(!demoOn());
  // Changes to a sample stay in this browser tab; real enquiries are saved through the API.
  function upd(e, body) {
    if (!e.demo) return api('update', {id: e.id, ...body});
    if (body.status) e.status = body.status;
    if ('read' in body) e.unread = !body.read;
    if ('value' in body) e.value = body.value;
    if (body.note) e.notes.push({at: Date.now(), text: body.note});
    return Promise.resolve({item: e});
  }

  async function startDesk() {
    document.body.classList.remove('is-booting');
    $('.ad-app').hidden = false;
    buildDock(); buildChips(); buildCreate(); clock();
    showView(view, true);
    await refresh(true);
    clearInterval(poll); if (!guest) poll = setInterval(() => { if (!document.hidden) refresh(); }, 30000);
  }
  document.addEventListener('visibilitychange', () => { if (!guest && !document.hidden && !$('.ad-app').hidden) refresh(); });

  async function refresh(first) {
    let list;
    if (guest) { mergeItems(); render(); return; }
    try { list = (await api('list')).items; } catch (e) { if (first) toast(e.message); list = real; if (!first) return; }
    const fresh = known ? list.filter(e => !known.has(e.id)).map(e => e.id) : [];
    known = new Set(list.map(e => e.id));
    real = list; mergeItems();
    if (fresh.length && !first) toast(fresh.length === 1 ? 'New enquiry from ' + (list.find(e => e.id === fresh[0]).name || 'the website') : fresh.length + ' new enquiries');
    render(fresh);
  }

  /* ── views ─────────────────────────────────────────────── */
  const TITLES = {over: 'Overview', inbox: 'Enquiries', board: 'Pipeline'};
  function showView(v, first) {
    view = v; if (v === 'over') ovSig = '';
    $$('.ad-di[data-view]').forEach(b => b.toggleAttribute('data-on', b.dataset.view === v));
    $$('.ad-di[data-view]').forEach(b => b.dataset.view === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    $('.ad-over').hidden = v !== 'over'; $('.ad-inbox').hidden = v !== 'inbox'; $('.ad-board').hidden = v !== 'board';
    $('.ad-stats').hidden = v === 'over';
    const h = $('.ad-title'); delete h.dataset.split; h.replaceChildren(TITLES[v], Object.assign(el('span', 'ad-stop', '.'))); rise(h);
    if (!first) render();
  }
  function setView(v) {
    if (v === view) return;
    if (document.startViewTransition && !reduced()) document.startViewTransition(() => showView(v)); else showView(v);
    scrollTo({top: 0, behavior: reduced() ? 'auto' : 'smooth'});
  }
  // Title letters ride up out of a mask, one after another.
  function rise(h) {
    const text = [...h.childNodes];
    h.replaceChildren();
    let n = 0;
    text.forEach(node => {
      const wrap = el('span', 'ad-rise' + (node.nodeType === 1 ? ' ' + node.className : ''));
      [...node.textContent].forEach(c => { const s = el('span', null, c); s.style.setProperty('--d', (n++ * 22) + 'ms'); wrap.append(s); });
      h.append(wrap);
    });
    h.setAttribute('aria-label', h.textContent);
  }

  /* ── dock: icons swell under the pointer on springs, like a desktop dock ── */
  function buildDock() {
    const bar = $('.ad-dock-bar'), btns = $$('.ad-di', bar);
    if (bar.dataset.ready) return; bar.dataset.ready = 1;
    const BASE = 44, MAX = 68, DIST = 150;
    const st = btns.map(b => {
      const tip = el('span', 'ad-tip', b.getAttribute('aria-label')); tip.setAttribute('aria-hidden', 'true'); b.append(tip);
      return {b, go: spring(w => { b.style.width = b.style.height = w + 'px'; b.style.setProperty('--k', ((w - BASE) / (MAX - BASE)).toFixed(3)); }, {omega: 14, from: BASE}), c: 0};
    });
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    const measure = () => { let x = bar.getBoundingClientRect().left + 10; st.forEach(s => { const sep = s.b.previousElementSibling?.classList.contains('ad-dock-sep'); if (sep) x += 17; s.c = x + BASE / 2; x += BASE + 6; }); };
    bar.addEventListener('pointerenter', measure);
    bar.addEventListener('pointermove', e => {
      if (!fine.matches || reduced()) return;
      st.forEach(s => { const d = Math.abs(e.clientX - s.c); s.go(d >= DIST ? BASE : BASE + (MAX - BASE) * (Math.cos(d / DIST * Math.PI) + 1) / 2); });
    });
    bar.addEventListener('pointerleave', () => st.forEach(s => s.go(BASE)));
    $$('.ad-di[data-view]', bar).forEach(b => b.onclick = () => setView(b.dataset.view));
    $('.ad-find').onclick = () => { if (view === 'over') setView('inbox'); setTimeout(() => { const i = $('.ad-search input'); i.focus(); i.select(); }, 60); };
  }
  function clock() {
    const t = $('.ad-clock');
    const tick = () => { t.textContent = new Date().toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai'}) + ' GST'; };
    tick(); clearInterval(clock.t); clock.t = setInterval(tick, 15000);
  }

  /* ── filters ───────────────────────────────────────────── */
  function buildChips() {
    const nav = $('.ad-chips');
    nav.replaceChildren(...[['all', 'All'], ...STAGES].map(([k, l]) => {
      const b = el('button', 'ad-chip'); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', String(k === stage));
      if (k !== 'all') { const d = el('i', 'ad-dot'); d.style.setProperty('--c', color(k)); b.append(d); }
      b.append(el('span', null, l), el('b'));
      b.onclick = () => { stage = k; $$('.ad-chip').forEach(c => c.setAttribute('aria-pressed', String(c === b))); render(); };
      return b;
    }));
    const input = $('.ad-search input');
    let t; input.oninput = () => { clearTimeout(t); t = setTimeout(() => { query = input.value.trim().toLowerCase(); if (query && view === 'over') setView('inbox'); else render(); }, 120); };
  }
  const hay = e => [e.id, e.name, e.company, e.email, e.phone, e.location, e.message, ...e.lines.map(l => l.name + ' ' + l.type + ' ' + l.note)].join(' ').toLowerCase();
  const visible = () => items.filter(e => (view === 'board' || stage === 'all' || e.status === stage) && (!query || query.split(/\s+/).every(w => hay(e).includes(w))));

  /* ── summary strip ─────────────────────────────────────── */
  const shown = {};
  function stats() {
    const week = Date.now() - 7 * 864e5;
    const won = items.filter(e => e.status === 'won').length, lost = items.filter(e => e.status === 'lost').length;
    const rows = [
      ['open', 'Open', items.filter(e => !['won', 'lost'].includes(e.status)).length],
      ['week', 'This week', items.filter(e => e.at > week).length],
      ['wait', 'Awaiting reply', items.filter(e => e.status === 'new').length],
      ['rate', 'Win rate', won + lost ? Math.round(won / (won + lost) * 100) : 0, '%']
    ];
    const dl = $('.ad-stats');
    if (!dl.children.length) dl.replaceChildren(...rows.map(([k, l]) => { const d = el('div'); d.dataset.k = k; d.append(el('dt', null, l), el('dd')); return d; }));
    rows.forEach(([k, , v, unit]) => {
      const dd = $(`[data-k=${k}] dd`, dl);
      if (!shown[k]) shown[k] = {v: 0, go: spring(x => { dd.textContent = Math.round(x); if (unit) dd.append(el('small', null, unit)); }, {omega: 5})};
      shown[k].go(v);
    });
    const n = items.filter(e => e.unread).length;
    document.title = (n ? '(' + n + ') ' : '') + 'Enquiry desk · Industrial Supplies';
  }

  /* ── render ────────────────────────────────────────────── */
  function render(fresh = []) {
    stats();
    $$('.ad-chip').forEach(c => { $('b', c).textContent = c.dataset.k === 'all' ? items.length : items.filter(e => e.status === c.dataset.k).length; });
    $('.ad-chips').hidden = view !== 'inbox';
    const badge = $('.ad-badge'), n = items.filter(e => e.unread).length; badge.hidden = !n; badge.textContent = n;
    if (view === 'inbox') renderList(fresh); else if (view === 'board') renderBoard(); else renderOverview();
  }
  function when(t) {
    const d = (Date.now() - t) / 1000;
    if (d < 60) return 'Just now';
    if (d < 3600) return Math.floor(d / 60) + ' min';
    if (d < 86400) return Math.floor(d / 3600) + ' h';
    if (d < 172800) return 'Yesterday';
    return new Date(t).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'});
  }
  const full = t => new Date(t).toLocaleString('en-GB', {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'});
  const headline = e => e.lines.length ? e.lines.map(l => l.name + (l.note ? ' ' + l.note : '')).join(' · ') : (e.message || '').replace(/\s+/g, ' ');
  function pill(s) { const p = el('span', 'ad-pill', LABEL[s]); p.style.setProperty('--c', color(s)); return p; }

  function renderList(fresh) {
    const list = $('.ad-list'), v = visible();
    if (!v.length) {
      const m = el('div', 'ad-empty');
      m.append(el('b', null, items.length ? 'Nothing matches.' : 'No enquiries yet.'), document.createTextNode(items.length ? 'Try another stage or search.' : 'Enquiries sent from the website will arrive here.'));
      list.replaceChildren(m);
    } else list.replaceChildren(...v.map((e, i) => {
      const b = el('button', 'ad-row' + (e.unread ? ' unread' : '') + (fresh.includes(e.id) ? ' fresh' : ''));
      b.type = 'button'; b.setAttribute('role', 'option'); b.dataset.id = e.id; b.setAttribute('aria-selected', String(e.id === sel));
      b.style.setProperty('--d', Math.min(i, 12) * 35 + 'ms');
      const meta = el('span', 'ad-meta'); meta.append(pill(e.status), el('span', null, e.id), e.source === 'manual' ? el('span', null, e.via || 'Manual') : '', e.demo ? el('span', 'ad-sample', 'Sample') : '');
      const tm = el('time', null, when(e.at)); tm.dateTime = new Date(e.at).toISOString();
      b.append(el('strong', null, e.name || e.company || e.email), tm, el('span', 'ad-sum', (e.company && e.name ? e.company + ' — ' : '') + headline(e)), meta);
      b.onclick = () => open(e.id, b);
      return b;
    }));
    if (sel && !byId(sel)) sel = null;
    // Wide screens: show the newest enquiry rather than an empty panel.
    if (!sel && !$('.ad-inbox').hidden && matchMedia('(min-width: 981px)').matches) { const f = $('.ad-row'); if (f) { sel = f.dataset.id; f.setAttribute('aria-selected', 'true'); } }
    if (sel) paintDetail(byId(sel), false); else if (!$('.ad-detail').children.length || !$('.ad-detail .ad-blank')) blank();
  }
  function blank() {
    const d = $('.ad-detail'), m = el('div', 'ad-blank'), inner = el('div');
    inner.append(el('b', null, 'Select an enquiry.'));
    const p = el('span'); p.append('Use '); const k1 = el('kbd', null, '↑'), k2 = el('kbd', null, '↓'); p.append(k1, ' ', k2, ' to move, ', el('kbd', null, '⌘K'), ' to search.');
    inner.append(p); m.append(inner); d.replaceChildren(m); d.classList.add('closed');
  }

  /* ── detail (morphs out of the selected row) ───────────── */
  let morph;
  function open(id, row) {
    const e = byId(id); if (!e) return;
    sel = id;
    $$('.ad-row').forEach(r => r.setAttribute('aria-selected', String(r.dataset.id === id)));
    paintDetail(e, true, row);
    if (e.unread) { e.unread = false; row && row.classList.remove('unread'); render(); upd(e, {read: true}).catch(() => {}); }
  }
  function paintDetail(e, animate, row) {
    const d = $('.ad-detail'); d.classList.remove('closed');
    const keepScroll = !animate ? d.scrollTop : 0;
    const w = el('div', 'ad-dwrap');

    const back = el('button', 'ad-btn ad-back'); back.type = 'button'; back.innerHTML = svg(ICON.back); back.append('Inbox');
    back.onclick = () => { sel = null; d.classList.add('closed'); $$('.ad-row').forEach(r => r.setAttribute('aria-selected', 'false')); };

    const head = el('div', 'ad-dhead'), who = el('div');
    const ref = el('p', 'ad-ref', e.id); ref.append(el('span', null, full(e.at) + (e.source === 'manual' ? ' · ' + (e.via || 'Added manually') : ' · Website')));
    who.append(back, ref, el('h2', null, e.name || e.company || 'Unnamed'));
    if (e.company && e.name) who.append(el('p', 'ad-co', e.company));
    const acts = el('div', 'ad-acts');
    const btn = (label, icon, fn, cls = '') => { const b = el(fn.href ? 'a' : 'button', 'ad-btn ' + cls); if (fn.href) b.href = fn.href; else { b.type = 'button'; b.onclick = fn; } b.innerHTML = svg(icon); b.append(label); return b; };
    if (e.email) acts.append(btn('Reply', ICON.reply, {href: 'mailto:' + encodeURIComponent(e.email).replace(/%40/g, '@') + '?subject=' + encodeURIComponent('Re: your enquiry ' + e.id + ' · Industrial Supplies') + '&body=' + encodeURIComponent('Dear ' + (e.name || 'Sir/Madam') + ',\n\nThank you for your enquiry ' + e.id + '.\n\n')}, 'gold'));
    acts.append(btn('Mark unread', ICON.mail, () => { e.unread = true; upd(e, {read: false}).catch(() => {}); sel = null; render(); blank(); }));
    acts.append(btn('Delete', ICON.trash, () => remove(e), 'danger'));
    head.append(who, acts);
    w.append(head);

    // stage track
    const track = el('div', 'ad-track'); track.setAttribute('role', 'group'); track.setAttribute('aria-label', 'Stage');
    const tp = el('i', 'ad-tpill'); track.append(tp);
    STAGES.forEach(([k, l]) => {
      const b = el('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(e.status === k));
      const dot = el('i', 'ad-dot'); dot.style.setProperty('--c', color(k)); b.append(dot, el('span', null, l));
      b.onclick = () => setStage(e, k);
      track.append(b);
    });
    w.append(track);
    const hist = el('p', 'ad-hist'); e.history.forEach(h => hist.append(el('span', null, LABEL[h.status] + ' ' + when(h.at)))); w.append(hist);

    if (e.lines.length) {
      w.append(el('h3', 'ad-h3', e.lines.length + (e.lines.length === 1 ? ' product' : ' products')));
      w.append(buildRail(e.lines, animate));
      const box = el('div', 'ad-lines');
      e.lines.forEach((l, i) => {
        const r = el('div', 'ad-line'), mid = el('div');
        mid.append(el('strong', null, l.name + (l.type ? ' · ' + l.type : '')));
        if (l.note) mid.append(el('small', null, l.note));
        r.append(el('b', null, String(i + 1).padStart(2, '0')), mid, el('span', null, l.qty ? l.qty + ' ' + l.unit : ''));
        box.append(r);
      });
      w.append(box);
    }
    if (e.message) { w.append(el('h3', 'ad-h3', e.lines.length ? 'Message and notes from the customer' : 'Message')); w.append(el('pre', 'ad-msg', e.message)); }

    w.append(el('h3', 'ad-h3', 'Contact, delivery and files'));
    const pair = el('div', 'ad-pair'), facts = el('dl', 'ad-facts');
    const fact = (k, v, href) => { if (!v) return; const f = el('div'), dd = el('dd'); if (href) { const a = el('a', null, v); a.href = href; dd.append(a); } else dd.textContent = v; f.append(el('dt', null, k), dd); facts.append(f); };
    fact('Email', e.email, e.email ? 'mailto:' + e.email : ''); fact('Phone', e.phone, e.phone ? 'tel:' + e.phone.replace(/[^\d+]/g, '') : '');
    fact('Company', e.company); fact('Topic', e.topic); fact('Required delivery', e.date ? new Date(e.date + 'T00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}) : '');
    fact('Delivery location', e.location);
    pair.append(facts, folder(e)); w.append(pair);

    w.append(el('h3', 'ad-h3', 'Quote value'));
    const val = el('label', 'ad-value'); const vin = el('input'); vin.inputMode = 'decimal'; vin.placeholder = '0'; vin.value = e.value ? e.value.toLocaleString('en-US') : '';
    vin.setAttribute('aria-label', 'Quote value in dirhams');
    vin.onchange = () => { const v = +vin.value.replace(/[^\d.]/g, '') || 0; e.value = v; vin.value = v ? v.toLocaleString('en-US') : ''; upd(e, {value: v}).then(() => { toast('Quote value saved'); if (view === 'board') renderBoard(); }).catch(x => toast(x.message)); };
    val.append(el('span', null, 'AED'), vin); w.append(val);

    w.append(el('h3', 'ad-h3', 'Team notes'));
    const notes = el('div', 'ad-notes');
    e.notes.forEach(n => { const c = el('div', 'ad-note'); c.append(el('p', null, n.text), el('time', null, full(n.at))); notes.append(c); });
    const comp = el('form', 'ad-compose'); const beam = el('i', 'ad-beam'); beam.setAttribute('aria-hidden', 'true');
    const ta = el('textarea'); ta.rows = 1; ta.placeholder = 'Add a note for the team (only visible here)'; ta.setAttribute('aria-label', 'Add a note');
    ta.oninput = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
    ta.onkeydown = k => { if (k.key === 'Enter' && (k.metaKey || k.ctrlKey)) comp.requestSubmit(); };
    const go = el('button', 'ad-go'); go.setAttribute('aria-label', 'Save note'); go.innerHTML = svg(ICON.send);
    comp.append(beam, ta, go);
    comp.onsubmit = async k => {
      k.preventDefault(); const text = ta.value.trim(); if (!text) return;
      go.disabled = true;
      try { const r = await upd(e, {note: text}); Object.assign(e, r.item); ta.value = ''; paintDetail(e, false); }
      catch (x) { toast(x.message); } finally { go.disabled = false; }
    };
    notes.append(comp); w.append(notes);

    d.replaceChildren(w);
    d.scrollTop = keepScroll;
    requestAnimationFrame(() => placeTrack(track, e.status, true));
    if (animate) morphIn(d, row);
  }

  // Detail morph: the panel opens out of the clicked row's rectangle on a spring, the content follows.
  function morphIn(d, row) {
    if (reduced() || !row || innerWidth <= 980) { d.style.clipPath = ''; return; }
    const pr = d.getBoundingClientRect(), rr = row.getBoundingClientRect();
    const t0 = Math.max(0, rr.top - pr.top), l0 = Math.max(0, rr.left - pr.left), r0 = Math.max(0, pr.right - rr.right), b0 = Math.max(0, pr.bottom - rr.bottom);
    const wrap = $('.ad-dwrap', d);
    if (morph) morph(1, true);
    morph = spring(m => {
      const k = 1 - m;
      d.style.clipPath = `inset(${t0 * k}px ${r0 * k}px ${b0 * k}px ${l0 * k}px round ${18 + 10 * m}px)`;
      const c = seg(m, .35, 1);
      wrap.style.opacity = c; wrap.style.transform = `translateY(${(1 - c) * 14}px)`;
      if (m === 1) { d.style.clipPath = ''; wrap.style.transform = ''; }
    }, {omega: 8.5});
    morph(0, true); morph(1);
  }

  // Stage track pill glides to the chosen stage
  const trackSprings = new WeakMap();
  function placeTrack(track, status, jump) {
    const pillEl = $('.ad-tpill', track), btn = $$('button', track)[STAGES.findIndex(s => s[0] === status)];
    if (!btn) return;
    let s = trackSprings.get(track);
    if (!s) { const g = {x0: 0, w0: 0, x1: 0, w1: 0}; s = {g, go: spring(m => { pillEl.style.transform = `translateX(${g.x0 + (g.x1 - g.x0) * m}px)`; pillEl.style.width = (g.w0 + (g.w1 - g.w0) * m) + 'px'; }, {omega: 10})}; trackSprings.set(track, s); }
    const g = s.g, cur = pillEl.getBoundingClientRect(), base = track.getBoundingClientRect();
    g.x0 = cur.width ? cur.left - base.left : btn.offsetLeft; g.w0 = cur.width || btn.offsetWidth; g.x1 = btn.offsetLeft; g.w1 = btn.offsetWidth;
    s.go(0, true); s.go(1, jump);
  }
  async function setStage(e, k) {
    if (e.status === k) return;
    const prev = e.status; e.status = k; e.history.push({at: Date.now(), status: k});
    const track = $('.ad-track');
    if (track) { $$('button', track).forEach((b, i) => b.setAttribute('aria-pressed', String(STAGES[i][0] === k))); placeTrack(track, k); }
    const row = $(`.ad-row[data-id="${e.id}"] .ad-pill`); if (row) row.replaceWith(pill(k));
    stats(); $$('.ad-chip').forEach(c => { $('b', c).textContent = c.dataset.k === 'all' ? items.length : items.filter(x => x.status === c.dataset.k).length; });
    try { const r = await upd(e, {status: k}); Object.assign(e, r.item); const h = $('.ad-hist'); if (h) { h.replaceChildren(...e.history.map(x => el('span', null, LABEL[x.status] + ' ' + when(x.at)))); } }
    catch (x) { e.status = prev; e.history.pop(); toast(x.message); render(); }
    if (k === 'won') toast('Marked as won. Well done.');
  }

  /* ── steel rail with swinging tags ─────────────────────── */
  function buildRail(lines, animate) {
    const box = el('div', 'ad-rail' + (lines.length < 4 ? ' few' : '')); box.setAttribute('aria-hidden', 'true');
    const bar = el('div', 'ad-bar'), wrap = el('div', 'ad-tags'); box.append(bar, wrap);
    const shownLines = lines.slice(0, 14);
    const tags = shownLines.map((l, i) => {
      const t = el('div', 'ad-tag'), sw = el('div', 'ad-swing'), card = el('div', 'ad-card');
      sw.innerHTML = '<svg class="ad-hook" viewBox="0 0 40 46"><path d="M20 44V25c0-5 9-6 9-13a9 9 0 0 0-18 0"/></svg>';
      const face = el('div', 'ad-face');
      if (l.key) { const im = new Image(); im.src = 'studio/' + l.key + '-1.webp'; im.alt = ''; im.decoding = 'async'; im.onerror = () => im.replaceWith(el('span', null, 'IS')); face.append(im); } else face.append(el('span', null, String(i + 1).padStart(2, '0')));
      card.append(el('i', 'ad-hole'), face, el('strong', null, l.name), el('small', null, l.qty ? l.qty + ' ' + l.unit : (l.note || '').slice(0, 24)));
      const cord = [6, 44, 86, 22, 64, 12, 54][i % 7]; t.style.setProperty('--cord', cord + 'px');
      sw.append(el('i', 'ad-cord'), card); t.append(sw); wrap.append(t);
      return {el: t, sw, a: 0, v: 0, k: 30 * 70 / (70 + cord), x: 0};
    });
    box.append(el('p', 'ad-railhint', 'Brush the rail'));
    let raf = 0, last = 0, px = null, pt = 0;
    const layout = () => {
      const W = box.clientWidth, n = tags.length; if (!n || !W) return;
      const cw = tags[0].el.offsetWidth || 118, pad = innerWidth < 600 ? 12 : 30, step = n > 1 ? Math.min(cw + 16, (W - pad * 2 - cw) / (n - 1)) : 0, x0 = (W - (step * (n - 1) + cw)) / 2;
      tags.forEach((t, i) => { t.el.style.left = (x0 + i * step) + 'px'; t.el.style.zIndex = 10 + parseInt(t.el.style.getPropertyValue('--cord')); t.x = x0 + i * step + cw / 2; });
    };
    const tick = now => {
      const dt = Math.min(.032, (now - (last || now)) / 1000) || .016; last = now; let busy = false;
      for (const t of tags) {
        for (let k = 0; k < 2; k++) { const h = dt / 2, acc = -t.k * t.a - 2.2 * t.v; t.v += acc * h; t.a = Math.max(-16, Math.min(16, t.a + t.v * h)); }
        if (Math.abs(t.a) > .02 || Math.abs(t.v) > .05) busy = true; else { t.a = 0; t.v = 0; }
        t.sw.style.transform = `rotate(${t.a.toFixed(3)}deg) rotateY(${Math.max(-22, Math.min(22, t.v * .35)).toFixed(2)}deg)`;
      }
      raf = busy && box.isConnected ? requestAnimationFrame(tick) : 0; if (!raf) last = 0;
    };
    const push = (t, amt) => { t.v += amt; if (!raf && !reduced()) raf = requestAnimationFrame(tick); };
    box.addEventListener('pointermove', ev => {
      const r = box.getBoundingClientRect(), x = ev.clientX - r.left, now = performance.now();
      if (px != null && now - pt < 120) { const vx = (x - px) / Math.max(8, now - pt) * 16; for (const t of tags) { const dd = Math.abs(t.x - x); if (dd < 90) push(t, -vx * 1.6 * (1 - dd / 90)); } }
      px = x; pt = now;
    });
    box.addEventListener('pointerleave', () => { px = null; });
    requestAnimationFrame(() => {
      layout();
      if (animate && !reduced()) tags.forEach((t, i) => { t.el.style.setProperty('--d', (160 + i * 60) + 'ms'); t.el.classList.add('drop'); setTimeout(() => push(t, (i % 2 ? -1 : 1) * (50 + Math.random() * 25)), 520 + i * 60); });
    });
    new ResizeObserver(layout).observe(box);
    return box;
  }

  /* ── glass folder: the enquiry's files ─────────────────── */
  function folder(e) {
    const wrap = el('div', 'ad-folder');
    if (!window.GlassFolder) return wrap;
    const files = e.files.map((f, n) => ({
      name: f.name, art: true,
      meta: (f.name.split('.').pop() || '').toUpperCase().slice(0, 4) + ' · ' + (f.size > 1e6 ? (f.size / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB'),
      onSelect: () => {
        if (e.demo) return toast('Sample file. Real attachments download from here.');
        if (e.files[n] && e.files[n].dropped) return toast('This file was not stored. Ask the customer to email it.');
        if (e.filesUntil && Date.now() > e.filesUntil) return toast('Attachments are kept for 180 days. Ask the customer for a new copy.');
        location.href = '/api/admin?a=file&id=' + encodeURIComponent(e.id) + '&n=' + n;
      }
    }));
    files.push({name: 'Materials list', meta: (e.lines.length || 'No') + (e.lines.length === 1 ? ' line' : ' lines'), onSelect: () => download(e)});
    let seed = 0; for (const c of e.id) seed = (seed * 31 + c.charCodeAt(0)) % 97;
    const copy = () => navigator.clipboard.writeText(asText(e)).then(() => toast('Copied to clipboard'));
    wrap.append(GlassFolder({label: e.id, meta: files.length + (files.length === 1 ? ' file' : ' files'), files, seed, width: innerWidth < 600 ? 280 : 300,
      menu: [{label: 'Download materials list', onSelect: () => download(e)}, {label: 'Copy as text', onSelect: copy}]}));
    wrap.append(el('p', 'ad-fhint', 'Open the folder for the materials list' + (e.files.length ? ' and attachments' : '')));
    return wrap;
  }

  /* ── overview ──────────────────────────────────────────── */
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], PARTS = ['Night', 'Morning', 'Afternoon', 'Evening'], PARTH = ['00–08', '08–12', '12–16', '16–24'];
  const aed = n => 'AED ' + Math.round(n).toLocaleString('en-US');
  const aedK = n => n >= 1e6 ? 'AED ' + (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? 'AED ' + Math.round(n / 1e3) + 'k' : aed(n);
  const gst = t => new Date(t + 4 * 36e5);
  function countUp(node, v, fmt, delay = 0) {
    const go = spring(x => { node.textContent = fmt(x); }, {omega: 4.2});
    node.textContent = fmt(0); setTimeout(() => go(v), delay);
  }
  let ovSig = '';
  function renderOverview(force) {
    const box = $('.ad-over');
    const sig = items.map(e => e.id + e.status + (e.value || 0) + (e.unread ? 1 : 0)).join();
    if (!force && sig === ovSig && box.children.length) return;
    ovSig = sig;
    const now = Date.now(), wk = 7 * 864e5;
    const open = items.filter(e => !['won', 'lost'].includes(e.status));
    const week = items.filter(e => e.at > now - wk).length, prevWeek = items.filter(e => e.at <= now - wk && e.at > now - 2 * wk).length;
    const pipe = items.filter(e => e.status === 'quoting' || e.status === 'quoted'), pipeV = pipe.reduce((s, e) => s + (e.value || 0), 0);
    const yr = items.filter(e => e.status === 'won' && e.at > now - 365 * 864e5), wonV = yr.reduce((s, e) => s + (e.value || 0), 0);
    const g = el('div', 'ad-ov');

    // tiles
    const tile = (i, label, value, fmt, sub, vis) => {
      const t = el('article', 'ad-kpi'); t.style.setProperty('--d', (80 + i * 70) + 'ms');
      const n = el('p', 'ad-kpi-n'); countUp(n, value, fmt, 250 + i * 70);
      const top = el('div', 'ad-kpi-top'); top.append(el('h2', null, label), vis);
      t.append(top, n, sub); return t;
    };
    const subTxt = (txt, delta) => { const p = el('p', 'ad-kpi-sub'); if (delta != null) { const d = el('span', 'ad-delta' + (delta < 0 ? ' down' : ''), (delta >= 0 ? '+' : '−') + Math.abs(delta)); p.append(d, ' '); } p.append(txt); return p; };
    // stage bars for open work
    const sb = el('span', 'ad-mini'); ['new', 'quoting', 'quoted'].forEach((k, i) => { const c = open.filter(e => e.status === k).length, b = el('i'); b.style.setProperty('--h', (open.length ? c / open.length : 0) * 100 + '%'); b.style.setProperty('--c', color(k)); b.style.setProperty('--d', (500 + i * 90) + 'ms'); b.title = LABEL[k] + ': ' + c; sb.append(b); });
    // 14-day sparkline
    const days = Array.from({length: 14}, (_, i) => items.filter(e => e.at > now - (14 - i) * 864e5 && e.at <= now - (13 - i) * 864e5).length);
    const mx = Math.max(1, ...days), pts = days.map((v, i) => [3 + i * (78 / 13), 34 - v / mx * 28]);
    const line = pts.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ');
    const sp = el('span', 'ad-spark'); sp.innerHTML = `<svg viewBox="0 0 84 40"><path class="ad-spark-a" d="${line} L81 40 L3 40Z"/><path class="ad-spark-l" pathLength="1" d="${line}"/><circle cx="${pts[13][0]}" cy="${pts[13][1]}" r="3"/></svg>`;
    // ring: share of open work that is quoted
    const share = open.length ? pipe.length / open.length : 0;
    const ring = el('span', 'ad-ring'); ring.innerHTML = `<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="17"/><circle class="on" cx="22" cy="22" r="17" pathLength="100" style="--v:${(share * 100).toFixed(1)}"/></svg>`;
    // equaliser: won value by month, last 10 months
    const eq = el('span', 'ad-eq'), mv = Array.from({length: 10}, (_, i) => { const d = gst(now); d.setUTCMonth(d.getUTCMonth() - 9 + i); return items.filter(e => e.status === 'won' && gst(e.at).getUTCMonth() === d.getUTCMonth() && gst(e.at).getUTCFullYear() === d.getUTCFullYear()).reduce((s, e) => s + (e.value || 0), 0); });
    const mm = Math.max(1, ...mv); mv.forEach((v, i) => { const b = el('i'); b.style.setProperty('--h', Math.max(6, v / mm * 100) + '%'); b.style.setProperty('--d', (500 + i * 45) + 'ms'); if (i === 9) b.className = 'now'; eq.append(b); });
    const tiles = el('section', 'ad-kpis'); tiles.setAttribute('aria-label', 'Key figures');
    tiles.append(
      tile(0, 'Open enquiries', open.length, x => Math.round(x), subTxt(items.filter(e => e.status === 'new').length + ' awaiting a reply'), sb),
      tile(1, 'This week', week, x => Math.round(x), subTxt('vs the week before', week - prevWeek), sp),
      tile(2, 'In quotation', pipeV, aedK, subTxt(pipe.length + (pipe.length === 1 ? ' enquiry' : ' enquiries') + ' quoting or quoted'), ring),
      tile(3, 'Won, last 12 months', wonV, aedK, subTxt(yr.length + ' orders'), eq));
    g.append(tiles);

    // win-rate gauge
    const won = items.filter(e => e.status === 'won').length, lost = items.filter(e => e.status === 'lost').length, rate = won + lost ? won / (won + lost) * 100 : 0;
    const gc = el('section', 'ad-card2 ad-gauge'); gc.setAttribute('aria-label', 'Win rate');
    gc.append(el('h2', null, 'Win rate'));
    const ticks = Array.from({length: 31}, (_, i) => { const a = Math.PI - i / 30 * Math.PI, r1 = 104, r2 = i % 5 ? 109 : 114; return `<line data-i="${i}" x1="${(120 + r1 * Math.cos(a)).toFixed(1)}" y1="${(125 - r1 * Math.sin(a)).toFixed(1)}" x2="${(120 + r2 * Math.cos(a)).toFixed(1)}" y2="${(125 - r2 * Math.sin(a)).toFixed(1)}"/>`; }).join('');
    const gw = el('div', 'ad-gwrap');
    gw.innerHTML = `<svg viewBox="0 0 240 136" role="img" aria-label="Win rate ${Math.round(rate)} percent"><defs><linearGradient id="ad-gg" x1="0" x2="1"><stop offset="0" stop-color="#5d5d65"/><stop offset=".6" stop-color="#e9e9ec"/><stop offset="1" stop-color="#c9a66b"/></linearGradient></defs><g class="ad-ticks">${ticks}</g><path class="ad-arc0" d="M30 125 A90 90 0 0 1 210 125"/><path class="ad-arc" d="M30 125 A90 90 0 0 1 210 125" pathLength="1"/><circle class="ad-knob" r="9"/><circle class="ad-knob2" r="3.5"/></svg>`;
    const gn = el('p', 'ad-gnum'); const gb = el('b'); gn.append(gb, el('small', null, '%')); gw.append(gn); gc.append(gw);
    gc.append(el('p', 'ad-gnote', won + lost ? won + ' won and ' + lost + ' lost of the enquiries decided so far.' : 'Mark enquiries won or lost to see the rate.'));
    const arc = $('.ad-arc', gw), k1 = $('.ad-knob', gw), k2 = $('.ad-knob2', gw), tl = $$('.ad-ticks line', gw);
    const gauge = spring(v => {
      const a = Math.PI - v / 100 * Math.PI, x = 120 + 90 * Math.cos(a), y = 125 - 90 * Math.sin(a);
      arc.style.strokeDasharray = (v / 100) + ' 2'; arc.style.opacity = v > .3 ? 1 : 0; [k1, k2].forEach(c => { c.setAttribute('cx', x.toFixed(2)); c.setAttribute('cy', y.toFixed(2)); });
      const lit = v > .5 ? Math.round(v / 100 * 30) : -1; tl.forEach((t, i) => t.classList.toggle('on', i <= lit)); gb.textContent = Math.round(v);
    }, {omega: 3.2});
    gauge(0, true); setTimeout(() => gauge(rate), 450);
    g.append(gc);

    // monthly bars with a travelling lens
    const months = Array.from({length: 12}, (_, i) => { const d = gst(now); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - 11 + i); const these = items.filter(e => gst(e.at).getUTCMonth() === d.getUTCMonth() && gst(e.at).getUTCFullYear() === d.getUTCFullYear()); return {m: MON[d.getUTCMonth()], y: d.getUTCFullYear(), n: these.length, v: these.reduce((s, e) => s + (e.value || 0), 0), w: these.filter(e => e.status === 'won').length}; });
    const top = Math.max(4, ...months.map(m => m.n)), step = Math.ceil(top / 4), axis = step * 4;
    const bc = el('section', 'ad-card2 ad-bars'); bc.setAttribute('aria-label', 'Enquiries by month');
    const bh = el('header'); bh.append(el('h2', null, 'Enquiries by month'), el('span', null, months.reduce((s, m) => s + m.n, 0) + ' in the last 12 months')); bc.append(bh);
    const plot = el('div', 'ad-plot');
    const grid = el('div', 'ad-grid'); for (let i = 0; i < 5; i++) { const r = el('div'); r.append(el('span', null, String(axis - i * step))); r.style.setProperty('--d', (300 + i * 60) + 'ms'); grid.append(r); }
    const cols = el('div', 'ad-cols'); cols.setAttribute('role', 'group'); cols.setAttribute('aria-label', 'Enquiries by month. Use the arrow keys to read each month.');
    const lens = el('div', 'ad-lens'); lens.append(el('i'));
    const tip = el('div', 'ad-btip');
    const live = el('p', 'ad-sr'); live.setAttribute('aria-live', 'polite');
    months.forEach((m, i) => {
      const b = el('button', 'ad-col2'); b.type = 'button'; b.tabIndex = i === 11 ? 0 : -1; b.setAttribute('aria-label', m.m + ' ' + m.y + ': ' + m.n + ' enquiries');
      const bar = el('span', 'ad-bar2'); bar.style.setProperty('--h', (m.n / axis * 100) + '%'); bar.style.setProperty('--d', (400 + i * 45) + 'ms');
      b.append(bar, el('small', null, m.m)); b.onmouseenter = b.onfocus = () => showM(i); b.onclick = () => { pinned = i; showM(i); };
      b.onkeydown = k => { const n = k.key === 'ArrowRight' ? i + 1 : k.key === 'ArrowLeft' ? i - 1 : -1; if (n < 0 || n > 11) return; k.preventDefault(); pinned = n; $$('.ad-col2', cols).forEach((c, j) => c.tabIndex = j === n ? 0 : -1); $$('.ad-col2', cols)[n].focus(); };
      cols.append(b);
    });
    let pinned = 11, cur = 11;
    const lx = spring(x => { lens.style.transform = `translateX(${x * 100}%)`; tip.style.setProperty('--x', x); }, {omega: 11, from: 11});
    const lh = spring(h => { lens.firstChild.style.height = Math.max(0, h) + '%'; }, {omega: 9});
    function showM(i) {
      cur = i; const m = months[i]; lx(i); lh(m.n / axis * 100);
      tip.replaceChildren(el('b', null, m.m + ' ' + m.y));
      const dl = el('dl'); [['Enquiries', m.n], ['Won', m.w], ['Quoted value', m.v ? aedK(m.v) : '—']].forEach(([a, v]) => { const r = el('div'); r.append(el('dt', null, a), el('dd', null, String(v))); dl.append(r); });
      tip.append(dl); tip.style.setProperty('--ty', Math.max(-12, plot.clientHeight * (1 - m.n / axis) - tip.offsetHeight - 14) + 'px'); live.textContent = m.m + ' ' + m.y + ': ' + m.n + ' enquiries.';
    }
    cols.onmouseleave = () => showM(pinned);
    cols.prepend(lens); plot.append(grid, cols, tip); bc.append(plot, live);
    setTimeout(() => { lh(0, true); showM(11); bc.classList.add('ready'); }, 60);
    g.append(bc);

    // heat map of arrivals by day and time (Dubai)
    const H = Array.from({length: 4}, () => Array(7).fill(0));
    items.forEach(e => { const d = gst(e.at), h = d.getUTCHours(); H[h < 8 ? 0 : h < 12 ? 1 : h < 16 ? 2 : 3][(d.getUTCDay() + 6) % 7]++; });
    const hmax = Math.max(1, ...H.flat());
    const hc = el('section', 'ad-card2 ad-heat'); hc.setAttribute('aria-label', 'When enquiries arrive');
    const hh = el('header'); hh.append(el('h2', null, 'When enquiries arrive'), el('span', null, 'Dubai time')); hc.append(hh);
    const hg = el('div', 'ad-hgrid'); hg.append(el('span'));
    DAYS.forEach(d => hg.append(el('span', 'ad-hd', d)));
    let busiest = [0, 0, 0];
    H.forEach((row, r) => {
      const lab = el('span', 'ad-hp'); lab.append(PARTS[r], el('small', null, PARTH[r])); hg.append(lab);
      row.forEach((v, c) => {
        if (v > busiest[0]) busiest = [v, r, c];
        const cell = el('i', 'ad-hc'); const lv = v ? Math.max(1, Math.ceil(v / hmax * 4)) : 0; cell.dataset.l = lv;
        cell.style.setProperty('--d', (500 + (r * 7 + c) * 22) + 'ms'); cell.title = v + (v === 1 ? ' enquiry' : ' enquiries') + ', ' + DAYS[c] + ' ' + PARTS[r].toLowerCase();
        hg.append(cell);
      });
    });
    hc.append(hg, el('p', 'ad-hnote', busiest[0] ? 'Busiest: ' + DAYS[busiest[2]] + ' ' + PARTS[busiest[1]].toLowerCase() + ', ' + busiest[0] + (busiest[0] === 1 ? ' enquiry.' : ' enquiries.') : 'No enquiries yet.'));
    g.append(hc);

    // donut by channel
    const ch = {};
    items.forEach(e => { const k = e.source === 'manual' ? (e.via || 'Other') : 'Website'; ch[k] = (ch[k] || 0) + 1; });
    const parts = Object.entries(ch).sort((a, b) => b[1] - a[1]), total = items.length || 1;
    const dc = el('section', 'ad-card2 ad-donut'); dc.setAttribute('aria-label', 'Where enquiries come from');
    dc.append(el('h2', null, 'Where they come from'));
    const dw = el('div', 'ad-dwrap2');
    let acc = 0; const GAP = 1.4;
    const ring2 = el('div', 'ad-dring');
    ring2.innerHTML = `<svg viewBox="0 0 160 160"><circle class="bg" cx="80" cy="80" r="62"/>${parts.map(([, v], i) => { const len = v / total * 100, st = acc; acc += len; return `<circle class="seg" data-i="${i}" cx="80" cy="80" r="62" pathLength="100" style="--c:var(--ch${i});--len:${Math.max(0, len - (parts.length > 1 ? GAP : 0)).toFixed(2)};--rot:${(-90 + (st + (parts.length > 1 ? GAP / 2 : 0)) * 3.6).toFixed(2)}deg;--d:${600 + i * 160}ms"/>`; }).join('')}</svg>`;
    const mid = el('div', 'ad-dmid'), mb = el('b'), ms = el('small'); mid.append(mb, ms); ring2.append(mid);
    const leg = el('ul', 'ad-legend');
    const focus = i => { $$('.seg', ring2).forEach((c, j) => c.classList.toggle('dim', i >= 0 && j !== i)); $$('li', leg).forEach((l, j) => l.classList.toggle('dim', i >= 0 && j !== i)); const [k, v] = parts[i < 0 ? 0 : i] || ['', 0]; mb.textContent = Math.round(v / total * 100) + '%'; ms.textContent = k; };
    parts.forEach(([k, v], i) => { const li = el('li'), b = el('button'); b.type = 'button'; const sw = el('i'); sw.style.background = `var(--ch${i})`; b.append(sw, el('span', null, k), el('b', null, String(v))); b.onmouseenter = b.onfocus = () => focus(i); b.onmouseleave = b.onblur = () => focus(-1); li.append(b); leg.append(li); });
    $$('.seg', ring2).forEach(c => { c.onmouseenter = () => focus(+c.dataset.i); c.onmouseleave = () => focus(-1); });
    focus(-1); dw.append(leg, ring2); dc.append(dw);
    g.append(dc);

    // latest enquiries
    const rc = el('section', 'ad-card2 ad-recent'); rc.setAttribute('aria-label', 'Latest enquiries');
    const rh = el('header'); const all = el('button', 'ad-link', 'Open inbox'); all.type = 'button'; all.onclick = () => setView('inbox'); rh.append(el('h2', null, 'Latest'), all); rc.append(rh);
    const ul = el('ul');
    items.slice(0, 5).forEach((e, i) => {
      const li = el('li'), b = el('button', e.unread ? 'unread' : ''); b.type = 'button'; b.style.setProperty('--d', (300 + i * 60) + 'ms');
      const who = el('span', 'ad-rwho'); who.append(el('strong', null, e.name || e.company || e.email), el('small', null, (e.company && e.name ? e.company + ' · ' : '') + headline(e)));
      b.append(who, pill(e.status), el('time', null, when(e.at)));
      b.onclick = () => openFromBoard(e.id); li.append(b); ul.append(li);
    });
    if (!items.length) ul.append(el('li', 'ad-none', 'Enquiries from the website will appear here.'));
    rc.append(ul); g.append(rc);

    // most requested products
    const prod = {};
    items.forEach(e => e.lines.forEach(l => { const k = (l.key || '') + '|' + l.name; prod[k] = prod[k] || {key: l.key, name: l.name, n: 0}; prod[k].n++; }));
    const topP = Object.values(prod).sort((a, b) => b.n - a.n).slice(0, 5), pm = Math.max(1, ...topP.map(p => p.n));
    const pc = el('section', 'ad-card2 ad-toplist'); pc.setAttribute('aria-label', 'Most requested');
    pc.append(el('h2', null, 'Most requested'));
    const pl = el('ul');
    topP.forEach((p, i) => {
      const li = el('li'), th = el('span', 'ad-th');
      if (p.key) { const im = new Image(); im.src = 'studio/' + p.key + '-1.webp'; im.alt = ''; im.onerror = () => im.remove(); th.append(im); }
      const bar = el('span', 'ad-pbar'); const f = el('i'); f.style.setProperty('--w', (p.n / pm * 100) + '%'); f.style.setProperty('--d', (500 + i * 80) + 'ms'); bar.append(f);
      const nm = el('span', 'ad-pname'); nm.append(el('span', null, p.name), bar);
      li.append(th, nm, el('b', null, String(p.n))); pl.append(li);
    });
    if (!topP.length) pl.append(el('li', 'ad-none', 'Products from enquiries will be ranked here.'));
    pc.append(pl); g.append(pc);

    box.replaceChildren(g);
  }

  /* ── text exports ──────────────────────────────────────── */
  function asText(e) {
    return [e.id + ' · ' + full(e.at), [e.name, e.company].filter(Boolean).join(' · '), [e.email, e.phone].filter(Boolean).join(' · '), '',
      ...e.lines.map((l, i) => (i + 1) + '. ' + l.name + (l.type ? ' / ' + l.type : '') + (l.qty ? ' — ' + l.qty + ' ' + l.unit : '') + (l.note ? '\n   ' + l.note : '')),
      e.lines.length ? '' : null, e.message, '', e.date ? 'Required delivery: ' + e.date : null, e.location ? 'Delivery location: ' + e.location : null]
      .filter(x => x !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function download(e) {
    const url = URL.createObjectURL(new Blob([asText(e)], {type: 'text/plain;charset=utf-8'}));
    const a = el('a'); a.href = url; a.download = e.id + '.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 3000);
  }
  async function remove(e) {
    if (!confirm('Delete enquiry ' + e.id + ' from ' + (e.name || e.company || 'this customer') + '? This cannot be undone.')) return;
    try { if (e.demo) samples = samples.filter(x => x !== e); else { await api('delete', {id: e.id}); real = real.filter(x => x !== e); } items = items.filter(x => x !== e); known && known.delete(e.id); sel = null; render(); blank(); toast('Enquiry deleted'); }
    catch (x) { toast(x.message); }
  }

  /* ── pipeline board (drag with a spring and tilt) ──────── */
  function renderBoard() {
    const board = $('.ad-board'), v = visible();
    board.replaceChildren(...STAGES.map(([k, l], ci) => {
      const col = el('section', 'ad-col'); col.dataset.k = k; col.style.setProperty('--c', color(k)); col.style.setProperty('--d', ci * 60 + 'ms');
      const these = v.filter(e => e.status === k), sum = these.reduce((s, e) => s + (e.value || 0), 0);
      const h = el('header', 'ad-colh'), dot = el('i', 'ad-dot'); dot.style.setProperty('--c', color(k));
      const name = el('span', null, l); if (sum) name.append(el('small', null, 'AED ' + sum.toLocaleString('en-US')));
      h.append(dot, name, el('b', null, these.length));
      const list = el('div', 'ad-cards');
      these.forEach(e => list.append(boardCard(e)));
      col.append(h, list);
      return col;
    }));
  }
  function boardCard(e) {
    const c = el('article', 'ad-bcard' + (e.unread ? ' unread' : '')); c.dataset.id = e.id; c.tabIndex = 0;
    c.setAttribute('aria-label', (e.name || e.company) + ', ' + LABEL[e.status] + '. Press Enter to open, or left and right arrows to move stage.');
    const f = el('footer'); f.append(el('span', null, e.id), el('span', null, e.value ? 'AED ' + e.value.toLocaleString('en-US') : when(e.at)));
    c.append(el('strong', null, e.name || e.company || e.email), el('p', null, headline(e)), f);
    c.addEventListener('keydown', k => {
      const i = STAGES.findIndex(s => s[0] === e.status);
      if (k.key === 'Enter') openFromBoard(e.id);
      if (k.key === 'ArrowRight' && i < 4) { setStage(e, STAGES[i + 1][0]).then(() => { renderBoard(); $(`.ad-bcard[data-id="${e.id}"]`)?.focus(); }); }
      if (k.key === 'ArrowLeft' && i > 0) { setStage(e, STAGES[i - 1][0]).then(() => { renderBoard(); $(`.ad-bcard[data-id="${e.id}"]`)?.focus(); }); }
    });
    c.addEventListener('pointerdown', p => drag(p, c, e));
    return c;
  }
  function openFromBoard(id) { setView('inbox'); setTimeout(() => { const r = $(`.ad-row[data-id="${id}"]`); if (r) { r.scrollIntoView({block: 'nearest'}); open(id, r); } else open(id); }, 60); }
  function drag(p, card, e) {
    if (p.button !== 0) return;
    const sx = p.clientX, sy = p.clientY, r = card.getBoundingClientRect();
    let lifted = null, slot = null, over = null, moved = false, tx = r.left, ty = r.top, x = r.left, y = r.top, vx = 0, vy = 0, tilt = 0, raf = 0, lastT = 0;
    const omega = 22;
    const loop = now => {
      const dt = Math.min(.032, (now - (lastT || now)) / 1000) || .016; lastT = now;
      for (const [pos, tgt, vel] of [['x', tx, 'vx'], ['y', ty, 'vy']]) {
        const cur = pos === 'x' ? x : y, v0 = vel === 'vx' ? vx : vy, d = cur - tgt, ex = Math.exp(-omega * dt);
        const n = tgt + (d + (v0 + omega * d) * dt) * ex, nv = (v0 - omega * (v0 + omega * d) * dt) * ex;
        if (pos === 'x') { x = n; vx = nv; } else { y = n; vy = nv; }
      }
      tilt += ((Math.max(-12, Math.min(12, vx * .012))) - tilt) * .25;
      lifted.style.transform = `translate3d(${x}px,${y}px,0) rotate(${tilt.toFixed(2)}deg) scale(1.03)`;
      raf = requestAnimationFrame(loop);
    };
    const move = m => {
      if (!moved && Math.hypot(m.clientX - sx, m.clientY - sy) < 6) return;
      if (!moved) {
        moved = true; card.setPointerCapture?.(p.pointerId);
        lifted = card.cloneNode(true); lifted.classList.add('lift'); lifted.style.width = r.width + 'px'; lifted.style.left = '0'; lifted.style.top = '0';
        lifted.style.transform = `translate3d(${r.left}px,${r.top}px,0)`; document.body.append(lifted);
        slot = el('div', 'ad-slot'); slot.style.setProperty('--h', r.height + 'px');
        card.classList.add('ghost');
        if (!reduced()) raf = requestAnimationFrame(loop);
      }
      tx = r.left + m.clientX - sx; ty = r.top + m.clientY - sy;
      if (reduced()) lifted.style.transform = `translate3d(${tx}px,${ty}px,0)`;
      const col = document.elementsFromPoint(m.clientX, m.clientY).find(n => n.classList && n.classList.contains('ad-col'));
      if (col !== over) { over && over.classList.remove('over'); over = col; if (col) { col.classList.add('over'); slot.style.setProperty('--c', color(col.dataset.k)); $('.ad-cards', col).prepend(slot); } else slot.remove(); }
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (!moved) { openFromBoard(e.id); return; }
      cancelAnimationFrame(raf); over && over.classList.remove('over');
      const target = over && over.dataset.k;
      const land = (slot && slot.isConnected ? slot : card).getBoundingClientRect();
      const finish = () => { lifted.remove(); slot && slot.remove(); card.classList.remove('ghost'); if (target && target !== e.status) setStage(e, target).then(renderBoard); else renderBoard(); };
      if (reduced()) return finish();
      lifted.style.transition = 'transform .38s cubic-bezier(.2,.8,.2,1)';
      lifted.style.transform = `translate3d(${land.left}px,${land.top}px,0) rotate(0deg) scale(1)`;
      setTimeout(finish, 360);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }

  /* ── new enquiry sheet ─────────────────────────────────── */
  function buildCreate() {
    const dlg = $('#ad-create'), f = $('.ad-cform', dlg), via = $('.ad-via', dlg);
    if (!via.querySelector('input')) ['Phone', 'WhatsApp', 'Email', 'Walk-in', 'Other'].forEach((v, i) => {
      const l = el('label'), r = el('input'); r.type = 'radio'; r.name = 'via'; r.value = v; r.checked = r.defaultChecked = !i; l.append(r, el('span', null, v)); via.append(l);
    });
    const close = () => { if (reduced()) return dlg.close(); dlg.classList.add('closing'); setTimeout(() => { dlg.close(); dlg.classList.remove('closing'); }, 280); };
    $$('.ad-x', dlg).forEach(b => b.onclick = close);
    dlg.addEventListener('cancel', ev => { ev.preventDefault(); close(); });
    dlg.addEventListener('click', ev => { if (ev.target === dlg) close(); });
    $('.ad-new').onclick = () => { f.reset(); $('.ad-cmsg', f).textContent = ''; dlg.showModal(); setTimeout(() => f.elements.name.focus(), 50); };
    f.onsubmit = async ev => {
      ev.preventDefault();
      const v = Object.fromEntries(new FormData(f));
      if (!v.name.trim() && !v.company.trim()) { $('.ad-cmsg', f).textContent = 'Add a name or company.'; f.elements.name.focus(); return; }
      const lines = v.products.split('\n').map(s => s.trim()).filter(Boolean).map(s => {
        const m = s.match(/^(.*?)(?:\s*[—–-]\s*|\s+)(\d+(?:\.\d+)?)\s*(pcs|pieces|m|metres|meters|kg|sets|nos|no|lengths?)?\s*$/i);
        return m && m[3] ? {name: m[1].slice(0, 120), qty: +m[2], unit: m[3].toLowerCase().replace(/^pieces$/, 'pcs').replace(/^met(re|er)s$/, 'm'), note: ''} : {name: s.slice(0, 120), qty: 0, unit: '', note: ''};
      });
      const btn = $('.ad-primary', f); btn.disabled = true;
      try {
        const r = guest ? {item: {id: 'IS-PREVIEW-' + (100 + items.length), demo: true, at: Date.now(), source: 'manual', via: v.via, topic: 'Material quotation', name: v.name, company: v.company, email: v.email, phone: v.phone, message: v.message, lines, date: v.date, location: v.location, files: [], status: 'new', unread: false, value: 0, notes: [], history: [{at: Date.now(), status: 'new'}]}} : await api('create', {name: v.name, company: v.company, email: v.email, phone: v.phone, via: v.via, message: v.message, lines, date: v.date, location: v.location});
        if (guest) samples.unshift(r.item); else { real.unshift(r.item); known && known.add(r.item.id); } mergeItems(); close();
        if (view !== 'inbox') setView('inbox');
        stage = 'all'; $$('.ad-chip').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.k === 'all')));
        render([r.item.id]);
        setTimeout(() => { const row = $(`.ad-row[data-id="${r.item.id}"]`); if (row) open(r.item.id, row); }, 120);
        toast('Saved as ' + r.item.id);
      } catch (x) { $('.ad-cmsg', f).textContent = x.message; } finally { btn.disabled = false; }
    };
  }

  /* ── keyboard ──────────────────────────────────────────── */
  document.addEventListener('keydown', k => {
    if ($('.ad-app').hidden) return;
    if ((k.metaKey || k.ctrlKey) && k.key.toLowerCase() === 'k') { k.preventDefault(); $('.ad-find').click(); return; }
    const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName) || $('#ad-create').open;
    if (typing) { if (k.key === 'Escape' && document.activeElement === $('.ad-search input')) document.activeElement.blur(); return; }
    if (k.key === 'n') { k.preventDefault(); $('.ad-new').click(); }
    if (k.key === '1' || k.key === '2' || k.key === '3') setView(['over', 'inbox', 'board'][k.key - 1]);
    if (view === 'inbox' && (k.key === 'ArrowDown' || k.key === 'ArrowUp' || k.key === 'j' || k.key === 'k')) {
      const rows = $$('.ad-row'); if (!rows.length) return; k.preventDefault();
      let i = rows.findIndex(r => r.dataset.id === sel); i = Math.max(0, Math.min(rows.length - 1, i + (k.key === 'ArrowDown' || k.key === 'j' ? 1 : -1)));
      rows[i].focus(); rows[i].scrollIntoView({block: 'nearest'}); open(rows[i].dataset.id, rows[i]);
    }
    if (k.key === 'Escape' && sel && innerWidth <= 980) $('.ad-back')?.click();
  });

  boot();
})();
