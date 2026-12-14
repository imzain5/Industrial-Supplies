/* Specialist services: HF detecting-paint flange, HF unit map, mill-certificate checker, turnaround clock,
   leadership cards. English strings are translated by language.js from translations.js. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isAr = document.documentElement.lang === 'ar', tr = t => (window.tr ? window.tr(t) : t);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const seen = (node, fn, threshold = .45) => {
    if (!node) return;
    if (!('IntersectionObserver' in window)) return fn();
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); fn(); } }), {threshold});
    io.observe(node);
  };

  /* ── HF detecting-paint flange ─────────── */
  const flange = $('.hf-flange');
  if (flange) {
    const hit = () => { flange.classList.remove('hit'); void flange.offsetWidth; flange.classList.add('hit'); };
    seen(flange, () => setTimeout(hit, reduced ? 0 : 900));
    $('button', flange)?.addEventListener('click', () => { flange.classList.remove('hit'); setTimeout(hit, 600); });
  }

  /* ── HF unit map ───────────────────────── */
  const ZONES = {
    feed: {n: 1, title: 'Feed treating', cond: ['Before the acid', ''],
      what: 'Olefin and isobutane feed is dried before it meets the acid, because water makes HF far more corrosive. Good drying protects everything downstream.',
      items: [['Pipes & tubes', 'Carbon steel pipe to the unit’s piping class', 'pipes.html'], ['Butt-weld fittings', 'Elbows, tees and reducers to match', 'butt-weld.html'], ['Strainers', 'Y-type and basket strainers ahead of the dryers', 'strainers.html']]},
    reactor: {n: 2, title: 'Reactor and acid settler', cond: ['HF acid service', 'hot'],
      what: 'Feed and acid mix and react, then separate by weight. The acid drops to the settler and circulates back to the reactor. This loop is the heart of the unit.',
      items: [['Pipes & tubes', 'Low-residual carbon steel: ASTM A106 Grade B or A333 Grade 6 with residual-element limits', 'pipes.html'], ['Butt-weld fittings', 'WPB and WPL6 held to the same chemistry', 'butt-weld.html'], ['Flanges', 'A105 and A350 LF2 to residual limits', 'flanges.html'], ['Gaskets', 'Alloy 400 spiral-wound, PTFE or graphite filler', 'gaskets.html', 1], ['Stud bolts & fasteners', 'B7M and 2HM, hardness-controlled', 'fasteners.html']]},
    cooler: {n: 3, title: 'Acid cooler', cond: ['HF acid service', 'hot'],
      what: 'The circulating acid is cooled with water to hold the reaction temperature. A tube leak here brings water into the acid, so tube material matters.',
      items: [['Heat exchanger tubes', 'Alloy 400 or low-residual carbon steel, to the licensor’s design', 'exchanger.html', 1], ['Valves', 'Low-residual bodies with Alloy 400 trim, to MSS SP-160', 'valves.html', 1], ['Flanges', 'A105 to residual limits', 'flanges.html']]},
    iso: {n: 4, title: 'Isostripper', cond: ['Trace acid', ''],
      what: 'The main column separates alkylate product from excess isobutane, which is recycled to the reactor.',
      items: [['Pipes & tubes', 'Low-residual carbon steel overhead and reboiler lines', 'pipes.html'], ['Heat exchanger tubes', 'Feed preheater tubes in Alloy 400 or 70/30 copper-nickel, where refiners have upgraded', 'exchanger.html', 1], ['Forged fittings', 'Socket-weld and threaded fittings to the same chemistry', 'forged.html']]},
    regen: {n: 5, title: 'Acid regenerator', cond: ['Hot, wet acid', 'hot'],
      what: 'A slipstream of acid is cleaned of water and acid-soluble oil. Hot, wet acid makes this the hardest service in the unit, and Alloy 400 replaces carbon steel.',
      items: [['Pipes & tubes', 'Alloy 400 pipe, ASTM B165', 'pipes.html', 1], ['Butt-weld fittings', 'Alloy 400 fittings, ASTM B366 WPNC', 'butt-weld.html', 1], ['Flanges', 'Alloy 400 flanges, ASTM B564 N04400', 'flanges.html', 1], ['Valves', 'Solid Alloy 400 valves', 'valves.html', 1], ['Round bars', 'Alloy 400 bar for internals, ASTM B164', 'bars.html', 1], ['Plates & sheets', 'Alloy 400 plate, ASTM B127', 'steel.html', 1]]},
    deprop: {n: 6, title: 'Depropanizer and HF stripper', cond: ['HF acid service', ''],
      what: 'Propane is taken off the top and stripped of acid, which returns to the settler.',
      items: [['Pipes & tubes', 'Low-residual carbon steel', 'pipes.html'], ['Valves', 'Alloy 400 trim, to MSS SP-160', 'valves.html', 1], ['Gaskets', 'Alloy 400 spiral-wound', 'gaskets.html', 1]]},
    treat: {n: 7, title: 'Treaters and relief', cond: ['Clean-up and safety', ''],
      what: 'Product treaters remove trace fluorides. The relief and neutralising system catches any release before it leaves the unit.',
      items: [['Spectacle blinds', 'Blinds and spacers in the unit’s HF material class, for safe isolation', 'blinds.html'], ['Pipes & tubes', 'Carbon steel relief and neutraliser lines', 'pipes.html'], ['Flanges', 'Blind and weld-neck flanges to match', 'flanges.html']]}
  };
  const map = $('.unit-map svg'), panel = $('.unit-panel');
  if (map && panel) {
    const chips = $('.unit-chips');
    if (isAr) map.setAttribute('aria-label', tr(map.getAttribute('aria-label')));
    const show = (key, focus) => {
      const z = ZONES[key]; if (!z) return;
      $$('.zone', map).forEach(g => { const on = g.dataset.zone === key; g.classList.toggle('on', on); g.setAttribute('aria-pressed', on); });
      chips && $$('button', chips).forEach(b => b.setAttribute('aria-pressed', b.dataset.zone === key));
      panel.replaceChildren();
      const box = el('div', reduced ? '' : 'fade');
      box.append(el('p', 'step', String(z.n).padStart(2, '0') + ' / 07'), el('h3', null, z.title), el('span', 'cond' + (z.cond[1] ? ' hot' : ''), z.cond[0]), el('p', 'what', z.what), el('h4', null, 'What we supply here'));
      const ul = el('ul');
      z.items.forEach(([name, detail, href, alloy]) => {
        const a = el('a'); a.href = href;
        a.append(el('i', alloy ? 'a4' : ''), el('b', null, name), el('span', null, detail));
        const li = el('li'); li.append(a); ul.append(li);
      });
      box.append(ul); panel.append(box);
      if (focus) panel.focus({preventScroll: true});
    };
    const NS = 'http://www.w3.org/2000/svg';
    $$('.zone', map).forEach(g => {
      // An invisible box over the whole zone, so clicks between its shapes still count.
      const bb = g.getBBox(), hit = document.createElementNS(NS, 'rect');
      [['x', bb.x - 8], ['y', bb.y - 8], ['width', bb.width + 16], ['height', bb.height + 16], ['rx', 14], ['fill', 'transparent']].forEach(([k, v]) => hit.setAttribute(k, v));
      g.prepend(hit);
      if (isAr) { $$('text:not(.num)', g).forEach(t => { t.textContent = tr(t.textContent); t.setAttribute('direction', 'rtl'); t.setAttribute('text-anchor', 'end'); }); g.setAttribute('aria-label', tr(g.getAttribute('aria-label'))); }
      g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0');
      g.addEventListener('click', () => show(g.dataset.zone));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(g.dataset.zone); } });
    });
    if (chips) Object.entries(ZONES).forEach(([k, z]) => {
      const b = el('button', null, z.title); b.type = 'button'; b.dataset.zone = k;
      b.addEventListener('click', () => show(k)); chips.append(b);
    });
    show('reactor');
  }

  /* ── mill-certificate checker ──────────── */
  const cert = $('.chk-cert');
  if (cert) {
    const F = ['C', 'Mn', 'Cu', 'Ni', 'Cr', 'Mo', 'V', 'Nb'];
    const SAMPLES = {good: [.2, .95, .06, .04, .05, .01, .002, .001], bad: [.17, 1.05, .14, .09, .08, .02, .02, .015]};
    const inp = Object.fromEntries(F.map(k => [k, $('[name=' + k + ']', cert)]));
    const out = $('.chk-rows'), verdict = $('.chk-verdict');
    const parse = input => {
      const raw = input.value.trim().replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632)
        .replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776).replace(/[,٫]/, '.');
      return /^(?:[0-9]+(?:[.][0-9]+)?|[.][0-9]+)$/.test(raw) && Number(raw) <= 100
        ? Number(raw) : null;
    };
    const values = {};
    const v = k => values[k];
    const status = el('p', 'heat-mode');
    $('.chk-grid', cert).before(status);
    verdict.setAttribute('role', 'status');
    verdict.setAttribute('aria-atomic', 'true');
    let example = false;
    const fmt = n => n.toFixed(n > 0 && n < .1 ? 3 : 2);
    const RULES = [
      ['Copper + nickel', 'The limit most HF specifications start from', () => v('Cu') + v('Ni'), .15, 'max', '%'],
      ['Copper + nickel + chromium', 'Stricter owner specifications', () => v('Cu') + v('Ni') + v('Cr'), .15, 'max', '%'],
      ['Carbon content', 'A floor that goes with the residual limits', () => v('C'), .18, 'min', '%'],
      ['Carbon equivalent', 'Weldability, IIW formula', () => v('C') + v('Mn') / 6 + (v('Cr') + v('Mo') + v('V')) / 5 + (v('Ni') + v('Cu')) / 15, .43, 'max', ''],
      ['Vanadium + niobium', 'Micro-alloying kept low', () => v('V') + v('Nb'), .03, 'max', '%']
    ];
    const rows = RULES.map(([lab, sub]) => {
      const r = el('div', 'chk-r'), l = el('div', 'lab', lab); l.append(el('small', null, sub));
      const val = el('div', 'val'), bar = el('div', 'chk-bar'), fill = el('i'), mark = el('b');
      bar.append(fill, mark); r.append(l, val, bar); out.append(r);
      return {val, fill, mark};
    });
    const run = () => {
      const missing = [];
      for (const key of F) {
        values[key] = parse(inp[key]);
        if (values[key] === null) missing.push(key);
        inp[key].setAttribute('aria-invalid', String(!!inp[key].value && values[key] === null));
      }
      status.textContent = example
        ? (isAr ? 'مثال توضيحي · امسح المثال لإدخال بيانات الشهادة' : 'Example data · Clear to enter your certificate')
        : (isAr ? 'أدخل القيم الثماني كما وردت في الشهادة' : 'Enter all eight reported values');
      const impossible = F.reduce((sum, k) => sum + values[k], 0) > 100 + 1e-9;
      const incomplete = missing.length > 0 || impossible;
      out.hidden = incomplete;
      verdict.classList.toggle('incomplete', incomplete);
      if (incomplete) {
        verdict.classList.remove('bad');
        verdict.textContent = impossible
          ? (isAr ? 'مجموع النسب يتجاوز ١٠٠٪. راجع القيم.' : 'Total exceeds 100%. Check the entries.')
          : (isAr ? 'الفحص غير مكتمل. أدخل نسبة صحيحة لكل عنصر من العناصر التالية ' :
            'Screening incomplete. Enter a valid percentage for ') + missing.join(', ');
        return;
      }
      let fails = 0;
      RULES.forEach(([, , calc, lim, kind, unit], i) => {
        const x = calc(), ok = kind === 'max' ? x <= lim + 1e-9 : x >= lim - 1e-9, {val, fill, mark} = rows[i];
        if (!ok) fails++;
        val.textContent = fmt(x) + unit + (kind === 'max' ? ' ≤ ' : ' ≥ ') + lim + unit;
        val.className = 'val ' + (ok ? 'ok' : 'bad');
        const scale = lim * 2;
        fill.style.width = Math.min(100, x / scale * 100) + '%'; fill.className = ok ? '' : 'bad';
        mark.style.left = '50%';
      });
      verdict.classList.toggle('bad', fails > 0);
      verdict.replaceChildren();
      const ic = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ic.setAttribute('viewBox', '0 0 24 24'); ic.setAttribute('aria-hidden', 'true');
      ic.innerHTML = fails ? '<circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v6M12 16.5v.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
        : '<circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="m7.5 12.5 3 3 6-6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
      const msg = !fails ? 'Within the common HF limits. Your specification still governs.'
        : isAr ? (fails === 1 ? 'خارج حدّ واحد من الحدود الشائعة لخدمة HF. راجعه مقابل مواصفاتك.' : 'خارج ' + fails + ' من الحدود الشائعة لخدمة HF. راجعها مقابل مواصفاتك.')
        : fails === 1 ? 'Outside 1 common HF limit. Check it against your specification.' : 'Outside ' + fails + ' common HF limits. Check them against your specification.';
      verdict.append(ic, el('span', null, msg));
    };
    const clear = el('button', '', isAr ? 'مسح القيم' : 'Clear values');
    clear.type = 'button';
    $('.row', cert).append(clear);
    clear.onclick = () => {
      example = false;
      F.forEach(k => inp[k].value = '');
      run();
      inp.C.focus();
    };
    const fill = s => { example = true; F.forEach((k, i) => { inp[k].value = SAMPLES[s][i]; }); run(); };
    F.forEach(k => inp[k].addEventListener('input', run));
    cert.addEventListener('submit', e => e.preventDefault());
    $$('[data-sample]', cert).forEach(b => b.addEventListener('click', () => fill(b.dataset.sample)));
    run();
  }

  /* ── case on record: wall thinning ─────── */
  const rings = $('.case-rings');
  if (rings) seen(rings, () => { const w = $('.thin .wall', rings); if (w) setTimeout(() => { w.style.strokeWidth = '7px'; }, reduced ? 0 : 300); });

  /* ── turnaround clock ──────────────────── */
  const clock = $('.tclock');
  if (clock) {
    const P = [
      {at: 0, read: 'T–12', unit: 'months', name: 'Scope', sub: 'Work list and material take-off',
        you: 'Your planners build the work list from inspection history and decide what will be replaced.',
        us: 'We review the take-off with you and flag the long-lead and hard-to-find lines early: exotic grades, heavy-wall schedules, special bends.',
        list: ['Honest lead times, line by line', 'Alternatives when a grade or size is scarce']},
      {at: 25, read: 'T–6', unit: 'months', name: 'Order', sub: 'Long-lead items bought',
        you: 'Purchase orders go out for everything the plan can see.',
        us: 'We source through more than 100 stockists worldwide, ex-stock where it exists and by express manufacture where it does not, then expedite.',
        list: ['One supplier for pipe, fittings, flanges, valves, gaskets and bolting', 'Approved manufacturer lists respected']},
      {at: 50, read: 'T–1', unit: 'month', name: 'Stage', sub: 'Material on site and checked',
        you: 'Material is received, inspected and laid down ready for the work packs.',
        us: 'We deliver with complete documentation, heat numbers matched to the certificates, so receiving inspection is quick.',
        list: ['Mill certificates with every delivery', 'Delivery terms and shipping tailored to your site']},
      {at: 75, read: 'Day 0', unit: 'unit down', name: 'Shutdown', sub: 'The unit is opened',
        you: 'Inspection finds what the drawings could not: a thinned elbow, a pitted flange face, a seized bolt set. Found work needs material in days.',
        us: 'Rush delivery is our speciality. We source the found work at the speed the shutdown needs, in any size and grade.',
        list: ['Same team, same documentation standard under pressure', 'Call or WhatsApp the sales team directly']},
      {at: 100, read: 'Start-up', unit: 'back online', name: 'Close-out', sub: 'Unit back in service',
        you: 'The unit restarts and the turnaround team closes the paperwork.',
        us: 'We stay with an enquiry until the last line item is closed, and hand over the documentation you need for your records.',
        list: ['Every line item closed', 'Certificates ready for the turnaround dossier']}
    ];
    const range = $('.tc-range', clock), fillEl = $('.tc-fill', clock), stops = $('.tc-stops', clock), labels = $('.tc-labels', clock);
    const read = $('.tc-read', clock), phase = $('.tc-phase', clock), you = $('.tc-col.you', clock), us = $('.tc-col.us', clock);
    if (isAr) $('.tc-day0', clock)?.setAttribute('data-l', 'اليوم 0');
    P.forEach(p => { const i = el('i'); i.style.setProperty('--at', p.at / 100); stops.append(i); });
    P.forEach((p, n) => { const b = el('button', null, p.name); b.type = 'button'; b.addEventListener('click', () => { range.value = p.at; draw(true); }); labels.append(b); });
    let cur = -1;
    const draw = snap => {
      const x = +range.value;
      let n = 0; P.forEach((p, i) => { if (x >= p.at - 12.5) n = i; });
      if (snap) range.value = P[n].at;
      fillEl.style.width = 'calc((100% - 30px) * ' + ((snap ? P[n].at : x) / 100) + ')';
      $$('i', stops).forEach((s, i) => s.classList.toggle('on', i <= n));
      $$('button', labels).forEach((b, i) => b.setAttribute('aria-current', i === n));
      range.setAttribute('aria-valuetext', tr(P[n].name) + ', ' + tr(P[n].read) + ' ' + tr(P[n].unit));
      if (n === cur) return; cur = n;
      const p = P[n];
      read.replaceChildren(document.createTextNode(p.read), el('small', null, p.unit));
      phase.replaceChildren(document.createTextNode(p.name), el('small', null, p.sub));
      you.replaceChildren(el('h4', null, 'Your team'), el('p', null, p.you));
      const ul = el('ul'); p.list.forEach(t => ul.append(el('li', null, t)));
      us.replaceChildren(el('h4', null, 'Industrial Supplies'), el('p', null, p.us), ul);
    };
    let selected = false;
    clock.addEventListener('click', e => {
      if (e.target.closest('.tc-labels button')) selected = true;
    });
    range.addEventListener('input', () => { selected = true; draw(false); });
    range.addEventListener('change', () => draw(true));
    range.value = 0; draw(true);
    clock.stageLabel = () => selected ? tr(P[cur].name) : '';

  }

  /* ── leadership (About) ────────────────── */
  const lead = $('#leadership .lead-grid');
  if (lead && Array.isArray(window.LEADERSHIP)) {
    const people = window.LEADERSHIP.filter(p => p && p.role);
    const named = people.filter(p => p.name);
    // Production shows only confirmed people. Previews also show the roles still waiting for a name.
    const preview = location.hostname !== 'industrialsupplies.vercel.app' && !/\.ae$/.test(location.hostname);
    const list = preview ? people : named;
    if (!list.length) { $('#leadership').hidden = true; return; }
    if (preview && named.length < people.length) {
      const note = el('p', 'lead-preview', 'Preview only: names and portraits still to be confirmed by the company. Roles without a name are hidden on the live site.');
      lead.before(note);
    }
    list.forEach(p => {
      const card = el('article', 'lead-card' + (p.name ? '' : ' tbc')), ph = el('div', 'lead-photo'), body = el('div', 'lead-body');
      if (p.photo) { const img = el('img'); img.src = p.photo; img.alt = p.name ? 'Portrait of ' + p.name : ''; img.loading = 'lazy'; ph.append(img); }
      else ph.append(el('span', null, p.name ? p.name.split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() : 'IS'));
      body.append(el('b', null, p.name || 'Name to be confirmed'), el('span', 'role', p.role));
      if (p.focus) body.append(el('p', null, p.focus));
      if (p.linkedin && /^https:\/\/([a-z]+\.)?linkedin\.com\//.test(p.linkedin)) { const a = el('a', null, 'LinkedIn'); a.href = p.linkedin; a.target = '_blank'; a.rel = 'noopener'; body.append(a); }
      card.append(ph, body); lead.append(card);
    });
  }
  // Include service context only for the specialist actions. Keep existing notes editable.
  if (clock || cert) {
    const prefix = clock ? (isAr ? 'الصيانة الدورية' : 'Turnaround') : tr('HF alkylation service');
    const key = clock ? 'turnaround-context' : 'hf-context';
    let previous = '';
    try { previous = sessionStorage.getItem(key) || ''; } catch {}
    document.addEventListener('click', e => {
      if (!e.target.closest('.sv-btns .rfq')) return;
      const field = document.querySelector('dialog[open] #rfq-form textarea[name="materials"]');
      if (!field) return;
      const context = [prefix, clock?.stageLabel()].filter(Boolean).join(' · ');
      const lines = field.value.split('\n');
      if (lines.includes(context)) return;
      if (previous && lines[0] === previous) lines.shift();
      field.value = context + '\n' + lines.join('\n');
      previous = context;
      try { sessionStorage.setItem(key, context); } catch {}
      field.dispatchEvent(new Event('input', {bubbles: true}));
    });
  }
})();
