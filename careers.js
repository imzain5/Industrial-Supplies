/* Careers: role deck (3D coverflow), job sheet and apply panel.
   Roles live in ROLES below. Salaries are monthly AED packages set by Industrial Supplies. */
(() => {
  const root = document.querySelector('#roles');
  if (!root) return;
  const T = s => (window.tr ? window.tr(s) : s);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MAIL = 'careers@industrialsupplies.ae';

  const DEPT = {
    Sales: {color: '#ff723d', icon: 'pipe'},
    Procurement: {color: '#c9a66b', icon: 'globe'},
    Operations: {color: '#3d7fd6', icon: 'truck'},
    Quality: {color: '#3e9b6e', icon: 'check'},
    Finance: {color: '#9a6bc9', icon: 'ledger'},
    Technology: {color: '#22a3b8', icon: 'code'},
    Internships: {color: '#b9c2cf', icon: 'spark'},
    Open: {color: '#ffffff', icon: 'plus'},
  };
  const ICON = {
    pipe: '<circle cx="50" cy="50" r="34"/><circle cx="50" cy="50" r="24"/><circle cx="50" cy="50" r="6"/><path d="M16 50h10M74 50h10M50 16v10M50 74v10"/>',
    globe: '<circle cx="50" cy="50" r="34"/><ellipse cx="50" cy="50" rx="14" ry="34"/><path d="M16 50h68M22 32h56M22 68h56"/>',
    truck: '<path d="M12 64V34h44v30M56 44h16l12 12v8H56"/><circle cx="28" cy="68" r="7"/><circle cx="70" cy="68" r="7"/>',
    check: '<path d="M50 14 80 26v22c0 18-13 32-30 38-17-6-30-20-30-38V26z"/><path d="m36 50 10 10 20-22"/>',
    ledger: '<rect x="18" y="16" width="64" height="68" rx="4"/><path d="M30 66V54M44 66V42M58 66V48M70 66V32M30 30h20"/>',
    code: '<path d="m36 30-20 20 20 20M64 30l20 20-20 20M56 22 44 78"/>',
    spark: '<path d="M50 14v20M50 66v20M14 50h20M66 50h20M25 25l14 14M61 61l14 14M75 25 61 39M39 61 25 75"/>',
    plus: '<circle cx="50" cy="50" r="34"/><path d="M50 32v36M32 50h36"/>',
  };

  const PERKS = ['Housing and transport allowances', 'Annual return air ticket', 'Medical insurance from day one', '30 days paid leave', 'UAE employment visa sponsored', 'End-of-service gratuity'];
  const INTERN_PERKS = ['Monthly stipend', 'A named mentor for your placement', 'Certificate and reference letter', 'Real projects, not coffee runs'];

  const ROLES = [
    {slug: 'sales-engineer', dept: 'Sales', title: 'Sales Engineer – Piping Materials', code: 'SAL-01', pay: [12000, 16000], extra: 'Plus quarterly commission', exp: '3+ years', type: 'Full-time', reports: 'Sales Manager', start: 'Within 60 days',
      about: 'You are the first engineer a client speaks to. You read their material list, spot what is missing and turn it into an offer they can award the same week.',
      day: [['08:00', 'Review overnight RFQs from EPC buyers in Saudi Arabia and Kuwait'], ['11:30', 'Call a stockist in Italy to confirm a duplex heat and its certificates'], ['15:00', 'Walk the yard with QC before a shutdown delivery leaves for Jubail']],
      do: ['Turn client material lists into accurate, competitive quotations', 'Build relationships with EPC procurement teams across the GCC', 'Follow enquiries from RFQ through to delivery', 'Clarify grades, schedules and standards with client engineers'],
      bring: ['Degree in mechanical or materials engineering', '3+ years selling piping materials in the Gulf', 'Working knowledge of ASTM / ASME standards'],
      nice: ['Arabic and English', 'A valid UAE driving licence']},
    {slug: 'procurement-specialist', dept: 'Procurement', title: 'Procurement Specialist – Exotic Alloys', code: 'PRC-01', pay: [13000, 17000], extra: 'Plus annual performance bonus', exp: '4+ years', type: 'Full-time', reports: 'Procurement Manager', start: 'Within 60 days',
      about: 'When a client needs Alloy 625 in an awkward size by next month, you are the person who finds it. You know which mill rolls it and which stockist is honest about lead times.',
      day: [['08:30', 'Chase three Asian mills for updated delivery dates'], ['12:00', 'Compare two offers for super duplex on origin, price and paperwork'], ['16:00', 'Approve a mill test certificate before material ships']],
      do: ['Source duplex, nickel alloys and chrome moly from a global stockist network', 'Negotiate price, lead time and documentation with mills', 'Track express-manufacture orders against project deadlines', 'Keep supplier records and approvals up to date'],
      bring: ['4+ years in metals or piping procurement', 'Strong supplier network in Europe and Asia', 'Comfortable reading mill test certificates'],
      nice: ['Experience with NACE or sour-service requirements']},
    {slug: 'logistics-coordinator', dept: 'Operations', title: 'Logistics & Shipping Coordinator', code: 'OPS-01', pay: [8000, 11000], extra: 'Plus overtime for shutdown work', exp: '3+ years', type: 'Full-time', reports: 'Operations Manager', start: 'Within 30 days',
      about: 'You get material from our yard, and from mills around the world, to plant gates across ten countries. On time, with paperwork that clears customs first time.',
      day: [['07:30', 'Confirm today’s truck loading plan with the warehouse'], ['10:00', 'Book air freight for an urgent flange order to Basra'], ['14:30', 'Check a certificate of origin before a Saudi border crossing']],
      do: ['Plan sea, air and land freight to project sites', 'Prepare shipping and customs documentation', 'Coordinate with freight forwarders and site receivers', 'Report delivery status to sales and to clients'],
      bring: ['3+ years in freight or project logistics', 'Knowledge of Incoterms and GCC customs', 'Calm under deadline pressure'],
      nice: ['Experience with dangerous goods or oversized cargo']},
    {slug: 'qaqc-inspector', dept: 'Quality', title: 'QA/QC Inspector', code: 'QAC-01', pay: [9000, 13000], extra: 'Plus certification support', exp: '3+ years', type: 'Full-time', reports: 'QA/QC Manager', start: 'Within 30 days',
      about: 'Nothing leaves our yard without your sign-off. You check that every heat number, marking and certificate matches what the client ordered.',
      day: [['08:00', 'Inspect an incoming batch of seamless pipe against the purchase order'], ['11:00', 'Witness PMI testing with a client’s third-party inspector'], ['15:30', 'File inspection records for the ISO 9001 audit trail']],
      do: ['Inspect incoming material against purchase specifications', 'Review MTCs, heat numbers and marking', 'Maintain ISO 9001:2015 records', 'Host client and third-party inspections'],
      bring: ['Diploma or degree in engineering', 'Experience inspecting pipe, fittings and flanges', 'API / CSWIP certification is an advantage'],
      nice: ['PMI and hardness testing experience']},
    {slug: 'estimation-engineer', dept: 'Sales', title: 'Estimation Engineer', code: 'SAL-02', pay: [10000, 14000], extra: 'Plus tender bonus', exp: '2+ years', type: 'Full-time', reports: 'Sales Manager', start: 'Within 60 days',
      about: 'A take-off with 900 lines lands at 4 pm and is due tomorrow. You price it quickly, accurately and with every assumption written down.',
      day: [['08:30', 'Split a large take-off into stock, mill and express items'], ['12:30', 'Compare stockist offers on grade, origin and lead time'], ['16:00', 'Hand a priced tender to sales with notes on every risk']],
      do: ['Price large material take-offs quickly and accurately', 'Compare stockist offers on grade, origin and lead time', 'Support sales engineers on tenders', 'Keep the price history database current'],
      bring: ['2+ years estimating piping or valves', 'Advanced Excel skills', 'Attention to detail'],
      nice: ['Experience with tender portals such as Ariba']},
    {slug: 'accountant', dept: 'Finance', title: 'Accountant', code: 'FIN-01', pay: [9000, 12000], extra: 'Plus annual bonus', exp: '3+ years', type: 'Full-time', reports: 'Finance Manager', start: 'Within 30 days',
      about: 'Large projects mean large invoices, long payment terms and letters of credit. You keep the numbers clean so the business can say yes to the next order.',
      day: [['08:30', 'Reconcile yesterday’s receipts against open invoices'], ['11:00', 'Prepare documents for a letter of credit'], ['15:00', 'Review supplier statements before the weekly payment run']],
      do: ['Manage payables, receivables and bank reconciliations', 'Prepare monthly reports for management', 'Support VAT filings', 'Track letters of credit and bank guarantees'],
      bring: ['Degree in accounting or finance', '3+ years in a UAE trading company', 'Experience with accounting software'],
      nice: ['ACCA or CMA, finished or in progress']},
    {slug: 'key-account-manager', dept: 'Sales', title: 'Key Account Manager – EPC & Energy', code: 'SAL-03', pay: [20000, 28000], extra: 'Plus annual bonus and company car', exp: '8+ years', type: 'Full-time', reports: 'General Manager', start: 'Within 90 days',
      about: 'You own our relationships with the region’s largest EPC contractors. You know which tenders are coming months before they are published.',
      day: [['09:00', 'Meet a contractor’s procurement lead in Abu Dhabi'], ['13:00', 'Review the commercial terms of a framework agreement'], ['16:30', 'Plan stock positions for next quarter’s tenders with operations']],
      do: ['Map upcoming tenders with engineering and procurement teams across the Gulf', 'Lead commercial reviews and coordinate delivery commitments with operations', 'Negotiate framework agreements and long-term pricing', 'Grow a portfolio of operator and EPC accounts'],
      bring: ['Experience managing industrial accounts through long tender cycles', 'Confidence discussing project schedules, pricing and contract terms', '8+ years in oil and gas supply'],
      nice: ['An existing network in Saudi Arabia or Qatar']},
    {slug: 'inside-sales', dept: 'Sales', title: 'Inside Sales Executive – Industrial Supplies', code: 'SAL-04', pay: [7000, 9500], extra: 'Plus monthly commission', exp: '1+ years', type: 'Full-time', reports: 'Sales Manager', start: 'Within 30 days',
      about: 'You keep the enquiry desk moving. Every list gets checked, every supplier gets chased and every client hears back the same day.',
      day: [['08:00', 'Log new enquiries and flag missing dimensions'], ['11:00', 'Follow up on quotations sent last week'], ['14:00', 'Collect supplier prices for an urgent maintenance order']],
      do: ['Review incoming material lists and flag missing dimensions or quantities', 'Coordinate supplier pricing and follow up on submitted quotations', 'Keep the CRM accurate and up to date', 'Answer phone and WhatsApp enquiries'],
      bring: ['Clear written communication and attention to detail', 'Familiarity with spreadsheets and industrial sales enquiries', '1+ years in sales support'],
      nice: ['Arabic and English']},
    {slug: 'erp-analyst', dept: 'Technology', title: 'ERP & Business Systems Analyst', code: 'TEC-01', pay: [15000, 20000], extra: 'Plus training budget', exp: '4+ years', type: 'Full-time', reports: 'General Manager', start: 'Within 60 days',
      about: 'From enquiry to dispatch, our work runs through one system. You make it faster and simpler, and you make sure the stock numbers can be trusted.',
      day: [['09:00', 'Map how a quotation becomes a purchase order'], ['12:00', 'Test a new stock-transfer screen with the warehouse team'], ['15:30', 'Train sales on a faster way to log enquiries']],
      do: ['Map the steps from customer enquiry to purchase order and dispatch', 'Test improvements to stock records and train colleagues on new workflows', 'Build reports that management uses every week', 'Manage system vendors and user access'],
      bring: ['Experience with ERP inventory or purchasing modules', 'Ability to explain a process to both developers and buyers', '4+ years as a business or systems analyst'],
      nice: ['SQL and Power BI']},
    {slug: 'web-developer', dept: 'Technology', title: 'Web Developer – Product Catalogue', code: 'TEC-02', pay: [12000, 17000], extra: 'Plus training budget', exp: '3+ years', type: 'Full-time', reports: 'ERP & Business Systems Analyst', start: 'Within 60 days',
      about: 'You build the site you are reading now. Engineers use it to find grades, sizes and standards, and to send us requests for quotation.',
      day: [['09:30', 'Improve catalogue search for duplex and nickel grades'], ['13:00', 'Test the quotation list on a phone with poor signal'], ['16:00', 'Review an Arabic layout with the sales team']],
      do: ['Build accessible catalogue filters and quotation tools for desktop and mobile', 'Work with engineers to keep grade and standard searches accurate', 'Keep the site fast in English and Arabic', 'Measure what buyers search for and act on it'],
      bring: ['Experience building responsive interfaces in JavaScript, HTML and CSS', 'A portfolio showing accessible forms or data-driven search', '3+ years in front-end development'],
      nice: ['Experience with right-to-left layouts']},
    {slug: 'sales-intern', dept: 'Internships', title: 'Sales & Estimation Intern', code: 'INT-01', pay: [3000, 3000], extra: '3-month placement', exp: 'Students and graduates', type: 'Internship', reports: 'Sales Engineer mentor', start: 'June or January intake', intern: true,
      about: 'Three months beside our sales engineers. You will see how a material list turns into an order, and you will price real enquiries yourself.',
      day: [['09:00', 'Join the morning enquiry review'], ['12:00', 'Build a comparison sheet for two supplier offers'], ['15:00', 'Present your pricing to your mentor']],
      do: ['Prepare comparison sheets for supplier quotations with a sales mentor', 'Check enquiry line items and draft follow-up questions for review', 'Join client calls and site visits'],
      bring: ['Studies in engineering, business or a related field', 'Careful spreadsheet work and an interest in industrial sales'],
      nice: ['Arabic and English']},
    {slug: 'software-intern', dept: 'Internships', title: 'Software & Data Intern', code: 'INT-02', pay: [3000, 3000], extra: '3-month placement', exp: 'Students and graduates', type: 'Internship', reports: 'Web Developer mentor', start: 'June or January intake', intern: true,
      about: 'Work on a real product catalogue with real users. Clean data, write tests and ship small improvements that buyers notice.',
      day: [['09:30', 'Find duplicate grades in the product records'], ['13:00', 'Write a test for catalogue search'], ['16:00', 'Report a mobile usability issue with a fix']],
      do: ['Help clean product records and identify duplicate material grades', 'Write small tests for catalogue search and report mobile usability issues', 'Ship one improvement to the live site'],
      bring: ['Coursework or personal projects in programming or data analysis', 'Basic knowledge of Python or JavaScript'],
      nice: ['A GitHub profile we can look at']},
    {slug: 'mechanical-intern', dept: 'Internships', title: 'Mechanical Engineering Intern', code: 'INT-03', pay: [3000, 3000], extra: '3-month placement', exp: 'Students and graduates', type: 'Internship', reports: 'QA/QC Manager mentor', start: 'June or January intake', intern: true,
      about: 'Learn the materials side of engineering that university skips: grades, standards, certificates and what real inspection looks like.',
      day: [['08:00', 'Shadow an incoming material inspection'], ['11:30', 'Compare a piping specification with our stock'], ['15:00', 'Organise drawings for a client submittal']],
      do: ['Review sample piping specifications with an engineer', 'Organise drawings and compare material records against sample requests', 'Join third-party inspections in the yard'],
      bring: ['Mechanical or materials engineering studies', 'Interest in engineering drawings and industrial quality documentation'],
      nice: ['AutoCAD basics']},
  ];
  const OPEN = {slug: 'open-application', dept: 'Open', title: 'Open application', code: 'OPEN', open: true,
    about: 'We are always glad to hear from experienced people in piping materials, procurement and logistics.'};

  const fmt = n => n.toLocaleString('en-US');
  const payText = r => { const n = r.pay[0] === r.pay[1] ? fmt(r.pay[0]) : fmt(r.pay[0]) + '–' + fmt(r.pay[1]); return window.isArabic ? '\u2066' + n + '\u2069 درهم' : 'AED ' + n; };
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const svg = name => `<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</svg>`;

  /* ---------- markup ---------- */
  const chips = root.querySelector('#job-chips');
  const host = root.querySelector('.rd-host');
  const deck = el('div', 'rd'); deck.setAttribute('role', 'region'); deck.setAttribute('aria-roledescription', 'carousel'); deck.setAttribute('aria-label', T('Open roles'));
  const frame = el('div', 'rd-frame'); frame.tabIndex = 0;
  const ring = el('div', 'rd-ring'); frame.append(ring);
  const prev = el('button', 'rd-nav rd-prev'); prev.type = 'button'; prev.setAttribute('aria-label', T('Previous role')); prev.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg>';
  const next = el('button', 'rd-nav rd-next'); next.type = 'button'; next.setAttribute('aria-label', T('Next role')); next.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
  const count = el('p', 'rd-count'); count.setAttribute('aria-live', 'polite');
  const bar = el('div', 'rd-bar'); bar.append(prev, count, next);
  deck.append(frame, bar);
  const sheet = el('article', 'js'); sheet.id = 'role-sheet'; sheet.tabIndex = -1;
  host.append(deck, sheet);

  let list = [], cards = [], pos = 0, target = 0, raf = 0, width = 0, selected = -1;

  const makeCard = r => {
    const d = DEPT[r.dept];
    const b = el('button', 'rd-card' + (r.open ? ' rd-open' : '')); b.type = 'button';
    b.style.setProperty('--dc', d.color);
    b.innerHTML = `<i class="rd-eyelet" aria-hidden="true"></i><span class="rd-code">IS-${r.code}</span><span class="rd-art">${svg(d.icon)}</span>`;
    const dept = el('span', 'rd-dept', r.open ? T('Any department') : T(r.dept));
    const title = el('strong', 'rd-title', T(r.title));
    b.append(dept, title);
    if (r.open) {
      b.append(el('span', 'rd-foot', T('Tell us what you do best')));
    } else {
      const pay = el('span', 'rd-pay'); pay.append(el('b', null, payText(r)), el('small', null, T(r.intern ? 'per month, stipend' : 'per month')));
      const meta = el('span', 'rd-meta'); meta.append(el('span', null, T(r.exp)), el('span', null, T(r.type)));
      b.append(pay, meta);
    }
    b.setAttribute('aria-label', T(r.title));
    return b;
  };

  const build = roles => {
    list = roles.concat([OPEN]);
    ring.textContent = '';
    cards = list.map((r, i) => {
      const c = makeCard(r);
      c.addEventListener('click', () => {
        if (moved) return;
        if (i === selected) sheet.scrollIntoView({behavior: reduced ? 'auto' : 'smooth', block: 'start'});
        else goTo(i);
      });
      ring.append(c); return c;
    });
    pos = target = 0; selected = -1;
    measure(); paint(); pick(0, true);
  };

  /* ---------- coverflow (ported from the supplied React component) ---------- */
  const ROT = 42, DEPTH = .55, FALL = .56, FADE = .16, GAP = .06;
  const wrap = i => ((Math.round(i) % list.length) + list.length) % list.length;
  const measure = () => { width = cards[0] ? cards[0].offsetWidth : 0; frame.style.perspective = width * 3 + 'px'; };
  const paint = () => {
    if (!width) return;
    const n = list.length, pitch = width * (1 + GAP);
    cards.forEach((card, i) => {
      let o = ((i - pos) % n + n) % n; if (o > n / 2) o -= n;
      const d = Math.abs(o), ramp = Math.pow(d, FALL), tilt = Math.min(ROT * ramp, 80) * Math.sign(o);
      card.style.transform = `translateX(calc(-50% + ${o * pitch}px)) translateZ(${-DEPTH * width * ramp}px) rotateY(${-tilt}deg)`;
      const edge = Math.min(1, Math.max(0, n / 2 - d));
      card.style.opacity = String(Math.max(0, 1 - FADE * d) * edge);
      card.style.zIndex = String(100 - Math.round(d));
      card.classList.toggle('is-on', d < .5);
      card.tabIndex = d < .5 ? 0 : -1;
      card.setAttribute('aria-hidden', String(d > 2.5));
    });
  };
  const settle = t => {
    cancelAnimationFrame(raf); target = t; pick(wrap(t));
    if (reduced) { pos = t; paint(); return; }
    const step = () => {
      const r = target - pos;
      if (Math.abs(r) < .0005) { pos = target; paint(); raf = 0; return; }
      pos += r * .14; paint(); raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const goTo = i => settle(i + Math.round((target - i) / list.length) * list.length);
  const nudge = by => settle(Math.round(target) + by);
  prev.addEventListener('click', () => nudge(-1));
  next.addEventListener('click', () => nudge(1));
  frame.addEventListener('keydown', e => {
    const rtl = document.dir === 'rtl';
    if (e.key === 'ArrowLeft') { e.preventDefault(); nudge(rtl ? 1 : -1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); nudge(rtl ? -1 : 1); }
  });
  let drag = null, moved = false;
  frame.addEventListener('pointerdown', e => {
    if (e.button) return;
    cancelAnimationFrame(raf); raf = 0; target = pos; moved = false;
    drag = {id: e.pointerId, x: e.clientX, pos, v: 0, t: performance.now()};
  });
  frame.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (!moved && Math.abs(dx) < 6) return;
    if (!moved) { moved = true; frame.setPointerCapture(e.pointerId); frame.classList.add('is-drag'); }
    const now = performance.now(), before = pos;
    pos = drag.pos - dx / (width * (1 + GAP));
    drag.v = (pos - before) / Math.max(now - drag.t, 1) * 1000; drag.t = now;
    paint(); pick(wrap(pos));
  });
  const end = e => {
    if (!drag || drag.id !== e.pointerId) return;
    frame.classList.remove('is-drag');
    if (moved) settle(Math.round(pos + Math.max(-2, Math.min(2, drag.v * .18))));
    drag = null; setTimeout(() => { moved = false; }, 0);
  };
  frame.addEventListener('pointerup', end); frame.addEventListener('pointercancel', end);
  new ResizeObserver(() => { measure(); paint(); }).observe(frame);

  /* ---------- job sheet ---------- */
  const listBlock = (title, items) => {
    const w = el('section', 'js-block'); w.append(el('h4', null, T(title)));
    const ul = el('ul'); items.forEach(x => ul.append(el('li', null, T(x)))); w.append(ul); return w;
  };
  const fact = (k, v) => { const d = el('div'); d.append(el('dt', null, T(k)), el('dd', null, T(v))); return d; };

  const renderSheet = r => {
    sheet.textContent = '';
    sheet.style.setProperty('--dc', DEPT[r.dept].color);
    const main = el('div', 'js-main');
    const head = el('div', 'js-head');
    head.append(el('p', 'js-dept', r.open ? T('Any department') : T(r.dept) + '  ·  IS-' + r.code), el('h3', 'js-title', T(r.title)), el('p', 'js-about', T(r.about)));
    if (r.open) {
      main.append(listBlock('Tell us about', ['The work you do best and the roles you are looking for', 'Your experience with piping, metals, procurement or logistics', 'When you could start']));
    } else {
      const day = el('section', 'js-day'); day.append(el('h4', null, T('A working day')));
      const ol = el('ol');
      r.day.forEach(([t, x]) => { const li = el('li'); li.append(el('time', null, t), el('span', null, T(x))); ol.append(li); });
      day.append(ol); main.append(day);
      const cols = el('div', 'js-cols');
      cols.append(listBlock('What you’ll do', r.do), listBlock('What you’ll bring', r.bring), listBlock('Nice to have', r.nice));
      main.append(cols);
      const perks = el('section', 'js-block js-perks'); perks.append(el('h4', null, T(r.intern ? 'What you get' : 'What we offer')));
      const ul = el('ul'); (r.intern ? INTERN_PERKS : PERKS).forEach(p => ul.append(el('li', null, T(p)))); perks.append(ul);
      main.append(perks);
    }
    const steps = el('section', 'js-steps'); steps.append(el('h4', null, T('How hiring works')));
    const ol = el('ol');
    [['Apply', 'Send your CV through the form. It takes three minutes.'], ['Call', 'A 20-minute call with the hiring manager within a week.'], ['Interview', 'Meet the team at our Sharjah office and see the yard.'], ['Offer', 'A written offer within five working days of your interview.']]
      .forEach(([a, b]) => { const li = el('li'); li.append(el('b', null, T(a)), el('span', null, T(b))); ol.append(li); });
    steps.append(ol); main.append(steps);

    const side = el('aside', 'js-side');
    if (!r.open) {
      const pay = el('div', 'js-pay'); pay.append(el('small', null, T(r.intern ? 'Monthly stipend' : 'Monthly package')), el('b', null, payText(r)), el('span', null, T(r.extra)));
      const dl = el('dl', 'js-facts');
      dl.append(fact('Experience', r.exp), fact('Contract', r.type), fact('Location', 'Sharjah Airport Free Zone'), fact('Reports to', r.reports), fact('Start', r.start));
      side.append(pay, dl);
    }
    const apply = el('button', 'button js-apply', T(r.open ? 'Send an open application' : 'Apply for this role')); apply.type = 'button';
    apply.addEventListener('click', () => openApply(r));
    const share = el('button', 'js-share', T('Copy link to this role')); share.type = 'button';
    share.addEventListener('click', async () => {
      const u = new URL(location.href); u.searchParams.set('role', r.slug); u.hash = 'roles';
      try { await navigator.clipboard.writeText(u.href); share.textContent = T('Link copied'); } catch { prompt(T('Copy this link'), u.href); }
      setTimeout(() => { share.textContent = T('Copy link to this role'); }, 2200);
    });
    side.append(apply, share);
    sheet.append(head, side, main);
  };

  const pick = (i, first) => {
    if (i === selected) return;
    selected = i;
    const r = list[i];
    count.textContent = '\u2066' + (i + 1) + ' / ' + list.length + '\u2069';
    if (first || reduced) renderSheet(r);
    else { sheet.classList.add('is-swap'); clearTimeout(pick.t); pick.t = setTimeout(() => { renderSheet(r); sheet.classList.remove('is-swap'); }, 160); }
    if (!first) { const u = new URL(location.href); u.searchParams.set('role', r.slug); history.replaceState(null, '', u.pathname + u.search + u.hash); }
  };

  /* ---------- filters ---------- */
  const groups = ['All', ...new Set(ROLES.map(r => r.dept))];
  groups.forEach(g => {
    const b = el('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(g === 'All'));
    b.append(T(g)); b.append(el('small', null, String(g === 'All' ? ROLES.length : ROLES.filter(r => r.dept === g).length)));
    b.addEventListener('click', () => {
      [...chips.children].forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      build(g === 'All' ? ROLES : ROLES.filter(r => r.dept === g));
    });
    chips.append(b);
  });

  /* ---------- apply panel ---------- */
  const dlg = el('dialog', 'ap'); dlg.setAttribute('aria-labelledby', 'ap-title');
  dlg.innerHTML = `<form class="ap-form" novalidate>
    <div class="ap-head"><p class="ap-kicker"></p><h2 id="ap-title"></h2><button type="button" class="ap-close" aria-label=""><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div class="ap-grid">
      <label>${T('Full name')}<input name="name" autocomplete="name" required></label>
      <label>${T('Email')}<input name="email" type="email" dir="ltr" autocomplete="email" required></label>
      <label>${T('Phone')}<input name="phone" type="tel" dir="ltr" autocomplete="tel" required></label>
      <label>${T('Current location')}<input name="location" autocomplete="address-level2" placeholder="${T('e.g. Sharjah, UAE')}"></label>
      <label>${T('Years of experience')}<select name="years"><option value="0–1">\u20660–1\u2069</option><option value="2–4">\u20662–4\u2069</option><option value="5–8">\u20665–8\u2069</option><option value="9+">\u20669+\u2069</option></select></label>
      <label>${T('Notice period')}<select name="notice"><option>${T('Immediately')}</option><option>${T('1 month')}</option><option>${T('2 months')}</option><option>${T('3 months or more')}</option></select></label>
      <label class="ap-wide">${T('LinkedIn or portfolio (optional)')}<input name="link" type="url" dir="ltr" inputmode="url" placeholder="https://"></label>
      <label class="ap-wide ap-file"><span class="ap-filelabel">${T('CV (PDF, up to 3 MB)')}</span><input name="cv" type="file" accept="application/pdf,.pdf"><span class="ap-drop"><b>${T('Choose your CV')}</b><small>${T('or drop the PDF here')}</small></span></label>
      <label class="ap-wide">${T('A short note')}<textarea name="note" rows="4" placeholder="${T('What makes you right for this role?')}"></textarea></label>
      <input name="website" tabindex="-1" autocomplete="off" class="ap-hp" aria-hidden="true">
    </div>
    <p class="ap-status" role="status"></p>
    <div class="ap-foot"><button type="submit" class="button ap-send"></button><p class="ap-small"></p></div>
  </form>`;
  document.body.append(dlg);
  const form = dlg.querySelector('form'), status = dlg.querySelector('.ap-status'), send = dlg.querySelector('.ap-send'), small = dlg.querySelector('.ap-small');
  const fileInput = form.cv, drop = dlg.querySelector('.ap-drop');
  dlg.querySelector('.ap-close').setAttribute('aria-label', T('Close'));
  dlg.querySelector('.ap-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  fileInput.addEventListener('change', () => {
    const f = fileInput.files[0];
    drop.querySelector('b').textContent = f ? f.name : T('Choose your CV');
    drop.querySelector('small').textContent = f ? (f.size / 1048576).toFixed(1) + ' MB' : T('or drop the PDF here');
    dlg.querySelector('.ap-file').classList.toggle('has-file', !!f);
  });
  let direct = false, role = null;
  if (location.protocol !== 'file:') fetch('/api/enquiry').then(r => r.ok ? r.json() : null).then(d => { direct = !!d?.ready; }).catch(() => {});

  const openApply = r => {
    role = r; status.textContent = ''; status.className = 'ap-status';
    dlg.querySelector('.ap-kicker').textContent = r.open ? T('Open application') : T(r.dept) + '  ·  ' + payText(r);
    dlg.querySelector('#ap-title').textContent = r.open ? T('Tell us about yourself') : T(r.title);
    send.textContent = T(direct ? 'Send application' : 'Open email draft');
    small.textContent = T(direct ? 'Your application goes straight to our hiring team.' : 'Your email app opens with everything filled in. Attach your CV before sending.');
    dlg.showModal();
    form.name.focus();
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (form.website.value) return;
    const need = ['name', 'email', 'phone'].map(n => form[n]).filter(i => !i.value.trim() || !i.checkValidity());
    if (need.length) { status.textContent = T('Add your name, a valid email and a phone number.'); status.className = 'ap-status is-err'; need[0].focus(); return; }
    const f = fileInput.files[0];
    if (f && (f.size > 3e6 || !/\.pdf$/i.test(f.name))) { status.textContent = T('Use a PDF CV up to 3 MB.'); status.className = 'ap-status is-err'; return; }
    const title = role.open ? 'Open application' : role.title;
    const body = [
      'Role: ' + title + (role.open ? '' : ' (IS-' + role.code + ')'),
      'Name: ' + form.name.value, 'Email: ' + form.email.value, 'Phone: ' + form.phone.value,
      'Location: ' + (form.location.value || '-'), 'Experience: ' + form.years.value + ' years', 'Notice period: ' + form.notice.value,
      'Link: ' + (form.link.value || '-'), '', form.note.value || '',
    ].join('\n');
    if (direct) {
      if (!f) { status.textContent = T('Attach your CV as a PDF.'); status.className = 'ap-status is-err'; return; }
      send.disabled = true; status.textContent = T('Sending…'); status.className = 'ap-status';
      try {
        const content = await new Promise((ok, no) => { const rd = new FileReader(); rd.onload = () => ok(String(rd.result).split(',')[1]); rd.onerror = no; rd.readAsDataURL(f); });
        const res = await fetch('/api/enquiry', {method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({name: form.name.value, email: form.email.value, topic: 'Careers', message: body, files: [{filename: f.name, content}], website: ''})});
        if (res.ok) { status.textContent = T('Application sent. We reply to every applicant within a week.'); status.className = 'ap-status is-ok'; form.reset(); fileInput.dispatchEvent(new Event('change')); send.disabled = false; return; }
      } catch { /* fall through to email */ }
      send.disabled = false; direct = false;
      send.textContent = T('Open email draft');
      status.textContent = T('We could not send it from the site. Use the email draft instead.'); status.className = 'ap-status is-err';
      return;
    }
    location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Application: ' + title) + '&body=' + encodeURIComponent(body + '\n\n(CV attached)');
    status.textContent = T('Your email app should open now. Attach your CV, then send.'); status.className = 'ap-status is-ok';
  });

  /* ---------- start ---------- */
  build(ROLES);
  const want = new URLSearchParams(location.search).get('role');
  const at = list.findIndex(r => r.slug === want);
  if (at > 0) { pos = target = at; paint(); selected = -1; pick(at, true); }
})();
