(() => {
  const $ = (s,root=document)=>root.querySelector(s);
  const all = (s,root=document)=>Array.from(root.querySelectorAll(s));
  const byKey = key=>productIndex.find(p=>p.key===key);
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const el=(tag,cls,text)=>{
    const n=document.createElement(tag);n.className=cls||'';
    if(text!=null)n.textContent=text;
    return n;
  };
  function btn(label,fn,cls='tool'){
    const b=el('button',cls,label); b.type='button';b.onclick=fn;return b;
  }
  function link(label,url,cls='linkarrow'){
    const a=el('a',cls,label);a.href=url;return a;
  }
  function photo(p,i=1){
    const img=el('img');img.alt=p.name+' · studio illustration';img.src='studio/'+p.key+'-'+i+'.webp';return img;
  }
  function read(key){
    try {return JSON.parse(localStorage.getItem('is-'+key)||'[]').filter(byKey);} catch{return [];}
  }
  function save(key,value){try{localStorage.setItem('is-'+key,JSON.stringify(value));}catch{}}
  // Eid Al Etihad, using UAE local time.
  const day=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dubai',day:'2-digit',month:'2-digit'}).format(new Date());
  if(day==='02/12' && $('.heroInner .label a'))$('.heroInner .label a').append(' · '+tr('Eid Al Etihad'));
  const grid=$('.fullcatalogue'), gallery=$('.multi');
  const hf=$('.hf-page #range .sv-grid');
  const turnaround=$('.turnaround');
  if(!grid&&!gallery&&!hf&&!turnaround)return;
  const current=gallery && byKey(gallery.dataset.key);
  const modal=el('dialog','inspector');modal.setAttribute('aria-labelledby','tool-title');document.body.append(modal);
  const notice=el('div','notice');notice.setAttribute('role','status');document.body.append(notice);
  let timer;
  function inform(text){notice.textContent=text;clearTimeout(timer);timer=setTimeout(()=>notice.textContent='',3700);}
  function panel(title){
    const head=el('div','toolhead'),h=el('h2','',title);h.id='tool-title';
    const x=btn('×',()=>modal.close(),'dismiss');x.setAttribute('aria-label','Close');
    head.append(h,x);modal.replaceChildren(head);
    if(!modal.open)modal.showModal();modal.scrollTop=0;x.focus();return modal;
  }
  modal.addEventListener('click',e=>{if(e.target===modal){
    const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
  }});
  const facts=p=>p.facts.length?p.facts:p.ask.map((item,i)=>['Specify '+(i+1),item]);
  function spec(p){
    const dl=el('dl','summary-facts');
    for(const [term,value] of facts(p))dl.append(el('dt','',term),el('dd','',value));
    return dl;
  }
  let chosen=read('compare').slice(0,3);
  const compareButton=btn('',()=>comparison(),'tool compare-open');
  function update(){
    compareButton.textContent='Compare ('+chosen.length+'/3)';
    all('[data-pick]').forEach(b=>{
      const selected=chosen.includes(b.dataset.pick);
      b.setAttribute('aria-pressed',String(selected));b.textContent=selected?'✓ Selected':'+ Compare';
    });
    save('compare',chosen);
  }
  function pick(p){
    const b=btn('',()=>{
      if(chosen.includes(p.key))chosen=chosen.filter(k=>k!==p.key);
      else if(chosen.length<3)chosen.push(p.key);
      else {comparison('Remove a range to select another.');return;}
      update();
      if(chosen.length>=2&&!modal.open)inform('Select Compare to view your ranges side by side.');
    });
    b.dataset.pick=p.key;b.setAttribute('aria-label','Compare '+p.name);return b;
  }
  function comparison(message){
    panel('Compare ranges');
    const bar=el('div','compare-add');
    const select=el('select');select.setAttribute('aria-label','Add a product range');
    select.add(new Option('Add a range…',''));
    productIndex.filter(p=>!chosen.includes(p.key)).forEach(p=>select.add(new Option(p.name,p.key)));
    select.disabled=chosen.length===3;
    select.onchange=()=>{if(select.value){chosen.push(select.value);update();comparison();}};
    bar.append(select,btn('Clear all',()=>{chosen=[];update();comparison();}));
    modal.append(bar,el('p','ex-note',message||'Select up to three ranges. Confirm suitability against your project specification.'));
    if(!chosen.length)return;
    const scroll=el('div','compare-scroll'),table=el('table','compare-table');
    scroll.tabIndex=0;const ps=chosen.map(byKey);
    function row(label,items){
      const tr=table.insertRow(),th=el('th','',label);th.scope='row';tr.append(th);
      items.forEach(value=>tr.insertCell().append(value||'—'));
    }
    row('Range',ps.map(p=>{
      const box=el('div');box.append(photo(p),link(p.name,p.key+'.html','range-link'),btn('Remove',()=>{chosen=chosen.filter(k=>k!==p.key);update();comparison();}));
      return box;
    }));
    row('Types',ps.map(p=>p.types.map(tr).join(isArabic?'، ':', ')||p.sub));
    for(const term of new Set(ps.flatMap(p=>facts(p).map(x=>x[0]))))row(term,ps.map(p=>facts(p).find(x=>x[0]===term)?.[1]));
    row('Materials & grades',ps.map(p=>{
      if(!p.rows.length)return 'Confirm against your material list';
      const box=el('div'),filter=el('select'),detail=el('p');
      filter.setAttribute('aria-label','Material specification for '+p.name);
      filter.add(new Option('All grades',''));
      p.rows.forEach((r,i)=>filter.add(new Option(tr(r).split(/ ASTM | ASME | · ASTM | · ASME /)[0].slice(0,42),String(i))));
      const open=link('View range',p.key+'.html','range-link');
      filter.onchange=()=>{
        const i=filter.value;
        detail.textContent=i===''?p.rows.map(tr).join('\n\n'):p.rows[+i];
        open.href=p.key+'.html'+(i===''?'':'?row='+i);
        open.textContent=i===''?'View range':'Use this specification';
      };
      filter.onchange();box.append(filter,open,detail);return box;
    }));
    if(ps.length>1){
      const rows=[...table.rows].slice(1);
      function mark(){
        for(const r of rows){
          const values=[...r.cells].slice(1).map(c=>c.textContent.trim());
          const differs=new Set(values).size>1;
          r.classList.toggle('ws-diff',differs);
          r.hidden=diff.getAttribute('aria-pressed')==='true'&&!differs;
        }
      }
      const diff=btn(isArabic?'الفروق فقط':'Differences only',()=>{
        diff.setAttribute('aria-pressed',String(diff.getAttribute('aria-pressed')!=='true'));mark();
      });
      diff.setAttribute('aria-pressed','false');bar.append(diff);
      table.addEventListener('change',mark);mark();
    }
    scroll.append(table);modal.append(scroll);
  }
  function quick(p){
    panel(p.name);
    const layout=el('div','quick-layout'),left=el('div','q-stage'),right=el('div','q-info'),img=photo(p);
    const controls=el('div','q-views');
    const viewCount=({pipes:5,valves:4,flanges:4,'butt-weld':4,bars:4,forged:5,blinds:4,strainers:4,gaskets:4,fasteners:4,compression:4,steel:4,demisters:4,exchanger:4,boiler:4})[p.key]||3;
    if(viewCount>3)left.classList.add('extended-views');
    for(let i=1;i<=viewCount;i++){
      const v=btn('0'+i,()=>{img.src=photo(p,i).src;all('button',controls).forEach(b=>b.setAttribute('aria-pressed',String(b===v)));});
      v.setAttribute('aria-label','View '+i);v.setAttribute('aria-pressed',String(i===1));controls.append(v);
    }
    left.append(img,controls);
    const actions=el('div','tools');
    actions.append(pick(p),btn('View comparison',()=>comparison()));
    right.append(el('p','',p.intro),spec(p),actions,link('Configure enquiry',p.key+'.html','button'),link('Full details',p.key+'.html'));
    layout.append(left,right);modal.append(layout);update();
  }
  function finder(){
    panel('Find a product');
    const box=el('div','find-box'),select=el('select'),input=el('input'),results=el('div','found');
    select.setAttribute('aria-label','What do you need to do?');
    const options=[['All applications',null],['Route or join a line','pipes butt-weld flanges forged compression fasteners gaskets insulation blinds'],['Control or filter flow','valves strainers mesh demisters'],['Transfer heat or cool equipment','boiler exchanger cooling'],['Fabricate or repair structures','steel bars mesh'],['Maintain plant equipment','forklift solar fire cooling']];
    options.forEach(([name],i)=>select.add(new Option(name,i)));
    input.type='search';input.placeholder='Optional grade, standard or product';input.setAttribute('aria-label',input.placeholder);
    const status=el('p','ex-note');status.setAttribute('role','status');
    function match(){
      results.replaceChildren();const keys=options[+select.value][1]?.split(' ');
      const terms=materialQuery(input.value).split(' ');
      productIndex.filter(p=>(!keys||keys.includes(p.key))&&terms.every(t=>normalizeQuery([p.name,p.sub,...p.rows,...p.types,p.intro].flatMap(v=>[v,tr(v)]).join(' ')).includes(t))).forEach(p=>{
        const b=btn(p.name,()=>quick(p),'found-item');b.prepend(photo(p));results.append(b);
      });
      status.textContent=results.childElementCount?results.childElementCount+' matching ranges':'No match. Try a broader term or select all applications.';
    }
    select.onchange=input.oninput=match;box.append(select,input,status,results);modal.append(box);match();
  }
  const tools=el('div','tools');
  tools.append(btn('Product finder',finder,'tool featured'),compareButton,btn('Bulk RFQ',()=>{$('.open-list').click();$('#paste-lines').open=true;$('#paste-lines textarea').focus();}));
  // Hover zoom on the product photos: off by default, the visitor's choice is remembered.
  if(hf)hf.before(tools);
  const catalogue=$('.catalogue');
  if(grid&&catalogue){
    let zoom=false;try{zoom=localStorage.getItem('is-hover-zoom')==='on'}catch{}
    const zt=el('button','tool zoom-toggle');zt.type='button';
    zt.innerHTML='<span>Hover zoom</span><i aria-hidden="true"></i>';
    const syncZoom=()=>{zt.setAttribute('aria-pressed',String(zoom));catalogue.classList.toggle('zoom-on',zoom)};
    zt.addEventListener('click',()=>{zoom=!zoom;try{localStorage.setItem('is-hover-zoom',zoom?'on':'off')}catch{};syncZoom()});
    tools.append(zt);syncZoom();
  }
  if(grid){
    $('.filters').after(tools);
    all('.pcard',grid).forEach(card=>{
      const p=byKey(card.getAttribute('href').split('.')[0]);
      const wrapper=el('article','range-card'),bar=el('div','card-tools');
      card.before(wrapper);wrapper.append(card,bar);
      bar.append(btn('Quick view',()=>quick(p)),pick(p));
      const sync=()=>wrapper.hidden=card.hidden;
      new MutationObserver(sync).observe(card,{attributeFilter:['hidden']});sync();
    });
    const field=$('#catalog-search'),filters=all('[data-filter]');
    const url=new URL(location.href);
    function remember(){
      const filter=filters.find(f=>f.getAttribute('aria-pressed')==='true')?.dataset.filter;
      const u=new URL(location.href);
      if(filter&&filter!=='all')u.searchParams.set('category',filter);else u.searchParams.delete('category');
      if(field.value)u.searchParams.set('find',field.value);else u.searchParams.delete('find');
      history.replaceState(history.state,'',u);
    }
    field.value=url.searchParams.get('find')||'';
    (filters.find(f=>f.dataset.filter===url.searchParams.get('category'))||filters[0]).click();
    field.addEventListener('input',remember);
    [...filters,$('#reset-search')].forEach(f=>f.addEventListener('click',remember));
    const list=el('datalist');list.id='grades';
    for(const option of [...productIndex.map(p=>tr(p.name)),'ASTM A106','316L','A335','A182','S32750'])list.append(new Option(option,option));
    field.setAttribute('list',list.id);field.after(list);
  }
  const recent=read('recent').filter(k=>k!==current?.key).slice(0,4);
  if(recent.length&&!hf&&!turnaround){
    const section=el('section','recent');section.append(el('h2','','Recently viewed'));
    const strip=el('div','recent-strip');
    recent.forEach(key=>{const p=byKey(key),b=btn(p.name,()=>quick(p),'found-item');b.prepend(photo(p));strip.append(b);});
    section.append(strip);$('main').append(section);
  }
  if(current){
    save('recent',[current.key,...recent]);
    const form=$('.config'),type=$('#type'),note=form.elements.note;
    const params=new URLSearchParams(location.search);
    if(params.get('spec'))note.value=params.get('spec').slice(0,300);
    function share(){
      const u=new URL(location.href);u.search='';
      if(isArabic)u.searchParams.set('lang','ar');if(type)u.searchParams.set('type',type.value);
      if(note.value.length>300){inform('Shorten your specification to 300 characters to share it.');return;}
      if(note.value)u.searchParams.set('spec',note.value);
      u.hash='configure';
      panel('Share this selection');
      const label=el('p','ex-note','The link includes the product, type and specification. Check for confidential details before sharing.');
      const field=el('input','share-url');field.readOnly=true;field.value=u.href;field.setAttribute('aria-label','Selection link');
      const copy=btn('Copy link',async()=>{field.select();try{await navigator.clipboard.writeText(u.href);copy.textContent='Copied ✓';}catch{copy.textContent='Select and copy the link above';}},'button');
      modal.append(label,field,copy);
    }
    function sheet(){
      const page=document.implementation.createHTMLDocument(current.name+' · Industrial Supplies');
      const style=el('style','', 'body{font:16px/1.55 Arial;color:#14213b;max-width:820px;margin:5% auto;padding:20px}dt{font-weight:bold}dd{margin:0 0 8px}li{margin-bottom:12px}h1{border-top:3px solid #ed7838;padding-top:16px}');
      page.head.prepend(Object.assign(document.createElement('meta'),{charset:'utf-8'}));page.head.append(style);
      const ul=el('ul');current.rows.forEach(row=>ul.append(el('li','',row)));
      page.body.append(el('p','','INDUSTRIAL SUPPLIES (FZE)  /  SHARJAH, UAE'),el('h1','',current.name),el('p','',current.intro),spec(current),ul,el('p','','Catalogue summary. Confirm dimensions, grades and availability against the project specification.'),el('p','','sales@industrialsupplies.ae · +971 6 557 9646'));
      if(isArabic){page.documentElement.dir='rtl';page.documentElement.lang='ar';page.title=tr(current.name)+' – إندستريال سبلايز';localize(page.body);}
      const url=URL.createObjectURL(new Blob(['<!doctype html>',page.documentElement.outerHTML],{type:'text/html;charset=utf-8'}));
      const a=link('',url);a.download=current.key+'-catalogue.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
    }
    tools.replaceChildren(pick(current),compareButton,btn('Share selection',share),btn('Download sheet',sheet));
    form.after(tools);
    const dock=el('div','quote-dock'),count=el('span','rfq-count',$('.rfq-count').textContent);
    const review=btn('RFQ list ',()=>$('.open-list').click(),'tool');review.append(count);
    dock.append(el('strong','',current.name),review,link('Configure','#configure','button'));document.body.append(dock);
    const syncDock=()=>{const r=form.getBoundingClientRect();dock.hidden=(r.top<innerHeight-60&&r.bottom>90)||$('footer').getBoundingClientRect().top<innerHeight;};
    addEventListener('scroll',syncDock,{passive:true});addEventListener('resize',syncDock);syncDock();
    const img=$('#portrait'),area=$('.photo');
    area.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse'||!gallery.classList.contains('enlarged')||reduce)return;
      const r=area.getBoundingClientRect();img.style.transformOrigin=((e.clientX-r.left)*100/r.width)+'% '+((e.clientY-r.top)*100/r.height)+'%';
    });
    area.addEventListener('pointerleave',()=>img.style.transformOrigin='center');
    const points={pipes:[46,77,'Pipe end','Include nominal size and wall thickness or schedule.'],flanges:[12,17,'Bolt pattern','Include the flange standard, nominal size and pressure class.'],valves:[17,13,'Handwheel','Specify the required operator and valve type.'],'butt-weld':[79,23,'Weld end','Specify the matching pipe schedule and diameter.'],forged:[34,62,'Connection','Specify threaded or socket-weld connections.'],steel:[63,59,'Plate edge','Include thickness, width and cut length.']};
    if(points[current.key]){
      const [x,y,title,text]=points[current.key],dot=btn('+',()=>{panel(title);modal.append(el('p','ex-note',text),btn('Enter specification',()=>{modal.close();note.focus();},'button'));},'point');
      dot.setAttribute('aria-label',title+' details');dot.style.left=x+'%';dot.style.top=y+'%';area.append(dot);
      const sync=()=>dot.hidden=gallery.classList.contains('enlarged')||$('[data-view="1"]').getAttribute('aria-pressed')!=='true';
      new MutationObserver(sync).observe(gallery,{subtree:true,attributeFilter:['class','aria-pressed']});
    }
  }
  update();
  const style=el('link');style.rel='stylesheet';style.href='workspace.css';document.head.append(style);
  import('./workspace.js').then(({mount})=>mount({turnaround,hf,grid,gallery,current,tools,quick,facts,byKey,panel,modal,update,pick}))
    .catch(err=>console.error('Product workspace',err));
})();
