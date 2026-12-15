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
  const normalized=normalizeQuery(raw)
    .replace(/\bss\s*(?=\d{3})/g,'stainless ')
    .replace(/\b(?:wnrf|wn)\b/g,'weld neck').replace(/\bbw\b/g,'butt weld')
    .replace(/\b(?:gr|grade)\.?(?=\d)/g,'gr ')
    .replace(/\buns\s+(?=[a-z]\d{5})/g,'')
    .replace(/\b(?:s31803|s32205)\s*\/\s*s32205/g,'s32205')
    .replace(/([٠-٩])/g,c=>String(c.charCodeAt(0)-1632));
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
  const synonyms = new Map(Object.entries({ss:'stainless',cs:'carbon',sw:'socket',npt:'threaded',2205:'s31803',2507:'s32750'}));
  const indexed = cards.map(card => normalizeQuery(card.textContent + ' ' + card.dataset.search + ' ' + (isArabic ? productIndexForCard(card) : '')));
  let category = 'all';
  function refresh() {
    const terms = materialQuery(catalogSearch.value).split(' ').filter(Boolean);
    let count = 0;
    cards.forEach((card, index) => {
      const matches = (category === 'all' || card.dataset.group === category) && terms.every(term => indexed[index].includes(term) ||
        (synonyms.has(term) && indexed[index].includes(synonyms.get(term))));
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

// The shared product index loads after this file.
document.addEventListener('DOMContentLoaded', () => {
  const say = (en, ar) => isArabic ? ar : en;
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    n.className = cls;
    if (text) n.textContent = text;
    if (tag === 'button') n.type = 'button';
    return n;
  };
  const link = (href, text, cls = '') => {
    const n = make('a', cls, text);
    n.href = href;
    return n;
  };
  const ranges = new Map(productIndex.map(p => [p.key, tr(p.name)]));
  const catalogue = 'collection.html';
  const allLabel = say('All 21 product ranges', 'جميع فئات المنتجات الـ٢١');
  const drawMenu = () => {
    const mast = document.querySelector('header .brand')?.parentElement;
    if (!mast || !('showPopover' in HTMLElement.prototype)) return;
    const panel = make('div','range-menu');
    panel.id = 'range-menu';
    panel.setAttribute('popover','auto');
    panel.setAttribute('role','navigation');
    panel.setAttribute('aria-label', tr('Products'));
    const top = make('div','rm-top');
    const dismiss = make('button','rm-close','×');
    dismiss.setAttribute('aria-label', tr('Close'));
    top.append(link(catalogue, allLabel + (isArabic ? ' ←' : ' →')), dismiss);
    const layout = make('div','rm-layout');
    const art = make('div','rm-photo');
    const picture = make('img','');
    picture.alt = '';
    art.append(picture);
    const preview = key => {
      if (picture.dataset.key === key || matchMedia('(max-width:1100px)').matches) return;
      picture.dataset.key = key;
      picture.src = 'studio/' + key + '-1.webp';
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        picture.animate([{opacity:.45,transform:'scale(1.04)'},{opacity:1,transform:'scale(1)'}],{duration:250});
    };
    const groups = [
      [say('Piping & flow','الأنابيب والتحكم بالتدفق'), 'pipes butt-weld flanges forged valves compression strainers'],
      [say('Materials & sealing','المواد وموانع التسرب'), 'steel bars fasteners gaskets insulation blinds mesh'],
      [say('Plant equipment','معدات المنشآت'), 'boiler exchanger demisters fire cooling solar forklift']
    ];
    for (const [name,keys] of groups) {
      const group = make('div','rm-group');
      group.append(make('b','',name));
      for (const key of keys.split(' ')) {
        const item = link(key+'.html',ranges.get(key));
        item.onpointerenter = item.onfocus = () => preview(key);
        group.append(item);
      }
      layout.append(group);
    }
    layout.append(art);
    const foot = make('div','rm-foot');
    foot.append(link('index.html#engineering',tr('Engineering Studio')),
      link('shutdowns.html',tr('Shutdowns and turnarounds')),
      link('hf-alkylation.html',tr('HF alkylation service')));
    panel.append(top,layout,foot);
    document.body.append(panel);
    let opener, timer;
    const close = () => {clearTimeout(timer); panel.hidePopover();};
    const focusBack = () => {close(); opener?.focus();};
    dismiss.onclick = focusBack;
    panel.addEventListener('click',e => {if (e.target.closest('a')) {close();closeMenu();}});
    const triggers = [];
    for (const anchor of mast.querySelectorAll('nav a[href^="collection.html"]')) {
      const mobile = !!anchor.closest('.mobileNav');
      const wrap = make('div','rm-trigger');
      const toggle = make('button','rm-down');
      toggle.setAttribute('aria-label',say('Browse product categories','تصفح فئات المنتجات'));
      toggle.setAttribute('aria-controls',panel.id);
      toggle.setAttribute('aria-expanded','false');
      triggers.push(toggle);
      anchor.replaceWith(wrap);
      wrap.append(anchor,toggle);
      const open = focus => {
        clearTimeout(timer);
        opener = toggle;
        if (!panel.matches(':popover-open')) {
          panel.style.top = mast.getBoundingClientRect().bottom+'px';
          panel.showPopover({source:toggle});
          panel.scrollTop = 0;
          if (!mobile) preview('valves');
        }
        if (focus) top.firstChild.focus();
      };
      toggle.onclick = e => {
        e.stopPropagation();
        if (panel.matches(':popover-open')) close(); else open(true);
      };
      anchor.onkeydown = e => {if (e.key === 'ArrowDown') {e.preventDefault();open(true);}};
      if (!mobile) {
        wrap.onpointerenter = e => {
          if (e.pointerType === 'mouse') {clearTimeout(timer);timer = setTimeout(()=>open(false),140);}
        };
        wrap.onpointerleave = () => {clearTimeout(timer);timer = setTimeout(close,250);};
      }
    }
    panel.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      if (e.shiftKey && e.target === top.firstChild) {e.preventDefault();focusBack();}
      if (!e.shiftKey && e.target === foot.lastChild) {e.preventDefault();focusBack();}
    });
    panel.onpointerenter = () => clearTimeout(timer);
    panel.onpointerleave = e => {
      if (e.pointerType === 'mouse' && !panel.contains(document.activeElement)) timer = setTimeout(close,300);
    };
    panel.addEventListener('toggle', () => {
      const active = panel.matches(':popover-open');
      triggers.forEach(b => b.setAttribute('aria-expanded',String(active && b===opener)));
      mast.classList.toggle('range-open',active);
    });
    document.addEventListener('focusin',e=>{
      if (panel.matches(':popover-open') && !panel.contains(e.target) && !e.target.closest('.rm-trigger')) close();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && panel.matches(':popover-open')) {
        e.preventDefault();e.stopPropagation();focusBack();
      }
    },true);
    const breakpoint = matchMedia('(max-width:1100px)');
    breakpoint.addEventListener('change', () => {close();closeMenu();});
  };
  drawMenu();

  const home = document.querySelector('.home-flow');
  if (!home) return;
  const grid = home.querySelector('#materials .productgrid');
  const cards = [...grid.querySelectorAll('.pcard')];
  const viewer = make('section','material-closeup');
  const heading = make('h2','',say('Materials up close','المواد عن قرب'));
  heading.id = 'closeup-title';
  viewer.setAttribute('aria-labelledby', heading.id);
  viewer.append(heading, make('p','',say('Select a product to inspect its finish, edges and machining.',
    'اختر منتجًا لمعاينة سطحه وحوافه وتفاصيل تصنيعه.')));
  // Keep the floating chat shortcut clear of the product controls.
  const chat = document.querySelector('.wa-float');
  if (chat && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      chat.classList.toggle('over-selector', entry.isIntersecting);
    }, {rootMargin:'-10% 0px 0px'}).observe(viewer);
  }
  const showcase = make('div','range-studio');
  const controls = make('div','rs-controls');
  const frame = make('div','rs-frame');
  const open = link('', '', 'rs-open');
  const photo = make('img','rs-photo');
  photo.loading = 'lazy';
  photo.alt = '';
  const title = make('span','rs-title');
  title.setAttribute('aria-live','polite');
  const corner = make('span','rs-arrow',isArabic?'↖':'↗');
  corner.setAttribute('aria-hidden','true');
  open.append(photo,title,corner);
  const swap = make('button','rs-swap');
  const counter = make('span','rs-counter');
  counter.dir = 'ltr';
  frame.append(open,counter,swap);
  let current = 0, detail = false;
  const render = () => {
    const card = cards[current];
    const name = card.querySelector('h3').textContent;
    open.href = card.href;
    title.textContent = name;
    counter.textContent = '0'+(current+1)+'  /  0'+cards.length;
    const key = card.getAttribute('href').split('.')[0];
    photo.src = 'studio/'+key+'-'+(detail ? 3 : 1)+'.webp';
    swap.textContent = detail ? say('−  Full view','−  عرض كامل') : say('+  Detail','+  التفاصيل');
    swap.setAttribute('aria-pressed',String(detail));
    [...controls.children].forEach((n,i)=>n.setAttribute('aria-pressed',String(i===current)));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      photo.animate([{opacity:.3,transform:'scale(1.055)'},{opacity:1,transform:'scale(1)'}],{duration:380,easing:'ease-out'});
  };
  cards.forEach((card,i)=>{
    const b = make('button','rs-choice');
    b.append(make('small','','0'+(i+1)),make('span','',card.querySelector('h3').textContent),make('i','',isArabic?'←':'→'));
    b.onclick = () => {current=i;detail=false;render();};
    controls.append(b);
  });
  swap.onclick = () => {detail=!detail;render();};
  showcase.append(controls,frame);
  viewer.append(showcase);
  grid.closest("#materials").after(viewer);
  render();
  const wall = home.querySelector('.pt-grid');
  const more = make('button','partner-more');
  wall.id = 'partner-grid';
  more.setAttribute('aria-controls',wall.id);
  const collapse = folded => {
    wall.classList.toggle('folded',folded);
    more.setAttribute('aria-expanded',String(!folded));
    more.textContent = folded ? say('Show all partners  +','عرض جميع الشركاء  +') : say('Show fewer  −','عرض أقل  −');
  };
  more.onclick = () => {
    const wasOpen = !wall.classList.contains('folded');
    collapse(wasOpen);
    if (wasOpen) wall.closest('.pt-board').scrollIntoView({block:'start'});
  };
  home.querySelector('.pt-tabs').addEventListener('click', e => {
    if (e.target.closest('button')) collapse(false);
  });
  wall.after(more);
  collapse(false);
});

