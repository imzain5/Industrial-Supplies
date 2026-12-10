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
  async function boot() {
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
  $('.ad-out').onclick = async () => { try { await api('logout', {}); } catch {} items = []; showLogin('Signed out.'); $('.ad-lmsg').classList.remove('bad'); };

  /* ── state ─────────────────────────────────────────────── */
  let items = [], sel = null, view = 'inbox', stage = 'all', query = '', poll = 0, known = null;
  const byId = id => items.find(e => e.id === id);

  async function startDesk() {
    document.body.classList.remove('is-booting');
    $('.ad-app').hidden = false;
    reveal($('.ad-hero h1'));
    buildSeg(); buildChips(); buildCreate();
    await refresh(true);
    clearInterval(poll); poll = setInterval(() => { if (!document.hidden) refresh(); }, 30000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('.ad-app').hidden) refresh(); });

  async function refresh(first) {
    let list;
    try { list = (await api('list')).items; } catch (e) { if (first) toast(e.message); return; }
    const fresh = known ? list.filter(e => !known.has(e.id)).map(e => e.id) : [];
    known = new Set(list.map(e => e.id));
    items = list;
    if (fresh.length && !first) toast(fresh.length === 1 ? 'New enquiry from ' + (list.find(e => e.id === fresh[0]).name || 'the website') : fresh.length + ' new enquiries');
    render(fresh);
  }

  /* ── segmented control (Inbox / Pipeline) ──────────────── */
  let pillTo;
  function buildSeg() {
    const segEl = $('.ad-seg'), pill = $('.ad-seg-pill');
    let geo = [0, 0, 0, 0];
    const go = spring(m => { pill.style.transform = `translateX(${geo[0] + (geo[2] - geo[0]) * m}px)`; pill.style.width = (geo[1] + (geo[3] - geo[1]) * m) + 'px'; }, {omega: 9});
    pillTo = (btn, jump) => {
      const r = btn.offsetLeft, w = btn.offsetWidth;
      const cur = pill.getBoundingClientRect(), base = segEl.getBoundingClientRect();
      geo = [cur.left - base.left, cur.width, r, w];
      go(0, true); go(1, jump);
    };
    $$('button', segEl).forEach(b => b.onclick = () => setView(b.dataset.view));
    requestAnimationFrame(() => pillTo($('[aria-selected=true]', segEl), true));
    addEventListener('resize', () => pillTo($('[aria-selected=true]', segEl), true));
  }
  function setView(v) {
    if (v === view) return;
    const swap = () => {
      view = v;
      $$('.ad-seg button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.view === v)));
      $('.ad-inbox').hidden = v !== 'inbox'; $('.ad-board').hidden = v !== 'board';
      render();
    };
    pillTo($(`.ad-seg [data-view=${v}]`));
    if (document.startViewTransition && !reduced()) document.startViewTransition(swap); else swap();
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
    let t; input.oninput = () => { clearTimeout(t); t = setTimeout(() => { query = input.value.trim().toLowerCase(); render(); }, 120); };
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
    $('.ad-chips').hidden = view === 'board';
    if (view === 'inbox') renderList(fresh); else renderBoard();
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
      const meta = el('span', 'ad-meta'); meta.append(pill(e.status), el('span', null, e.id), e.source === 'manual' ? el('span', null, e.via || 'Manual') : '');
      const tm = el('time', null, when(e.at)); tm.dateTime = new Date(e.at).toISOString();
      b.append(el('strong', null, e.name || e.company || e.email), tm, el('span', 'ad-sum', (e.company && e.name ? e.company + ' — ' : '') + headline(e)), meta);
      b.onclick = () => open(e.id, b);
      return b;
    }));
    if (sel && !byId(sel)) sel = null;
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
    if (e.unread) { e.unread = false; row && row.classList.remove('unread'); stats(); api('update', {id, read: true}).catch(() => {}); }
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
    acts.append(btn('Copy', ICON.copy, () => { navigator.clipboard.writeText(asText(e)).then(() => toast('Copied to clipboard')); }));
    acts.append(btn('Download list', ICON.down, () => download(e)));
    acts.append(btn('Mark unread', ICON.mail, () => { e.unread = true; api('update', {id: e.id, read: false}).catch(() => {}); sel = null; render(); blank(); }));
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

    w.append(el('h3', 'ad-h3', 'Contact and delivery'));
    const facts = el('dl', 'ad-facts');
    const fact = (k, v, href) => { if (!v) return; const f = el('div'), dd = el('dd'); if (href) { const a = el('a', null, v); a.href = href; dd.append(a); } else dd.textContent = v; f.append(el('dt', null, k), dd); facts.append(f); };
    fact('Email', e.email, e.email ? 'mailto:' + e.email : ''); fact('Phone', e.phone, e.phone ? 'tel:' + e.phone.replace(/[^\d+]/g, '') : '');
    fact('Company', e.company); fact('Topic', e.topic); fact('Required delivery', e.date ? new Date(e.date + 'T00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}) : '');
    fact('Delivery location', e.location);
    w.append(facts);

    if (e.files.length) {
      w.append(el('h3', 'ad-h3', 'Attachments'));
      const fl = el('div', 'ad-files');
      e.files.forEach((f, n) => { const a = el('a', 'ad-btn'); a.href = '/api/admin?a=file&id=' + encodeURIComponent(e.id) + '&n=' + n; a.innerHTML = svg(ICON.down); a.append(f.name + ' · ' + Math.max(1, Math.round(f.size / 1024)) + ' KB'); fl.append(a); });
      w.append(fl);
    }

    w.append(el('h3', 'ad-h3', 'Quote value'));
    const val = el('label', 'ad-value'); const vin = el('input'); vin.inputMode = 'decimal'; vin.placeholder = '0'; vin.value = e.value ? e.value.toLocaleString('en-US') : '';
    vin.setAttribute('aria-label', 'Quote value in dirhams');
    vin.onchange = () => { const v = +vin.value.replace(/[^\d.]/g, '') || 0; e.value = v; vin.value = v ? v.toLocaleString('en-US') : ''; api('update', {id: e.id, value: v}).then(() => { toast('Quote value saved'); if (view === 'board') renderBoard(); }).catch(x => toast(x.message)); };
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
      try { const r = await api('update', {id: e.id, note: text}); Object.assign(e, r.item); ta.value = ''; paintDetail(e, false); }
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
    try { const r = await api('update', {id: e.id, status: k}); Object.assign(e, r.item); const h = $('.ad-hist'); if (h) { h.replaceChildren(...e.history.map(x => el('span', null, LABEL[x.status] + ' ' + when(x.at)))); } }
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
    try { await api('delete', {id: e.id}); items = items.filter(x => x !== e); known && known.delete(e.id); sel = null; render(); blank(); toast('Enquiry deleted'); }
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
        const r = await api('create', {name: v.name, company: v.company, email: v.email, phone: v.phone, via: v.via, message: v.message, lines, date: v.date, location: v.location});
        items.unshift(r.item); known && known.add(r.item.id); close();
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
    if ((k.metaKey || k.ctrlKey) && k.key.toLowerCase() === 'k') { k.preventDefault(); const i = $('.ad-search input'); i.focus(); i.select(); return; }
    const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName) || $('#ad-create').open;
    if (typing) { if (k.key === 'Escape' && document.activeElement === $('.ad-search input')) document.activeElement.blur(); return; }
    if (k.key === 'n') { k.preventDefault(); $('.ad-new').click(); }
    if (view === 'inbox' && (k.key === 'ArrowDown' || k.key === 'ArrowUp' || k.key === 'j' || k.key === 'k')) {
      const rows = $$('.ad-row'); if (!rows.length) return; k.preventDefault();
      let i = rows.findIndex(r => r.dataset.id === sel); i = Math.max(0, Math.min(rows.length - 1, i + (k.key === 'ArrowDown' || k.key === 'j' ? 1 : -1)));
      rows[i].focus(); rows[i].scrollIntoView({block: 'nearest'}); open(rows[i].dataset.id, rows[i]);
    }
    if (k.key === 'Escape' && sel && innerWidth <= 980) $('.ad-back')?.click();
  });

  boot();
})();
