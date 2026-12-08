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
      });
      count.textContent = n + ' of ' + data.length + ' projects';
    };
    search.addEventListener('input', run); run();
  }

  const filters = $('#job-chips');
  if (filters) {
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
