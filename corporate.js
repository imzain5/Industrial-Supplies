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
    const step = () => track.querySelector('.pcase').getBoundingClientRect().width + 16;
    $$('[data-dir]', rail).forEach(b => b.addEventListener('click', () => track.scrollBy({left: step() * +b.dataset.dir, behavior: reduced ? 'auto' : 'smooth'})));
    const sync = () => { const max = track.scrollWidth - track.clientWidth; bar.style.width = (20 + 80 * (max ? track.scrollLeft / max : 1)) + '%'; };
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
      tr.dataset.country = country;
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
        const show = (active === 'All' || tr.dataset.country === active) && (!q || tr.textContent.toLowerCase().includes(q));
        tr.hidden = !show; if (show) n++;
      });
      count.textContent = n + ' of ' + data.length + ' projects';
    };
    search.addEventListener('input', run); run();
  }

  // Careers: department filter.
  const jobChips = $('#job-chips');
  if (jobChips) {
    const jobs = $$('.job');
    const depts = ['All', ...new Set(jobs.map(j => j.dataset.dept))];
    depts.forEach(d => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = d; b.setAttribute('aria-pressed', String(d === 'All'));
      b.addEventListener('click', () => {
        $$('button', jobChips).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        jobs.forEach(j => j.hidden = !(d === 'All' || j.dataset.dept === d));
      });
      jobChips.append(b);
    });
  }

  // Contact form: compose an email draft (no server needed).
  const form = $('#contact-form');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(form);
    const to = f.get('topic') === 'Careers' ? 'careers@industrialsupplies.ae' : 'sales@industrialsupplies.ae';
    const body = `Name: ${f.get('name')}\nCompany: ${f.get('company')}\nPhone: ${f.get('phone')}\n\n${f.get('message')}`;
    location.href = `mailto:${to}?subject=${encodeURIComponent(f.get('topic') + ' enquiry from ' + f.get('name'))}&body=${encodeURIComponent(body)}`;
  });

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