// Preview identity and shortcuts. Each branch loads only its own design.
;(()=>{
 const number='04',name='Industrial Titanium',slug='industrial-titanium';
 const html=document.documentElement,ar=html.lang==='ar',t=(a,b)=>ar?b:a;
 html.dataset.concept=number;
 const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href='concept.css';document.head.append(sheet);
 const make=(tag,cls,text='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el};
 const bar=make('div','design-bar'),badge=make('b','design-name','Preview '+number+'  /  '+name);
 badge.dir='ltr';badge.dataset.original='';
 const shortcuts=make('div','design-shortcuts');
 bar.append(badge,shortcuts);
 const route=file=>file+'.html?preview='+number+'-'+slug+(ar?'&lang=ar':'');
 function link(root,href,title){
   const a=make('a','',title);a.href=href;root.append(a);return a;
 }
 link(shortcuts,route('index'),t('Home','الرئيسية'));
 link(shortcuts,route('collection'),t('Catalogue','الكتالوج'));
 link(shortcuts,route('pipes'),t('Pipes','الأنابيب'));
 const quote=make('button','',t('RFQ','طلب سعر'));quote.type='button';quote.onclick=()=>document.querySelector('header .open-list')?.click();shortcuts.append(quote);
 const language=link(shortcuts,'index.html?lang='+(ar?'en':'ar')+'&preview='+number+'-'+slug,ar?'EN':'العربية');
 language.lang=ar?'en':'ar';
 document.body.append(bar);
 const headline=document.querySelector('.heroInner h1'),hero=document.querySelector('.hero');
 const phrases={
  '01':[t('Industrial supply.','توريدات صناعية.'),t('Since 1993.','منذ 1993.')],
  '02':[t('From the Emirates.','من الإمارات.'),t('Since 1993.','منذ 1993.')],
  '03':[t('Piping and alloys','أنابيب وسبائك'),t('for energy.','لقطاع الطاقة.')],
  '04':[t('Industrial','توريدات'),t('supply.','صناعية.')]
 };
 if(headline){
   const [first,second]=phrases[number];
   headline.replaceChildren(first,document.createElement('br'),make('em','',second));
   const copy=document.querySelector('.heroInner'),proof=copy.querySelector('.heroPill');
   const block=make('div','design-feature');
   if(number==='01'){
     const list=make('div','design-links');
     list.append(make('small','',t('Specialist supply','توريدات متخصصة')));
     for(const [path,label] of [['pipes',t('Pipes & tubes','الأنابيب والمواسير')],['flanges',t('Industrial flanges','الفلنجات الصناعية')],['valves',t('Industrial valves','الصمامات الصناعية')]]){
       const a=link(list,route(path),label);a.append(make('span','','↗'));
     }
     block.append(list);hero.append(block);
   }
   if(number==='02'){
     proof.before(copy.querySelector('.label'));copy.append(proof);
   }
   if(number==='03'){
     const search=make('button','design-search',t('Search by product, grade or standard','ابحث عن منتج أو درجة أو مواصفة'));
     search.type='button';search.onclick=()=>document.querySelector('header .open-search').click();
     search.append(make('span','','↗'));copy.querySelector('.lead').after(search);
     block.append(proof);hero.append(block);
   }
   if(number==='04'){
     const summary=make('div','design-spec');
     summary.append(copy.querySelector('.lead'),copy.querySelector('.heroCtas'));
     copy.append(summary);
   }
 }
 const campaign=document.querySelector('.campaign-copy');
 if(campaign&&number!=='02'){
   const direct=make('div','design-index');
   for(const [id,label] of [['pipes',t('Pipes','أنابيب')],['valves',t('Valves','صمامات')],['flanges',t('Flanges','فلنجات')]]){
     const a=link(direct,route(id),label);a.append(make('span','','↗'));
   }
   campaign.append(direct);
 }
 const tag=()=>{document.title='['+number+' · '+name+'] '+document.title};
 document.addEventListener('DOMContentLoaded',()=>{
   tag();
   const modal=document.querySelector('#rfq-panel .rfq-side-top');
   if(modal){const mini=badge.cloneNode(true);mini.className='design-mini';modal.before(mini)}
   const grid=document.querySelector('.fullcatalogue');
   if(grid){
     [...grid.querySelectorAll('.range-card')].forEach((row,i)=>{
       const tile=row.querySelector('.stage');
       if(!tile)return;
       if(number==='04'||number==='01')tile.append(make('small','design-id',(number==='04'?'IS / ':'')+String(i+1).padStart(2,'0')));
       if(number==='02'||number==='03'){
         const bar=row.querySelector('.card-tools'),more=make('button','design-more',t('More tools +','أدوات إضافية +'));
         more.type='button';more.setAttribute('aria-expanded','false');
         more.onclick=()=>{const on=row.classList.toggle('tools-open');more.setAttribute('aria-expanded',String(on));more.textContent=on?t('Fewer tools −','إخفاء الأدوات −'):t('More tools +','أدوات إضافية +')};
         bar.append(more);
       }
     });
   }
 });
})();
