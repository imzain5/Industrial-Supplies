(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Statement: split into words and light them up as the paragraph scrolls through view.
  $$('.statement p.big').forEach(p => {
    const words = [];
    [...p.childNodes].forEach(node => {
      const serif = node.nodeType === 1 && node.tagName === 'EM';
      const text = node.textContent;
      const frag = document.createDocumentFragment();
      text.split(/(\s+)/).forEach(part => {
        if (!part.trim()) { frag.append(part); return; }
        const s = document.createElement('span');
        s.className = 'w' + (serif ? ' serif' : '');
        s.textContent = part;
        words.push(s); frag.append(s);
      });
      node.replaceWith(frag);
    });
    if (reduced) { words.forEach(w => w.classList.add('on')); return; }
    const update = () => {
      const r = p.getBoundingClientRect();
      const progress = Math.min(Math.max((innerHeight * .85 - r.top) / (r.height + innerHeight * .35), 0), 1);
      const lit = Math.round(progress * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < lit));
    };
    addEventListener('scroll', update, {passive: true}); update();
  });

  // Gentle parallax on wide pictures.
  const pics = $$('.widepic img');
  if (pics.length && !reduced) {
    const move = () => pics.forEach(img => {
      const r = img.parentElement.getBoundingClientRect();
      const t = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      img.style.transform = `translateY(${t * -7}%)`;
    });
    addEventListener('scroll', move, {passive: true}); move();
  }

  // Featured project rail: arrows + progress bar.
  $$('.rail').forEach(rail => {
    const track = $('.track-x', rail), bar = $('.railbar i', rail);
    const step = () => track.querySelector('.pcase').getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
    $$('[data-dir]', rail).forEach(b => b.addEventListener('click', () => track.scrollBy({left: step() * +b.dataset.dir * (isArabic?-1:1), behavior: reduced ? 'auto' : 'smooth'})));
    const sync = () => { const max = track.scrollWidth - track.clientWidth; bar.style.width = (20 + 80 * (max ? Math.abs(track.scrollLeft) / max : 1)) + '%'; };
    track.addEventListener('scroll', sync, {passive: true}); sync();
  });

  const data = window.PROJECTS || [];

  // Footprint: projects per country, with animated bars.
  const list = $('#footprint-list');
  if (list && data.length) {
    const counts = {};
    data.forEach(p => counts[p[2]] = (counts[p[2]] || 0) + 1);
    const max = Math.max(...Object.values(counts));
    Object.entries(counts).sort((a, b) => b[1] - a[1]).forEach(([c, n]) => {
      const li = document.createElement('li');
      li.innerHTML = `<strong></strong><span>${n} project${n > 1 ? 's' : ''}</span><div class="bar"><i data-w="${Math.max(n / max * 100, 4)}"></i></div>`;
      li.querySelector('strong').textContent = c;
      list.append(li);
    });
    const fill = () => $$('.bar i', list).forEach(i => i.style.width = i.dataset.w + '%');
    if (reduced || !('IntersectionObserver' in window)) fill();
    else new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { fill(); o.disconnect(); } }, {threshold: .3}).observe(list);
  }

  // Footprint map: gold routes from Sharjah to each project site, drawn as the section scrolls in.
  const map = $('.fp-map svg');
  if (map) {
    const NS = 'http://www.w3.org/2000/svg', home = [838, 237];
    // Site positions on the 1000x493 map (equirectangular, 22-62°E, 16-34°N). Malaysia and Ghana fall outside it.
    const sites = {'Saudi Arabia': [[618, 254], [691, 191], [402, 271], [426, 306], [800, 314]], 'United Arab Emirates': [[768, 271], [790, 279]],
      'Qatar': [[739, 221]], 'Kuwait': [[653, 135]], 'Iraq': [[635, 82]], 'Jordan': [[352, 52]], 'Egypt': [[222, 68]],
      'Oman': [[869, 264]], 'Neutral Zone (KSA–Kuwait)': [[664, 154]]};
    const label = {'Saudi Arabia': [560, 365], 'United Arab Emirates': [790, 337], 'Qatar': [778, 190], 'Kuwait': [668, 123], 'Iraq': [650, 65], 'Jordan': [352, 31], 'Egypt': [222, 45], 'Oman': [912, 318]};
    const name = n => (window.tr ? window.tr(n) : n);
    const el = (t, a) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); return n; };
    const routes = [];
    Object.entries(sites).forEach(([country, pts]) => {
      const g = el('g', {'data-country': country});
      pts.forEach(([x, y]) => {
        const mx = (home[0] + x) / 2, my = (home[1] + y) / 2, dx = x - home[0], dy = y - home[1], d = Math.hypot(dx, dy);
        let nx = -dy / d, ny = dx / d; if (ny > 0) { nx = -nx; ny = -ny; }
        const path = el('path', {d: 'M' + home[0] + ' ' + home[1] + 'Q' + (mx + nx * d * .28).toFixed(1) + ' ' + (my + ny * d * .28).toFixed(1) + ' ' + x + ' ' + y, pathLength: 1, class: 'fp-route'});
        const dot = el('circle', {cx: x, cy: y, r: 4.5, class: 'fp-dot'});
        g.append(path, dot); routes.push({path, dot, d});
      });
      if (label[country]) { const [lx, ly] = label[country], t = el('text', {x: lx, y: ly, class: 'fp-label', 'text-anchor': 'middle'});
      t.textContent = name(country); g.append(t); }
      map.append(g);
    });
    const hub = el('g', {class: 'fp-hub'});
    hub.append(el('circle', {cx: home[0], cy: home[1], r: 7, class: 'fp-ring'}), el('circle', {cx: home[0], cy: home[1], r: 7, class: 'fp-ring fp-ring2'}), el('circle', {cx: home[0], cy: home[1], r: 6, class: 'fp-home'}));
    const ht = el('text', {x: home[0] + 14, y: home[1] - 12, class: 'fp-label fp-label-home'}); ht.textContent = name('Sharjah'); hub.append(ht);
    map.append(hub);
    routes.sort((a, b) => a.d - b.d);
    const fig = map.closest('.fp-map');
    const draw = () => {
      const r = fig.getBoundingClientRect(), vh = innerHeight;
      const q = reduced ? 1 : Math.min(Math.max((vh * .9 - r.top) / (vh * .7), 0), 1);
      routes.forEach((o, i) => {
        const v = Math.min(Math.max((q - i * .035) / .45, 0), 1);
        o.path.style.strokeDashoffset = (1 - v).toFixed(3);
        o.dot.style.opacity = v > .97 ? 1 : 0;
      });
    };
    let tick = false;
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; draw(); }); } }, {passive: true});
    addEventListener('resize', draw); draw();
    // Hovering a country in the list lights up its routes on the map.
    list && list.querySelectorAll('li').forEach(li => {
      const shown = li.querySelector('strong').textContent;
      li.addEventListener('mouseenter', () => { fig.dataset.focus = 'on'; map.querySelectorAll('g[data-country]').forEach(g => g.classList.toggle('fp-focus', name(g.dataset.country) === shown || g.dataset.country === shown)); });
      li.addEventListener('mouseleave', () => { delete fig.dataset.focus; });
    });
  }

  // Heritage banner: the postmark stamps down when the banner comes into view.
  $$('.hb-post').forEach(stamp => {
    if (reduced || !('IntersectionObserver' in window)) { stamp.classList.add('hb-on'); return; }
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { stamp.classList.add('hb-on'); io.disconnect(); } }, {rootMargin: '0px 0px -25% 0px'});
    io.observe(stamp);
  });

  // Project register with country filter and search.
  const table = $('#register tbody');
  if (table && data.length) {
    data.forEach(([name, contractor, country, date]) => {
      const tr = document.createElement('tr');
      [name, contractor || '—', country, date].forEach(v => { const td = document.createElement('td'); td.textContent = v; tr.append(td); });
      tr.dataset.country = country;tr.dataset.reference=[name,contractor,country,date].join(' ').toLowerCase();
      table.append(tr);
    });
    const chips = $('#country-chips'), search = $('#register-search'), count = $('#register-count');
    const countries = {};
    data.forEach(p => countries[p[2]] = (countries[p[2]] || 0) + 1);
    let active = 'All';
    [['All', data.length], ...Object.entries(countries).sort((a, b) => b[1] - a[1])].forEach(([c, n]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.innerHTML = `<span></span><small>${n}</small>`; b.firstChild.textContent = c;
      b.setAttribute('aria-pressed', String(c === 'All'));
      b.addEventListener('click', () => { active = c; $$('button', chips).forEach(x => x.setAttribute('aria-pressed', String(x === b))); run(); });
      chips.append(b);
    });
    const run = () => {
      const q = search.value.toLowerCase().trim();
      let n = 0;
      $$('tr', table).forEach(tr => {
        const show = (active === 'All' || tr.dataset.country === active) && (!q || tr.textContent.toLowerCase().includes(q) || tr.dataset.reference.includes(q));
        tr.hidden = !show; if (show) n++;
        tr.classList.remove('rg-in');
        if (show && !reduced) { tr.style.setProperty('--d', Math.min(n - 1, 18) * 35 + 'ms'); void tr.offsetWidth; tr.classList.add('rg-in'); }
      });
      count.textContent = n + ' of ' + data.length + ' projects';
    };
    search.addEventListener('input', run); run();
  }

  const filters = $('#job-chips');
  if (filters && document.querySelector('#roles .job')) {
    const jobs = $$('#roles .job');
    const groups = ['All', 'Sales', 'Technology', 'Internships', ...jobs.map(job => job.dataset.dept)];
    for (const group of new Set(groups)) {
      const matches = job => group === 'All' || job.dataset.dept === group;
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-pressed', String(group === 'All'));
      button.append(group);
      const count = document.createElement('small');
      count.textContent = jobs.filter(matches).length;
      button.append(count);
      button.addEventListener('click', () => {
        for (const item of filters.children) item.setAttribute('aria-pressed', String(item === button));
        for (const job of jobs) job.hidden = !matches(job);
      });
      filters.append(button);
    }
  }

  $$('[data-year]').forEach(el => el.textContent = new Date().getFullYear());

  // Reveal for corporate blocks (uses .reveal styles from modern.css).
  if (!reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), {rootMargin: '0px 0px -6% 0px'});
    $$('.sector, .pcase, .values div, .timeline li, .perks div, .portraits figure, .mv article, .ccard, .isobadge').forEach((el, i, all) => {
      el.classList.add('reveal');
      el.style.transitionDelay = Math.min([...el.parentElement.children].indexOf(el), 5) * 80 + 'ms';
      io.observe(el);
    });
  }
})();

