const menu = document.querySelector('.menu');
const mobileNav = document.querySelector('.mobileNav');
function closeMenu() {
  mobileNav.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
}
menu.onclick = () => menu.setAttribute('aria-expanded', String(mobileNav.classList.toggle('open')));
mobileNav.addEventListener('click', closeMenu);
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
const video = document.querySelector('video');
if (video) {
  const play = document.querySelector('#play');
  function sync() {
    play.textContent = video.paused ? '▶' : 'Ⅱ';
    play.setAttribute('aria-label', video.paused ? 'Play film' : 'Pause film');
  }
  play.onclick = () => video.paused ? video.play().catch(sync) : video.pause();
  video.onplay = video.onpause = sync;
  video.ontimeupdate = () => {
    document.querySelector('.track i').style.width = (video.currentTime / video.duration * 100) + '%';
  };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) video.play().catch(sync);
}
const gallery = document.querySelector('.multi');
if (gallery) {
  const portrait = gallery.querySelector('#portrait');
  const zoom = gallery.querySelector('.zoom');
  const views = [...gallery.querySelectorAll('[data-view]')];
  let current = 0;
  function setZoom(active) {
    gallery.classList.toggle('enlarged', active);
    zoom.setAttribute('aria-pressed', String(active));
    zoom.setAttribute('aria-label', active ? 'Show complete product' : 'Enlarge product detail');
    zoom.textContent = active ? '−' : '＋';
  }
  function selectView(index) {
    current = (index + views.length) % views.length;
    views.forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
    setZoom(false);
    gallery.querySelector(".gallery-counter").textContent = "0" + (current + 1) + " / " + String(views.length).padStart(2,"0");
    portrait.src = views[current].querySelector('img').src;
    portrait.alt = document.querySelector('h1').textContent.replace(/\.$/,'') + ', studio view ' + (current + 1);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      portrait.animate([{opacity: .4}, {opacity: 1}], {duration: 300});
    }
  }
  gallery.querySelectorAll('.gallery-step button').forEach((button,i) => button.addEventListener('click', () => selectView(current + (i ? 1 : -1))));
  views.forEach((button, index) => button.addEventListener('click', () => selectView(index)));
  gallery.querySelector('.views').addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    selectView(current + (event.key === 'ArrowRight' ? 1 : -1));
    views[current].focus();
  });
  zoom.addEventListener('click', () => setZoom(!gallery.classList.contains('enlarged')));
  let startX, startY;
  const surface = gallery.querySelector('.photo');
  surface.addEventListener('touchstart', e => {
    startX = e.changedTouches[0].clientX;
    startY = e.changedTouches[0].clientY;
  }, {passive:true});
  surface.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) selectView(current + (dx < 0 ? 1 : -1));
  }, {passive:true});
}
const filters = [...document.querySelectorAll('[data-filter]')];
const catalogSearch = document.querySelector('#catalog-search');
function normalizeQuery(value) {
  return value.toLowerCase().replace(/[\u064b-\u065f\u0670]/g,'').replace(/[إأآ]/g,'ا').replace(/\bpiping\b/g,'pipe').replace(/[‐‑–—-]/g,' ')
    .replace(/\b([abfpst])\s+(?=\d)/g,'$1').replace(/\bgrade\b/g,'gr')
    .replace(/\b(asm[e]|astm|api)(?=[a-z0-9])/g,'$1 ').replace(/\s+/g,' ').trim();
}
// Match the family first. A size or schedule is an enquiry detail, never proof of stock.
function materialQuery(raw) {
  const normalized=normalizeQuery(raw).replace(/([٠-٩])/g,c=>String(c.charCodeAt(0)-1632));
  const base=normalized.replace(/\b(?:sch(?:edule)?\.?|dn|nps)\s*\d+(?:[./]\d+)?s?\b/g,' ')
    .replace(/\d+(?:[./]\d+)?\s*(?:inches\b|inch\b|in\b|["″]|بوصة|بوصات)/g,' ')
    .replace(/\bgr\.\s*/g,'gr ').replace(/\s+/g,' ').trim();
  return base && /[a-zء-ي]/i.test(base)?base:normalized;
}
function productIndexForCard(card) {
  return card.dataset.search.split(/\. /).map(tr).join(' ');
}
if (catalogSearch) {
  const cards = [...document.querySelectorAll('.fullcatalogue .pcard')];
  const indexed = cards.map(card => normalizeQuery(card.textContent + ' ' + card.dataset.search + ' ' + (isArabic ? productIndexForCard(card) : '')));
  let category = 'all';
  function refresh() {
    const terms = materialQuery(catalogSearch.value).split(' ').filter(Boolean);
    let count = 0;
    cards.forEach((card, index) => {
      const matches = (category === 'all' || card.dataset.group === category) && terms.every(term => indexed[index].includes(term));
      card.hidden = !matches;
      if (matches) count++;
    });
    document.querySelector('#range-status').textContent = count + (count === 1 ? ' range' : ' ranges');
    document.querySelector('.empty-search').hidden = count !== 0;
    filters.forEach(item => item.setAttribute('aria-pressed', String(category === item.dataset.filter)));
  }
  filters.forEach(button => button.addEventListener('click', () => { category = button.dataset.filter; refresh(); }));
  catalogSearch.addEventListener('input', refresh);
  document.querySelector('#reset-search').addEventListener('click', () => {
    catalogSearch.value = '';
    category = 'all';
    refresh();
    catalogSearch.focus();
  });
}
const gradeSearch = document.querySelector('#grade-search');
if (gradeSearch) {
  const rows = [...document.querySelectorAll('.specs tbody tr')];
  gradeSearch.addEventListener('input', () => {
    const terms = normalizeQuery(gradeSearch.value).split(' ').filter(Boolean);
    rows.forEach(row => { row.hidden = !terms.every(term => normalizeQuery(row.textContent).includes(term)); });
    const count = rows.filter(row => !row.hidden).length;
    document.querySelector('#grade-status').textContent = terms.length ? count + ' matching material rows' : '';
  });
  document.querySelector('.sheet-print').addEventListener('click', () => window.print());
}
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.animate([{transform:'translateY(14px)',opacity:.65},{transform:'none',opacity:1}],{duration:520,easing:'ease-out'});
        observer.unobserve(entry.target);
      }
    });
  });
  document.querySelectorAll('.pcard,.editorial h2,.projectrow').forEach(node => observer.observe(node));
}
const brandBand = document.querySelector('.brandband');
if (brandBand) {
  const button = brandBand.querySelector('.brandpause');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function setSlidesPaused(paused) {
    brandBand.classList.toggle('paused', paused);
    button.setAttribute('aria-pressed', String(paused));
    button.textContent = paused ? 'Play slides' : 'Pause slides';
  }
  setSlidesPaused(motion.matches);
  motion.addEventListener('change', event => setSlidesPaused(event.matches));
  button.addEventListener('click', () => setSlidesPaused(!brandBand.classList.contains('paused')));
}
