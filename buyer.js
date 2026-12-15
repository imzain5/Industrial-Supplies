(() => {
  // Shared across all pages, including the product catalogue.
  document.body.insertAdjacentHTML("beforeend", `<dialog id="search-panel" class="sx" aria-labelledby="search-title"><div class="sx-head"><div class="panel-heading"><div><p class="sx-kicker">Catalogue · 21 ranges</p><h2 id="search-title">Find a product.</h2></div><button type="button" class="dismiss" aria-label="Close search">×</button></div><label for="global-query" class="sx-label">Search by product, type, standard or grade</label><div class="sx-field"><i class="sx-beam" aria-hidden="true"></i><span class="sx-ico" aria-hidden="true"><i class="s1"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7.5"/><path d="M21 21l-4.6-4.6"/></svg></i><i class="s2"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></i></span><input id="global-query" type="search" autocomplete="off" spellcheck="false" placeholder="Try blind flange, A335 or S32760"><kbd class="sx-k">Esc</kbd></div><div class="sx-filters" role="group" aria-label="Filter by material"></div><p id="search-status" role="status"></p></div><div class="sx-body"><div class="sx-list"><div class="sx-hint"></div><div id="search-hits"></div><div class="sx-actions"></div></div><aside class="sx-preview"></aside></div><div class="sx-idle"></div><footer class="sx-foot"><span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span><span><kbd>↵</kbd> Open</span><span><kbd>Esc</kbd> Close</span><span class="sx-cmd"><kbd>⌘</kbd><kbd>K</kbd> Search from any page</span></footer></dialog><dialog id="rfq-panel" class="rfq-x" aria-labelledby="requestTitle"><aside class="rfq-side"><div class="rfq-side-top"><p class="rfq-ref"><span>Enquiry</span><b></b></p><p class="rfq-house">Industrial Supplies<br><em>Sharjah · Est. 1993</em></p></div><div class="rfq-rail" aria-hidden="true"><div class="rfq-bar"><i></i><i></i></div><div class="rfq-tags"></div><p class="rfq-rail-hint">Review your items</p></div><dl class="rfq-sum"></dl><ul class="rfq-promise"><li>Mill certificates reviewed to EN 10204 3.1</li><li>ISO 9001:2015 certified</li><li>PMI and dimensional checks on receipt</li></ul></aside><div class="rfq-main"><div class="panel-heading"><h2 id="requestTitle">Your enquiry.</h2><button type="button" class="dismiss" aria-label="Close enquiry">×</button></div><p id="rfq-status" role="status"></p><div id="rfq-lines"></div><button type="button" class="find-another">Find another product</button><form id="rfq-form"><label>Additional materials or instructions<textarea name="materials" rows="3" placeholder="Paste your material list or add a project note"></textarea></label><div class="delivery-fields"><label>Required delivery<input type="date" name="date"></label><label>Delivery location<input name="location" placeholder="City or site"></label></div><div class="delivery-fields"><label>Full name<input name="name" autocomplete="name"></label><label>Email<input name="email" type="email" autocomplete="email"></label></div><div class="send-actions"><button class="button">Open email draft</button><button type="button" id="download-rfq">Download material list</button></div><a class="sales-address" href="mailto:sales@industrialsupplies.ae">sales@industrialsupplies.ae</a></form></div></dialog>`);
  const $ = (selector,root=document) => root.querySelector(selector);
  const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const search = $('#search-panel'), rfq = $('#rfq-panel'), query = $('#global-query');
  const projectKey = 'industrial-supplies-enquiry-v1';
  let project = {lines: [], materials: '', date: '', location: ''};
  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(projectKey));
      if (saved && Array.isArray(saved.lines)) project = saved;
    } catch { /* Browser storage can be disabled. */ }
  }
  function save() {
    try { localStorage.setItem(projectKey, JSON.stringify(project)); } catch { /* The current page still retains the list. */ }
    document.querySelectorAll('.rfq-count').forEach(el => el.textContent = project.lines.length);
  }
  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function productImage(key) {
    const img = new Image();
    img.src = 'studio/' + key + '-1.webp'; img.alt = '';
    return img;
  }
  /* ───── Product search: spotlight panel ───── */
  const ALIAS={ss:'stainless',cs:'carbon',cuni:'copper',cupronickel:'copper','2205':'s31803','2507':'s32750',inconel:'625',hastelloy:'c276',incoloy:'825',wn:'weld',wnrf:'weld',sw:'socket',npt:'threaded'};
  function words(s) {
    return normalizeQuery(s).replace(/[^a-z0-9؀-ۿ]+/g,' ').trim().split(/\s+/).filter(Boolean).map(w => w.replace(/^ال(?=[ء-ي]{2})/,'').replace(/([a-z]{3,})s$/,'$1')).map(w=>ALIAS[w]||w);
  }
  const near=(a,b)=>{ // edit distance of at most one
    if(a===b)return true;if(Math.abs(a.length-b.length)>1)return false;
    if(a.length===b.length){const d=[...a].map((c,i)=>c!==b[i]?i:-1).filter(i=>i>=0);if(d.length===2&&d[1]===d[0]+1&&a[d[0]]===b[d[1]]&&a[d[1]]===b[d[0]])return true;}
    let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++d>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}}
    return d+(a.length-i)+(b.length-j)<=1;
  };
  const inTokens=(term,tokens)=>tokens.some(t=>t.startsWith(term)||(term.length>=5&&(near(term,t)||near(term,t.slice(0,term.length)))));
  const FAMILIES=[
    ['Piping systems',['pipes','butt-weld','flanges','forged','boiler','exchanger']],
    ['Flow control & sealing',['valves','strainers','gaskets','insulation','blinds','fasteners','compression']],
    ['Metals & stock',['steel','bars','mesh']],
    ['Process & equipment',['demisters','cooling','solar','fire','forklift']]
  ];
  const familyOf=key=>(FAMILIES.find(f=>f[1].includes(key))||['Catalogue'])[0];
  const MATS=[
    ['all','All',null],
    ['cs','Carbon',/carbon|A10[56]\b|A234|A333|A350|API 5L|A516|\bA36\b|A210|A179/i],
    ['ss','Stainless',/stainless|\b3(0[4-9]|1[0-7]|21|47)(L|H|Ti)?\b|904L|A312|A403|F3(04|16)/i],
    ['dx','Duplex',/duplex|S3180|S3220|S3275|S3276|F5[135]\b/i],
    ['ni','Nickel alloys',/nickel|monel|inconel|incoloy|hastelloy|C276|\b625\b|\b825\b|\b600\b|800H|Alloy 20/i],
    ['cn','Copper-nickel',/copper|cu-?ni|90\/10|70\/30|C70600|C71500/i],
    ['ti','Titanium',/titanium|SB338|B348|B381/i]
  ];
  const HINTS=[
    [/sea ?water|marine|offshore|desal/i,'Seawater service','Often specified for seawater lines',['90/10 copper-nickel','S32760','Titanium']],
    [/high temp|hot|steam|creep/i,'High-temperature service','Often specified above 400 °C',['A335 P91','P22','800H']],
    [/low temp|cryogenic|sub ?zero|lng/i,'Low-temperature service','Impact-tested grades for low temperature',['A333','304L','Nickel']],
    [/corros|acid|chloride/i,'Corrosive service','Often specified for corrosive media',['Duplex','904L','C276']]
  ];
  const POPULAR=['316L','A106 Gr. B','Super duplex S32760','Class 300','Weld neck','Ball valve','Spectacle blind','Stud bolt'];
  const RECENT='is-recent-products';
  const recents=()=>{try{return (JSON.parse(localStorage.getItem(RECENT))||[]).filter(k=>productIndex.some(p=>p.key===k));}catch{return [];}};
  {const k=$('.multi')?.dataset.key;if(k){try{localStorage.setItem(RECENT,JSON.stringify([k,...recents().filter(x=>x!==k)].slice(0,6)));}catch{}}}
  const ICON={
    search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7.5"/><path d="M21 21l-4.6-4.6"/></svg>',
    go:'<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    list:'<svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>',
    file:'<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11v6M9.5 14.5 12 17l2.5-2.5"/></svg>',
    chat:'<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.7A8 8 0 1 1 21 12z"/></svg>',
    globe:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>',
    phone:'<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>'
  };
  const altLang=isArabic?'index.html?lang=en':'index.html?lang=ar';
  const ACTIONS=[
    {label:'Open your RFQ list',desc:()=>project.lines.length+' '+(project.lines.length===1?'item':'items'),end:'Enquiry',icon:'list',run:()=>showList()},
    {label:'Ask on WhatsApp',desc:()=>'+971 55 689 2085',end:'Chat',icon:'chat',run:()=>window.open((window.waLink||(t=>'https://wa.me/971556892085?text='+encodeURIComponent(t)))(query.value.trim()?'Hello, I am looking for: '+query.value.trim():'Hello, I have a material enquiry.'),'_blank','noopener')},
    {label:'HF alkylation service',desc:()=>'Low-residual steel and Alloy 400',end:'Service',icon:'go',href:'hf-alkylation.html',kw:'hf alkylation alky hydrofluoric monel alloy 400 residual'},
    {label:'Shutdowns and turnarounds',desc:()=>'Rush supply for planned and found work',end:'Service',icon:'go',href:'shutdowns.html',kw:'shutdown turnaround rush emergency urgent'},
    {label:'Download company profile',desc:()=>'PDF',end:'Download',icon:'file',href:'company-profile.pdf'},
    {label:'Talk to our team',desc:()=>'+971 6 557 9646',end:'Contact',icon:'phone',href:'contact.html'},
    {label:isArabic?'English':'العربية',desc:()=>isArabic?'Switch language':'Switch language',end:'Language',icon:'globe',href:altLang}
  ];
  let mat='all',active=-1,items=[],timer=0;
  const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  function marked(text,raw){
    const parts=raw.trim().split(/\s+/).filter(w=>w.length>1).map(esc);
    const span=node('span');if(!parts.length){span.textContent=text;return span;}
    const re=new RegExp('('+parts.join('|')+')','ig');
    text.split(re).forEach((s,i)=>{if(!s)return;span.append(i%2?node('mark',s):document.createTextNode(s));});
    return span;
  }
  function addToList(p,typeName,note){
    restore();
    const item={name:p.name,key:p.key,type:typeName||'',qty:1,unit:p.key==='pipes'?'m':'pcs',note:note||''};
    const same=project.lines.find(l=>l.key===item.key&&l.type===item.type&&l.note===item.note&&l.unit===item.unit);
    if(same)same.qty=Number((same.qty+1).toFixed(6));else project.lines.push(item);
    save();
    if(!reducedMotion())document.querySelectorAll('.rfq-count').forEach(n=>n.animate([{transform:'scale(1)'},{transform:'scale(1.45)'},{transform:'scale(1)'}],{duration:380}));
    $('#search-status').textContent=tr('Added to your RFQ list')+' · '+tr(p.name);
  }
  // Import only catalogue keys and explicit quantities. Never infer a size or grade.
  window.addAssemblyDraft = (entries,hf=false) => {
    if(!Array.isArray(entries)||!entries.length||entries.length>5)return false;
    const lines=[];
    for(const {key,qty} of entries){
      const p=productIndex.find(item=>item.key===key);
      if(!p||!Number.isInteger(qty)||qty<1||qty>99999)return false;
      lines.push({key,name:p.name,type:'',qty,unit:key==='pipes'?'m':'pcs',
        note:hf?tr('HF alkylation service'):isArabic?'مجموعة توضيحية · يرجى تأكيد المواصفات والتوافق':'Illustrative assembly · confirm specification and compatibility'});
    }
    restore();
    if(project.lines.length+lines.length>100)return false;
    project.lines.push(...lines);
    save();
    return true;
  };
  if(document.querySelector('.turnaround')){
    window.addTurnaroundDraft = entries=>{
      if(!Array.isArray(entries)||!entries.length)return false;
      const lines=[];
      for(const {key,qty,unit,note} of entries){
        const p=productIndex.find(item=>item.key===key);
        if(!p||!Number.isFinite(qty)||qty<.001||qty>999999||!['pcs','m','kg','sets','m²'].includes(unit)||typeof note!=='string'||note.length>300)return false;
        lines.push({key,name:p.name,type:'',qty,unit,note});
      }
      restore();
      if(project.lines.length+lines.length>100)return false;
      project.lines.push(...lines);
      save();
      return true;
    };
  }
  function compute(text=query.value){
    const terms=words(materialQuery(text)),filter=MATS.find(m=>m[0]===mat)[2];
    const hits=[];
    productIndex.forEach(p=>{
      const title=words([p.name,p.sub,tr(p.name),tr(p.sub),isArabic?p.ar:''].join(' '));
      const variants=p.types.map(type=>({type,tokens:words(type+' '+tr(type))}));
      const rows=p.rows.map((text,i)=>({i,text,tokens:words(text+' '+tr(text))})).filter(r=>!filter||filter.test(r.text));
      if(filter&&!rows.length)return;
      const matches=tokens=>terms.every(t=>inTokens(t,tokens));
      const score=tokens=>terms.filter(t=>inTokens(t,tokens)).length;
      const type=variants.filter(v=>score(v.tokens)).sort((a,b)=>score(b.tokens)-score(a.tokens))[0];
      const combined=[...title,...(type?.tokens||[])];
      const row=rows.filter(r=>(!terms.length||score(r.tokens))&&matches([...combined,...r.tokens])).sort((a,b)=>score(b.tokens)-score(a.tokens))[0];
      if(!matches(combined)&&!row)return;
      if(filter&&!row)return;
      const useRow=!!row&&(filter||!matches(combined));
      const params=new URLSearchParams();
      if(type)params.set('type',type.type);
      if(useRow){params.set('row',String(row.i));if(text.trim())params.set('match',text.trim().slice(0,160));}
      const detail=[tr(type?.type),useRow?tr(row.text):null].filter(Boolean).join(' · ')||tr(p.sub);
      hits.push({p,type:type?.type,row:useRow?row.text:'',detail,rank:score(title)*2+(type?score(type.tokens):0),url:p.key+'.html'+(params.size?'?'+params:'')});
    });
    return hits.sort((a,b)=>b.rank-a.rank);
  }
  function preview(h){
    const pane=$('.sx-preview',search);
    if(!h){pane.replaceChildren();pane.classList.remove('on');return;}
    if(pane.dataset.key===h.p.key+h.detail)return;pane.dataset.key=h.p.key+h.detail;
    const fig=node('figure');const im=productImage(h.p.key);im.decoding='async';fig.append(im);
    const body=node('div',null,'sx-pv-body');
    body.append(node('p',tr(familyOf(h.p.key)),'sx-pv-kicker'),node('h3',tr(h.p.name)),node('p',tr(h.p.intro||h.p.sub),'sx-pv-intro'));
    if(h.row){const m=node('p',null,'sx-pv-match');m.append(node('b',tr('Matched')),marked(tr(h.row),query.value));body.append(m);}
    const dl=node('dl');(h.p.facts||[]).slice(0,3).forEach(([k,v])=>{const d=node('div');d.append(node('dt',tr(k)),node('dd',tr(v)));dl.append(d);});body.append(dl);
    const ctas=node('div',null,'sx-pv-ctas');const open=node('a',null,'sx-pv-open');open.href=h.url;open.append(node('span',tr('Open product')),node('i','→'));
    const add=node('button',tr('Add to RFQ list'),'sx-pv-add');add.type='button';add.onclick=()=>addToList(h.p,h.type,h.row);
    ctas.append(open,add);body.append(ctas);
    pane.replaceChildren(fig,body);pane.classList.remove('on');void pane.offsetWidth;pane.classList.add('on');
  }
  function setActive(i,scroll){
    active=i;items.forEach((el,j)=>el.classList.toggle('active',j===i));
    const el=items[i];if(!el)return;
    if(scroll)el.scrollIntoView({block:'nearest'});
    if(el._hit)preview(el._hit);
  }
  function actionRow(a,i){
    const el=node(a.href?'a':'button',null,'sx-act');if(a.href)el.href=a.href;else el.type='button';
    if(a.href==='company-profile.pdf')el.setAttribute('download','');
    el.style.setProperty('--i',i);
    const ic=node('span',null,'sx-act-ic');ic.innerHTML=ICON[a.icon];
    const t=node('span',null,'sx-act-t');t.append(node('strong',tr(a.label)),node('small',tr(a.desc())));
    el.append(ic,t,node('em',tr(a.end)));
    if(a.run)el.onclick=()=>{a.run();};
    return el;
  }
  function renderIdle(){
    const idle=$('.sx-idle',search);idle.replaceChildren();
    const left=node('div',null,'sx-idle-l'),right=node('div',null,'sx-idle-r');
    const pop=node('section',null,'sx-blk');pop.append(node('h4',tr('Popular searches')));
    const chips=node('div',null,'sx-chips');POPULAR.forEach((w,i)=>{const b=node('button',w,'sx-chip');b.type='button';b.style.setProperty('--i',i);b.onclick=()=>{query.value=w;query.focus();results();};chips.append(b);});pop.append(chips);left.append(pop);
    const rec=recents();
    if(rec.length){const r=node('section',null,'sx-blk');r.append(node('h4',tr('Recently viewed')));const row=node('div',null,'sx-recent');
      rec.slice(0,4).forEach((k,i)=>{const p=productIndex.find(x=>x.key===k);const a=node('a');a.href=k+'.html';a.style.setProperty('--i',i);const im=productImage(k);im.decoding='async';a.append(im,node('span',tr(p.name)));row.append(a);});r.append(row);left.append(r);}
    const act=node('section',null,'sx-blk');act.append(node('h4',tr('Quick actions')));const list=node('div',null,'sx-acts');ACTIONS.forEach((a,i)=>list.append(actionRow(a,i)));act.append(list);left.append(act);
    FAMILIES.forEach(([fam,keys],fi)=>{
      const card=node('section',null,'sx-fam');card.style.setProperty('--i',fi);
      const lead=productIndex.find(p=>p.key===keys[0]);
      const hero=node('div',null,'sx-fam-hero');const im=productImage(lead.key);im.decoding='async';hero.append(im,node('b',String(fi+1).padStart(2,'0')));
      card.append(hero,node('h4',tr(fam)));
      const ul=node('ul');keys.forEach(k=>{const p=productIndex.find(x=>x.key===k);if(!p)return;const li=node('li'),a=node('a',tr(p.name));a.href=k+'.html';li.append(a);ul.append(li);});
      card.append(ul);right.append(card);
    });
    idle.append(left,right);
  }
  function results(){
    const q=query.value.trim(),hasQ=!!q||mat!=='all';
    search.classList.toggle('has-q',!!q);search.classList.toggle('browsing',hasQ);
    $('.sx-field',search).classList.toggle('typing',!!q);
    const target=$('#search-hits'),hint=$('.sx-hint',search),acts=$('.sx-actions',search);
    target.replaceChildren();hint.replaceChildren();acts.replaceChildren();items=[];active=-1;
    if(!hasQ){$('#search-status').textContent='';preview(null);return;}
    const H=HINTS.find(h=>h[0].test(q));
    if(H){const card=node('div',null,'sx-hintcard');card.append(node('b',tr(H[1])),node('span',tr(H[2])));const c=node('div',null,'sx-chips');H[3].forEach(w=>{const b=node('button',w,'sx-chip');b.type='button';b.onclick=()=>{query.value=w;results();query.focus();};c.append(b);});card.append(c);hint.append(card);}
    let hits=compute(),suggested=false;
    if(!hits.length&&H){const seen=new Set();H[3].forEach(w=>compute(w).forEach(h=>{if(!seen.has(h.p.key)){seen.add(h.p.key);hits.push(h);}}));suggested=hits.length>0;}
    const markQ=suggested?H[3].join(' '):q;
    hits.forEach((h,i)=>{
      const row=node('div',null,'sx-row');row.style.setProperty('--i',Math.min(i,12));
      const link=node('a',null,'hit');link.href=h.url;link._hit=h;
      const im=productImage(h.p.key);im.decoding='async';
      const text=node('span',null,'sx-txt');const nm=node('strong');nm.append(marked(tr(h.p.name),markQ));const dt=node('small');dt.append(marked(h.detail,markQ));
      text.append(node('em',tr(familyOf(h.p.key)),'sx-fam-tag'),nm,dt);
      link.append(im,text,node('i','→','sx-go'));
      const add=node('button','+','sx-add');add.type='button';add.title=tr('Add to RFQ list');add.setAttribute('aria-label',tr('Add to RFQ list')+' · '+tr(h.p.name));add.onclick=()=>{addToList(h.p,h.type,h.row);add.classList.add('done');add.textContent='✓';};
      row.append(link,add);target.append(row);items.push(link);
      link.addEventListener('mouseenter',()=>setActive(items.indexOf(link)));link.addEventListener('focus',()=>setActive(items.indexOf(link)));
    });
    const qa=q?ACTIONS.filter(a=>words(a.label+' '+tr(a.label)+' '+a.end+' '+(a.kw||'')).some(t=>words(q).some(w=>t.startsWith(w)))):[];
    if(qa.length){acts.append(node('h4',tr('Actions')));qa.forEach((a,i)=>{const el=actionRow(a,i);acts.append(el);items.push(el);el.addEventListener('mouseenter',()=>setActive(items.indexOf(el)));});}
    const status=$('#search-status');
    if(hits.length){status.textContent=suggested?tr('Suggested for')+' '+tr(H[1]).toLowerCase():hits.length+' matching '+(hits.length===1?'range':'ranges');setActive(0);}
    else{
      status.textContent=tr('No matching product. Try a product family, grade or standard.');preview(null);
      const none=node('div',null,'sx-none');none.append(node('p',tr('Not in the catalogue? We source specials every day.'),'sx-none-t'));
      const wa=node('a',null,'sx-none-wa');wa.href=(window.waLink||(t=>'https://wa.me/971556892085?text='+encodeURIComponent(t)))('Hello, I am looking for: '+q);wa.target='_blank';wa.rel='noopener';wa.innerHTML=(window.waIcon||'');wa.append(node('span',tr('Ask our team on WhatsApp')));
      none.append(wa);target.append(none);
    }
  }
  const schedule=()=>{clearTimeout(timer);timer=setTimeout(results,90);$('.sx-field',search).classList.toggle('typing',!!query.value.trim());};
  {
    const bar=$('.sx-filters',search);
    MATS.forEach(([k,label])=>{const b=node('button',tr(label),'sx-filter');b.type='button';b.setAttribute('aria-pressed',String(k==='all'));b.onclick=()=>{mat=k;bar.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));results();query.focus();};bar.append(b);});
  }
  function showSearch() {
    if (rfq.open) rfq.close();
    restore();query.value='';mat='all';$('.sx-filters',search).querySelectorAll('button').forEach((x,i)=>x.setAttribute('aria-pressed',String(!i)));
    renderIdle();results();search.classList.remove('closing');search.showModal();query.focus();
  }
  $('.open-search').onclick=showSearch;
  query.addEventListener('input',schedule);
  query.addEventListener('keydown',e => {
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      if(!items.length){if(e.key==='ArrowDown'){const f=$('.sx-idle a,.sx-idle button',search);if(f){e.preventDefault();f.focus();}}return;}
      e.preventDefault();setActive((active+(e.key==='ArrowDown'?1:-1)+items.length)%items.length,true);
    }
    if(e.key==='Enter'){clearTimeout(timer);results();const el=items[active]||items[0];if(el){e.preventDefault();el.click();}}
  });
  document.addEventListener('keydown',e => {
    if ((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k') {e.preventDefault();if(!search.open)showSearch();}
  });
  document.querySelectorAll('dialog .dismiss').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
  function enquiryText(f, message) {
    return [f.elements.name.value, f.elements.email.value, message].filter(Boolean).join('\n\n');
  }
  const contact = $('#contact-form');
  if (contact) {
    const details = () => {
      const fields = contact.elements;
      return [(isArabic?'الشركة: ':'Company: ')+fields.company.value,(isArabic?'الهاتف: ':'Phone: ')+fields.phone.value,fields.message.value].join('\n\n');
    };
    contact.onsubmit = e => {
      e.preventDefault();
      const topic=contact.elements.topic.value;
      const to=topic==='Careers'?'careers':'sales';
      const body=enquiryText(contact,details());
      if(encodeURIComponent(body).length>6000) {
        contact.querySelector('.delivery-status').textContent='Message too long for an email link. Copy your message to '+to+'@industrialsupplies.ae.';
        return;
      }
      location.href='mailto:'+to+'@industrialsupplies.ae?subject='+encodeURIComponent(tr(topic))+'&body='+encodeURIComponent(body);
    };
    configureDelivery(contact,details,()=>({company:contact.elements.company.value,phone:contact.elements.phone.value}));
  }
  let studio,checkDelivery;
  function configureDelivery(f, details, meta) {
    const button=f.querySelector('button.button');
    const area=f.querySelector('.send-actions') || button;
    const status=node('p','Opens your email app. Attach any files there before sending.','delivery-status');
    status.setAttribute('role','status');
    area.before(status);
    const enable=()=>{
      if(f.dataset.enabled)return;
      f.dataset.enabled='true';
      const draft=f.onsubmit;
      const fallback=node('button','Open email draft','draft-link');
      fallback.type='button';
      fallback.onclick=()=>{if(f.reportValidity()){status.textContent='Attach your files manually in the email app.';draft(new Event('submit'));}};
      area.after(fallback);
      f.elements.email.required=true;
      f.elements.name.required=true;
      button.textContent='Send enquiry';
      const label=node('label','Attachments · PDF, XLSX, JPG or PNG (3 MB total)');
      const input=document.createElement('input');
      input.type='file'; input.multiple=true; input.accept='.pdf,.xlsx,.jpg,.jpeg,.png';
      label.append(input);
      const trap=document.createElement('input');
      trap.name='website';trap.hidden=true;trap.autocomplete='off';trap.tabIndex=-1;
      (f===form?area:status).before(label,trap);
      status.textContent='You can attach up to three files.';
      if(f.id==='rfq-form')studio?.attachments();
      f.onsubmit=async e=>{
        e.preventDefault();
        const message=details();
        if(!message)return;
        const files=[...input.files];
        if(files.length>3 || files.reduce((sum,file)=>sum+file.size,0)>3000000) {
          status.textContent='Select up to three files, 3 MB combined.';return;
        }
        if(button.disabled)return;
        button.disabled=true;
        if(f.id==='rfq-form')studio?.busy(true);
        status.textContent='Sending…';
        try {
          const attachments=await Promise.all(files.map(async file=>{
            const bytes=new Uint8Array(await file.arrayBuffer());
            let raw='';
            for(let i=0;i<bytes.length;i+=8192) raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
            return {filename:file.name,content:btoa(raw)};
          }));
          const fields=f.elements;
          const response=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({...(meta?meta():{}),name:fields.name.value,email:fields.email.value,website:trap.value,
              topic:fields.topic?.value || 'Material quotation',message,files:attachments})});
          const result=await response.json();
          if(!response.ok){status.textContent=result.message || 'Check your enquiry or use email.';return;}
          status.textContent=result.ref?tr('Enquiry submitted. Your reference is')+' \u2066'+result.ref+'\u2069':'Enquiry submitted. Thank you.';
          button.textContent='Submitted';
          if(f.id==='rfq-form')studio?.success(result.ref);
          if(f.id!=='rfq-form'||!studio)(f.closest('dialog') || f).addEventListener('input',()=>{button.disabled=false;button.textContent='Send enquiry';status.textContent='';},{once:true});
          return;
        }catch{status.textContent='Submission could not be confirmed. Your draft is still available.';}
        finally{if(f.id==='rfq-form')studio?.busy(false);if(!['Submitted','تم الإرسال'].includes(button.textContent))button.disabled=false;}
      };
    };
    const check=()=>!f.dataset.enabled && fetch('/api/enquiry').then(r=>r.ok?r.json():null).then(data=>{if(data?.ready)enable();}).catch(()=>{});
    if(f.id==='contact-form')check();
    else checkDelivery=check;
  }
  const form=$('#rfq-form');
  const paste=node('details',null,'paste-box');
  paste.id='paste-lines';
  paste.innerHTML='<summary>Paste rows from Excel</summary><p>Copy up to 100 rows. Use tab-separated columns in this order.</p><p>Product · Quantity · Unit · Specification</p><textarea rows="4" aria-label="Spreadsheet rows" placeholder="Pipe&#9;12&#9;m&#9;ASTM A106"></textarea><p>Units accepted · pcs, m, kg, sets, m²</p><button type="button" class="tool">Import rows</button><p role="status"></p>';
  form.before(paste);
  const aliases=Object.assign(Object.create(null),{pipe:'pipes',tube:'pipes',flange:'flanges',valve:'valves',gasket:'gaskets',strainer:'strainers'});
  $('button',paste).onclick=()=>{
    const input=$('textarea',paste),status=$('[role=status]',paste);
    const rows=input.value.replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).split(/\r?\n/).filter(s=>s.trim());
    if(!rows.length || rows.length>100){status.textContent='Paste 1–100 rows at a time.';return;}
    const items=[];
    for(let i=0;i<rows.length;i++){
      const [name,qty,unit,...extra]=rows[i].split('\t').map(x=>x.trim());
      if(!i && /^(product|item|المنتج)$/i.test(name)&&/^(qty|quantity|الكمية)$/i.test(qty))continue;
      const term=({'أنبوب':'pipe','ماسورة':'tube','صمام':'valve','فلنجة':'flange'})[name]||name.toLowerCase();
      const p=productIndex.find(x=>[x.name.toLowerCase(),x.key,x.ar,tr(x.name)].includes(term)||x.key===aliases[term]);
      const u=({'متر':'m','كجم':'kg','قطعة':'pcs','طقم':'sets','م²':'m²'})[unit]||unit?.toLowerCase().replace('m2','m²');
      if(!name||!/^\d+(\.\d+)?$/.test(qty)||!Number.isFinite(+qty)||+qty<0.001||!['pcs','m','kg','sets','m²'].includes(u)){
        status.textContent='Check row '+(i+1)+'. Use a product, positive quantity and supported unit. No rows were added.';return;
      }
      items.push({name:p?.name||name,key:p?.key||'',type:p?.types.find(t=>t.toLowerCase()===term)||'',qty:+qty,unit:u,note:extra.join(' · ')});
    }
    if(!items.length){status.textContent='Include a material row under the header.';return;}
    restore();
    if(project.lines.length+items.length>100){status.textContent=isArabic?'الحد الأقصى 100 بند':'Maximum 100 lines per enquiry';return}
    if(studio&&!studio.confirmImport(items,input.value))return;
    project.lines.push(...items);save();renderList();input.value='';
    status.textContent=items.length+(items.length===1?' row added.':' rows added.')+' Review quantities and specifications above.';
    $('#rfq-status').scrollIntoView({block:'nearest'});
  };
  /* Enquiry rail: every line hangs as a tag on a steel rail and swings like a pendulum.
     Ported from the ClothingRailHero physics in docs/design-library/product-rail-gallery. */
  const rail=(()=>{
    const box=$('.rfq-rail',rfq),wrap=$('.rfq-tags',rfq),sum=$('.rfq-sum',rfq);
    let tags=[],raf=0,last=0,px=null,pt=0,seen=-1;
    const ref=$('.rfq-ref b',rfq),d=new Date();
    ref.textContent=(isArabic?'مسودة · ':'Draft · ')+String(d.getFullYear()).slice(2)+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    function tagFor(line,i){
      const t=node('div',null,'rfq-tag'),sw=node('div',null,'rfq-swing'),card=node('div',null,'rfq-card');
      sw.innerHTML='<svg class="rfq-hook" viewBox="0 0 40 46" aria-hidden="true"><path d="M20 44V25c0-5 9-6 9-13a9 9 0 0 0-18 0"/></svg>';
      const face=node('div',null,'rfq-face');
      if(line.key){const im=productImage(line.key);im.decoding='async';face.append(im);}else face.append(node('span','RFQ','rfq-mono'));
      card.append(node('i',null,'rfq-hole'),face,node('b',String(i+1).padStart(2,'0'),'rfq-no'),node('strong',tr(line.name)),node('small',line.qty+' '+tr(line.unit)));
      const cord=[14,52,22][i%3];t.style.setProperty('--cord',cord+'px');
      sw.append(node('i',null,'rfq-cord'),card);t.append(sw);return {el:t,sw,card,a:0,v:0,k:30*70/(70+cord)};
    }
    function layout(){
      const visible=tags.filter(t=>!t.el.hidden);
      const n=visible.length;if(!n)return;
      const W=box.clientWidth,cw=tags[0].card.offsetWidth||120,pad=12;
      const step=n>1?Math.min(cw+18,(W-pad*2-cw)/(n-1)):0,span=step*(n-1)+cw,x0=(W-span)/2;
      visible.forEach((t,i)=>{t.el.style.left=(x0+i*step)+'px';t.el.style.zIndex=10+parseInt(t.el.style.getPropertyValue('--cord'));t.x=x0+i*step+cw/2;});
    }
    function paint(t){t.sw.style.transform='rotate('+t.a.toFixed(3)+'deg) rotateY('+Math.max(-22,Math.min(22,t.v*.35)).toFixed(2)+'deg)';}
    function tick(now){
      const dt=Math.min(.032,(now-(last||now))/1000)||.016;last=now;let busy=false;
      for(const t of tags){
        for(let k=0;k<2;k++){const h=dt/2,acc=-t.k*t.a-2.2*t.v;t.v+=acc*h;t.a=Math.max(-16,Math.min(16,t.a+t.v*h));}
        if(Math.abs(t.a)>.02||Math.abs(t.v)>.05)busy=true;else{t.a=0;t.v=0;}
        paint(t);
      }
      raf=busy?requestAnimationFrame(tick):0;if(!busy)last=0;
    }
    const wake=()=>{if(!raf&&!reducedMotion())raf=requestAnimationFrame(tick);};
    const push=(t,amount)=>{t.v+=amount;wake();};
    box.addEventListener('pointermove',e=>{
      const r=box.getBoundingClientRect(),x=e.clientX-r.left,now=performance.now();
      if(px!=null&&now-pt<120){const vx=(x-px)/Math.max(8,now-pt)*16;
        for(const t of tags){const d=Math.abs(t.x-x);if(d<90)push(t,-vx*1.6*(1-d/90));}}
      px=x;pt=now;
    });
    box.addEventListener('pointerleave',()=>{px=null;});
    function summary(lines){
      const by={};lines.forEach(l=>{by[l.unit]=(by[l.unit]||0)+(+l.qty||0);});
      const rows=[[lines.length,lines.length===1?'Line item':'Line items']].concat(Object.entries(by).slice(0,2).map(([u,q])=>[Math.round(q*1000)/1000,{pcs:'Pieces',m:'Metres',kg:'Kilograms',sets:'Sets','m²':'Square metres'}[u]||u]));
      sum.replaceChildren(...rows.map(([v,k])=>{const d=node('div');const dd=node('dd');dd.dataset.v=v;dd.textContent=v;d.append(node('dt',tr(k)),dd);return d;}));
    }
    function count(){
      if(reducedMotion())return;
      sum.querySelectorAll('dd').forEach(dd=>{const to=+dd.dataset.v,t0=performance.now(),f=now=>{const p=Math.min(1,(now-t0)/900),e=1-Math.pow(1-p,3);dd.textContent=Number.isInteger(to)?Math.round(to*e):(to*e).toFixed(1);if(p<1)requestAnimationFrame(f);};requestAnimationFrame(f);});
    }
    return {
      fresh:false,
      render(lines){
        const added=seen>=0&&lines.length>seen&&!this.fresh;
        tags=lines.map(tagFor);wrap.replaceChildren(...tags.map(t=>t.el));
        box.classList.toggle('empty',!lines.length);
        requestAnimationFrame(layout);summary(lines);
        if(added){const t=tags[tags.length-1];t.el.classList.add('drop');setTimeout(()=>push(t,70),380);}
        else if(!this.fresh)tags.forEach(t=>{t.a=0;});
        seen=lines.length;
      },
      enter(){
        this.fresh=false;layout();count();
        if(reducedMotion())return;
        tags.filter(t=>!t.el.hidden).forEach((t,i)=>{t.el.style.setProperty('--d',(120+i*70)+'ms');t.el.classList.add('drop');setTimeout(()=>push(t,(i%2?-1:1)*(55+Math.random()*25)),480+i*70);});
      },
      drop(i){const t=tags[i];if(t)t.el.classList.add('fall');},
      layout,summary
    };
  })();
  addEventListener('resize',()=>{if(rfq.open)rail.layout();});
  /* Animated close for the enquiry and search panels */
  const shut=HTMLDialogElement.prototype.close;
  function animClose(d){if(!d.open||d.classList.contains('closing'))return;if(reducedMotion())return shut.call(d);d.classList.add('closing');setTimeout(()=>{shut.call(d);d.classList.remove('closing');},320);}
  const closeRfq=()=>animClose(rfq);
  for(const d of [rfq,search]){
    $('.dismiss',d).addEventListener('click',e=>{e.stopImmediatePropagation();animClose(d);},true);
    d.addEventListener('cancel',e=>{e.preventDefault();animClose(d);});
    d.addEventListener('click',e=>{if(e.target===d)animClose(d);});
  }
  /* Section markers and step tracker */
  {
    const main=$('.rfq-main',rfq),head=$('.panel-heading',rfq);
    const steps=node('ol',null,'rfq-steps');
    const marks=[['Materials',$('#rfq-status')],['Delivery',form.elements.materials.closest('label')],['Contact',form.elements.name.closest('.delivery-fields')]];
    marks.forEach(([label,el],i)=>{
      const h=node('p',null,'rfq-sec');h.append(node('b',String(i+1).padStart(2,'0')),node('span',tr(label)));el.before(h);
      const li=node('li');const b=node('button');b.type='button';b.append(node('b',String(i+1).padStart(2,'0')),node('span',tr(label)));b.onclick=()=>h.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'});li.append(b);steps.append(li);marks[i].push(h,li);
    });
    head.after(steps);
    const sync=()=>{const top=main.getBoundingClientRect().top+140;let on=0;marks.forEach(([, ,h],i)=>{if(h.getBoundingClientRect().top<top)on=i;});if(main.scrollTop+main.clientHeight>=main.scrollHeight-4)on=2;marks.forEach(m=>m[3].classList.toggle('on',m===marks[on]));};
    main.addEventListener('scroll',sync,{passive:true});rfq.addEventListener('focusin',()=>requestAnimationFrame(sync));
    marks[0][3].classList.add('on');
  }
  function renderList() {
    const list=$('#rfq-lines');list.replaceChildren();
    project.lines.forEach((line,i) => {
      const wrap=node('article',null,'rfq-line');wrap.style.setProperty('--i',i);wrap.dataset.n=String(i+1).padStart(2,'0');
      const info=node('div');const link=node(line.key?'a':'strong',line.name);if(line.key)link.href=line.key+'.html';
      info.append(link,node('small',line.type || 'Product range'));
      const note=node('input');note.value=line.note;note.placeholder='Size, grade or specification';note.setAttribute('aria-label','Specification for '+line.name);
      note.oninput=()=>{line.note=note.value;save();};info.append(note);
      const qty=node('input');qty.type='number';qty.min='0.001';qty.step='any';qty.value=line.qty;qty.required=true;qty.setAttribute('aria-label','Quantity for '+line.name);
      qty.required=true;
      qty.oninput=()=>{if(qty.checkValidity()){line.qty=Number(qty.value);save();studio?.totals(i)}};
      qty.onchange=()=>{if(!qty.checkValidity())qty.value=line.qty};
      const remove=node('button','Remove','remove');remove.type='button';remove.setAttribute('aria-label','Remove '+line.name);remove.onclick=()=>{const go=()=>{const at=project.lines.indexOf(line);if(at<0)return;studio?.undoable(at);project.lines.splice(at,1);save();renderList();};if(reducedMotion())return go();rail.drop(i);wrap.classList.add('leaving');setTimeout(go,420);};
      const controls=node('div',null,'line-controls');controls.append(qty,node('small',line.unit),remove);
      wrap.append(line.key?productImage(line.key):node('span','RFQ','import-label'),info,controls);list.append(wrap);
    });
    $('#rfq-status').textContent=project.lines.length ? project.lines.length+' line item'+(project.lines.length===1?'':'s') : 'Add products from the catalogue or paste your material list below.';
    for(const field of ['materials','date','location']) form.elements[field].value=project[field] || '';
    rail.render(project.lines);studio?.render();
  }
  function showList() {checkDelivery?.();if(search.open)search.close();restore();rail.fresh=true;renderList();rfq.showModal();rfq.classList.remove('closing');$('.rfq-main',rfq).scrollTop=0;rfq.scrollTop=0;studio?.start();rail.enter();}
  document.querySelectorAll('.open-list,.review-list,.rfq').forEach(b=>b.onclick=showList);
  $('.find-another').onclick=showSearch;
  form.addEventListener('input',e=>{if(['materials','date','location'].includes(e.target.name)){project[e.target.name]=e.target.value;save();}});
  function makeBody() {
    return [tr('Material quotation request'),...(studio?.context()||[]),...project.lines.map((l,i)=> (i+1)+'. '+tr(l.name)+(l.type?' / '+tr(l.type):'')+' — '+l.qty+' '+tr(l.unit)+(l.note?'\n   '+l.note:'')),project.materials || '', tr('Required delivery')+': '+(project.date || tr('To confirm')),tr('Delivery location')+': '+(project.location || tr('To confirm'))].filter(Boolean).join('\n\n');
  }
  function hasMaterials() {
    if(project.lines.length || (project.materials || '').trim()) return true;
    $('#rfq-status').textContent='Add a product or enter a material requirement first.';form.elements.materials.focus();return false;
  }
  function download() {
    if(!hasMaterials())return;
    const url=URL.createObjectURL(new Blob([makeBody()],{type:'text/plain;charset=utf-8'}));
    const a=node('a');a.href=url;a.download='Industrial-Supplies-RFQ.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
  }
  $('#download-rfq').onclick=download;
  const wa=node('button',null,'wa-send');wa.type='button';
  wa.innerHTML=(window.waIcon||'')+'<span>'+(isArabic?'إرسال عبر واتساب':'Send via WhatsApp')+'</span>';
  wa.onclick=()=>{if(!hasMaterials())return;const who=[form.elements.name.value,form.elements.email.value].filter(Boolean).join(' · ');let message=makeBody()+(who?'\n\n'+who:'');
    if(message.length>3500){
      if(!confirm(isArabic?'القائمة طويلة. هل تريد تنزيلها وإرفاقها يدوياً في واتساب؟':'This list is long. Download it and attach it manually in WhatsApp?'))return;
      download();message=tr('Please quote the attached material list.');
    }
    window.open((window.waLink||(t=>'https://wa.me/971556892085?text='+encodeURIComponent(t)))(message),'_blank','noopener');
  };
  $('#download-rfq').after(wa);
  form.onsubmit=e=>{
    e.preventDefault();if(!hasMaterials())return;
    const body=encodeURIComponent(enquiryText(form,makeBody()));
    if(body.length>6000){download();$('#rfq-status').textContent='Your material list was downloaded. Attach it to the email draft.';}
    location.href='mailto:sales@industrialsupplies.ae?subject='+encodeURIComponent(tr('Material quotation request'))+'&body='+(body.length>6000?encodeURIComponent(tr('Please quote the attached material list.')):body);
  };
  configureDelivery(form, () => hasMaterials() ? makeBody() : '', () => ({company:form.elements.company?.value,phone:form.elements.phone?.value,lines:project.lines.map(l=>({key:l.key||'',name:l.name,type:l.type||'',qty:l.qty,unit:l.unit,note:l.note||''})),date:project.date||'',location:project.location||''}));
  const css=node('link');css.rel='stylesheet';css.href='rfq-studio.css';document.head.append(css);
  import('./rfq-studio.js').then(({mount})=>{
    studio=mount({rfq,form,paste,rail,read:()=>project,replace:p=>{project=p;save();renderList()},save,renderList,makeBody,productImage});
    if(rfq.open){renderList();studio.start()}
    else if(location.hash==='#rfq')showList();
  }).catch(err=>console.error('Enquiry tools',err));
  const config=$('.config');
  if(config){
    const key=$('.multi').dataset.key,p=productIndex.find(item=>item.key===key),params=new URLSearchParams(location.search);
    const type=$('#type');
    if(type && p.types.includes(params.get('type')))type.value=params.get('type');
    if(key==='pipes' && type) type.addEventListener('change',()=>{
      const note=config.elements.note;
      if (/^(Pipe|Tube|أنبوب|ماسورة) · /.test(note.value) && !note.value.startsWith(tr(type.value)+' · ')) {
        note.value='';
        document.querySelectorAll('.selected-row').forEach(el=>el.classList.remove('selected-row'));
        $('.added-message').textContent='Type changed. Please check the specification.';
      }
    });
    function configureRow(row) {
      const cells=[...row.querySelectorAll('td')];
      const family=cells[0].dataset.family || cells[0].textContent.split(' · ')[0];
      if(type && p.types.includes(family)) type.value=family;
      config.elements.note.value=cells.slice(0,2).map(td=>td.textContent).join(' · ');
      document.querySelectorAll('.specs tr.selected-row').forEach(r=>r.classList.remove('selected-row'));row.classList.add('selected-row');
    }
    const rows=[...document.querySelectorAll('.specs tbody tr')];
    if(params.has('row') && /^\d+$/.test(params.get('row')) && rows[Number(params.get('row'))]){
      configureRow(rows[Number(params.get('row'))]);
      if(params.get('match')) config.elements.note.value += ' / ' + params.get('match').slice(0,160);
    }
    document.querySelectorAll('.line-enquiry').forEach(b=>b.onclick=()=>{configureRow(b.closest('tr'));config.scrollIntoView({block:'center'});config.elements.note.focus({preventScroll:true});});
    config.onsubmit=e=>{
      e.preventDefault();restore();
      const item={key,name:p.name,type:type?.value || '',qty:Number(config.elements.quantity.value),unit:config.elements.unit.value,note:config.elements.note.value.trim()};
      const before=JSON.stringify(project.lines);
      const same=project.lines.find(l=>l.key===key && l.type===item.type && l.note===item.note && l.unit===item.unit);
      if(same)same.qty=Number((same.qty+item.qty).toFixed(6));else project.lines.push(item);
      save();
      const after=JSON.stringify(project.lines),msg=$('.added-message');
      msg.textContent='Added '+item.qty+' '+item.unit+' to your RFQ list. ';
      const undo=node('button','Undo','undo');undo.type='button';
      undo.onclick=()=>{
        restore();
        if(JSON.stringify(project.lines)!==after){msg.textContent='Your list changed. Review it to edit this item.';return;}
        project.lines=JSON.parse(before);save();msg.textContent='Addition undone.';
      };
      msg.append(undo);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.querySelectorAll('.rfq-count').forEach(n=>n.animate([{transform:'scale(1)'},{transform:'scale(1.45)'},{transform:'scale(1)'}],{duration:380}));
    };
  }
  restore();
  document.querySelectorAll('.rfq-count').forEach(el=>el.textContent=project.lines.length);
  window.addEventListener('storage',e=>{if(e.key===projectKey){restore();document.querySelectorAll('.rfq-count').forEach(el=>el.textContent=project.lines.length);if(rfq.open)renderList();}});
})();
