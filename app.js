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

// Amethyst preview. Keep the current catalogue, film, service pages and RFQ flow.
;(()=>{
  const html=document.documentElement,ar=html.lang==='ar',t=(en,arabic)=>ar?arabic:en;
  html.classList.add('amethyst');
  if(!document.querySelector('link[href="amethyst.css"]')){
    const style=document.createElement('link');style.rel='stylesheet';style.href='amethyst.css';document.head.append(style);
  }
  const el=(name,cls='',text='')=>{const n=document.createElement(name);n.className=cls;n.textContent=text;return n};
  const path=(page,hash='')=>page+'.html'+(ar?'?lang=ar':'')+hash;
  const link=(parent,href,label)=>{const a=el('a','',label);a.href=href;parent.append(a);return a};
  const icons={
    find:'M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 1 1 0 15ZM16 16l5 5',
    studio:'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5M12 12v10',
    rfq:'M6 3h9l4 4v14H5V3h1Zm8 0v5h5M9 12h6m-6 4h4',
    arrow:'M4 12h16m-6-6 6 6-6 6',
    compass:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm4 6-2.5 5.5L8 16l2.5-5.5L16 8Z'
  };
  function icon(id){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    const line=document.createElementNS(svg.namespaceURI,'path');line.setAttribute('d',icons[id]);svg.append(line);return svg;
  }
  const titles=[t('Find materials','البحث عن المواد'),t('Engineering Studio','الاستوديو الهندسي'),t('My enquiry','طلب التسعير')];
  const hero=document.querySelector('.home-flow .hero'),campaign=document.querySelector('.campaign');
  function silk(target){
    const silk=el('div','am-silk');
    silk.setAttribute('aria-hidden','true');
    silk.innerHTML='<svg viewBox="0 0 920 800" preserveAspectRatio="none"><defs><linearGradient id="am-light" x1="0%" y1="90%" x2="100%" y2="12%"><stop stop-color="#271252" stop-opacity="0"/><stop offset=".52" stop-color="#8b63eb" stop-opacity=".53"/><stop offset="1" stop-color="#efdfff" stop-opacity=".84"/></linearGradient><linearGradient id="am-dark" x1="0%" y1="100%" x2="85%" y2="10%"><stop stop-color="#130633" stop-opacity="0"/><stop offset=".75" stop-color="#482181" stop-opacity=".54"/><stop offset="1" stop-color="#220d54" stop-opacity=".12"/></linearGradient></defs><path fill="url(#am-light)" d="M-20 800C470 650 710 520 955 -60L955 325C700 605 475 715 -20 800Z"/><path fill="url(#am-dark)" d="M-20 800C540 674 655 437 955 223V800Z"/><path fill="url(#am-light)" opacity=".53" d="M95 810C712 615 810 410 947 45V190C811 422 661 664 95 810Z"/><path fill="none" stroke="url(#am-light)" stroke-width="1.4" d="M0 800C497 663 742 489 950 28"/></svg>';
    target.append(silk);
  }
  if(hero){
    silk(hero);
    const inner=hero.querySelector('.heroInner'),proof=inner.querySelector('.heroPill'),film=hero.querySelector('.filmbar');
    const consoleBox=el('section','am-desk'),tabs=el('div','am-tabs'),body=el('div','am-body');
    consoleBox.id='material-desk';consoleBox.setAttribute('aria-label',t('Material services','خدمات المواد'));
    hero.after(consoleBox);consoleBox.append(tabs,body);
    const panels=titles.map(()=>el('div','am-pane'));
    const choices=titles.map((name,i)=>{
      const b=el('button','am-tab',name);b.type='button';b.prepend(icon(['find','studio','rfq'][i]));
      b.setAttribute('aria-controls','desk-'+i);panels[i].id='desk-'+i;
      b.onclick=()=>show(i);tabs.append(b);body.append(panels[i]);return b;
    });
    choices[2].append(el('span','rfq-count','0'));
    function show(i){
      panels.forEach((panel,j)=>{panel.hidden=i!==j;choices[j].setAttribute('aria-pressed',String(i===j))});
    }
    show(0);
    const region=link(tabs,'#footprint',t('Explore our network','استكشف شبكتنا'));region.prepend(icon('compass'));
    const form=el('form','am-finder');
    const query=el('input'),family=el('select'),submit=el('button','am-submit',t('Search products','بحث عن المنتجات'));
    query.type='search';query.placeholder=t('Product, grade or standard','المنتج أو الدرجة أو المواصفة');
    query.autocomplete='off';query.maxLength=140;
    [t('All 21 ranges','جميع الفئات الـ21'),t('Piping & connections','الأنابيب والوصلات'),t('Process materials','مواد العمليات'),t('Plant equipment','معدات المصانع')].forEach((s,i)=>family.add(new Option(s,String(i-1))));
    const inputLabel=el('label','',t('What do you need?','ما الذي تحتاجه؟')),selectLabel=el('label','',t('Product category','فئة المنتج'));
    inputLabel.append(query);selectLabel.append(family);submit.append(icon('arrow'));form.append(inputLabel,selectLabel,submit);panels[0].append(form);
    form.onsubmit=e=>{
      e.preventDefault();
      const url=new URL(path('collection','#browse'),location.href);
      if(query.value.trim())url.searchParams.set('find',query.value.trim());
      if(family.value!=='-1')url.searchParams.set('category',family.value);
      location.assign(url);
    };
    const studios=el('div','am-models');panels[1].append(studios);
    for(const [key,name,hash] of [['pipes',t('Pipes & tubes','الأنابيب والمواسير'),'studio'],['flanges',t('Flanges','الفلنجات'),'dimensions'],['valves',t('Valves','الصمامات'),'dimensions'],['bars',t('Round bars','القضبان المستديرة'),'sizes']]){
      const a=link(studios,path(key,'#'+hash),name);const im=el('img');im.alt='';im.src='studio/'+key+'-1.webp';im.loading='lazy';a.prepend(im);a.append(icon('arrow'));
    }
    const draft=el('div','am-request'),caption=el('div');
    caption.append(el('strong','',t('Ready for a quotation?','هل أنت جاهز لطلب عرض سعر؟')),el('span','',t('Review your list, import an Excel file or attach a specification.','راجع قائمتك أو استورد ملف إكسل أو أرفق المواصفات.')));
    const open=el('button','am-submit',t('Open enquiry','فتح الطلب'));open.type='button';open.append(icon('arrow'));
    open.onclick=()=>document.querySelector('header .open-list').click();
    draft.append(caption,open);panels[2].append(draft);
    film.append(proof);
    const explore=inner.querySelector('.heroCtas a');explore.append(icon('arrow'));
  }
  if(campaign)silk(campaign);
  document.addEventListener('DOMContentLoaded',()=>{
    document.title='Amethyst · '+document.title;
    const first=document.querySelector('#materials .secHead');
    if(first){
      const jump=link(first,path('collection','#browse'),t('Browse by specification','تصفّح حسب المواصفات'));jump.className='am-spec';jump.append(icon('arrow'));
    }
  });
})();