/* WhatsApp: floating chat button on every page. On product pages the opening
   message names the product. window.waLink(text) is shared with the RFQ list. */
(() => {
  const NUMBER = '971556892085';
  const ar = document.documentElement.lang === 'ar';
  window.waLink = text => 'https://wa.me/' + NUMBER + '?text=' + encodeURIComponent(text);
  const product = document.querySelector('.multi[data-key]') && document.querySelector('h1')?.textContent.trim();
  const greeting = () => product
    ? (ar ? 'مرحباً، أود الاستفسار عن ' : 'Hello Industrial Supplies, I would like a quotation for ') + product + '.'
    : (ar ? 'مرحباً، لدي استفسار.' : 'Hello Industrial Supplies, I have an enquiry.');
  const icon = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.7c-2 0-4-.5-5.7-1.6l-.4-.2-3.9 1 1-3.8-.3-.4A10.7 10.7 0 1 1 16 26.7Zm5.9-8c-.3-.2-1.9-1-2.2-1-.3-.2-.5-.2-.7.1l-1 1.2c-.2.2-.4.3-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5 1-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6 0-.9.4-.3.3-1.1 1.1-1.1 2.7s1.2 3.2 1.3 3.4c.2.2 2.3 3.5 5.6 5 2.1.9 2.9 1 4 .8.6-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5 0-.2-.3-.3-.6-.4Z"/></svg>';
  window.waIcon = icon;
  const a = document.createElement('a');
  a.className = 'wa-float';
  a.target = '_blank';
  a.rel = 'noopener';
  a.setAttribute('aria-label', ar ? 'تحدث معنا عبر واتساب' : 'Chat with sales on WhatsApp');
  a.innerHTML = icon + '<span class="wa-tip"><b>' + (ar ? 'واتساب' : 'WhatsApp') + '</b>' + (ar ? 'فريق المبيعات متصل' : 'Sales team · typically replies fast') + '</span><i class="wa-live" aria-hidden="true"></i>';
  a.href = window.waLink(greeting());
  document.body.append(a);
  const hide = () => a.classList.toggle('wa-hidden', !!document.querySelector('dialog[open]'));
  new MutationObserver(hide).observe(document.body, {subtree: true, attributes: true, attributeFilter: ['open']});
  // Footer contact column gets a WhatsApp line too.
  const tel = document.querySelector('footer .fcols a[href^="tel:"]');
  if (tel) {
    const f = document.createElement('a');
    f.href = window.waLink(greeting()); f.target = '_blank'; f.rel = 'noopener';
    f.textContent = 'WhatsApp +971 55 689 2085';
    tel.parentElement.insertBefore(f, tel.parentElement.querySelector('a[href^="mailto:"]'));
  }
})();

/* About hero: ship parallax (scroll) and tilt (pointer) */
(()=>{const h=document.querySelector('.phero-ship');if(!h||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
let tx=0,ty=0,mx=0,my=0,raf=0;
const tick=()=>{raf=0;mx+=(tx-mx)*.08;my+=(ty-my)*.08;const r=h.getBoundingClientRect();
h.style.setProperty('--sy',Math.min(Math.max(-r.top/r.height,0),1).toFixed(4));h.style.setProperty('--mx',mx.toFixed(4));h.style.setProperty('--my',my.toFixed(4));
if(Math.abs(tx-mx)>.002||Math.abs(ty-my)>.002)go()};
const go=()=>{raf||(raf=requestAnimationFrame(tick))};
addEventListener('scroll',go,{passive:true});
if(matchMedia('(hover:hover)').matches)h.addEventListener('pointermove',e=>{const r=h.getBoundingClientRect();tx=(e.clientX-r.left)/r.width*2-1;ty=(e.clientY-r.top)/r.height*2-1;go()});
h.addEventListener('pointerleave',()=>{tx=ty=0;go()});go()})();
