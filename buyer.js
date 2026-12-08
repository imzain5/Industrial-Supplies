(() => {
  // Shared across all pages, including the product catalogue.
  document.body.insertAdjacentHTML("beforeend", `<dialog id="search-panel" aria-labelledby="search-title"><div class="panel-heading"><h2 id="search-title">Find a product.</h2><button type="button" class="dismiss" aria-label="Close search">×</button></div><label for="global-query">Search by product, type, standard or grade</label><input id="global-query" type="search" autocomplete="off" placeholder="Try blind flange, A335 or S32760"><p id="search-status" role="status"></p><div id="search-hits"></div></dialog><dialog id="rfq-panel" class="rfq-x" aria-labelledby="requestTitle"><aside class="rfq-side"><div class="rfq-side-top"><p class="rfq-ref"><span>Enquiry</span><b></b></p><p class="rfq-house">Industrial Supplies<br><em>Sharjah · Est. 1993</em></p></div><div class="rfq-rail" aria-hidden="true"><div class="rfq-bar"><i></i><i></i></div><div class="rfq-tags"></div><p class="rfq-rail-hint">Brush the rail</p></div><dl class="rfq-sum"></dl><ul class="rfq-promise"><li>Mill certificates reviewed to EN 10204 3.1</li><li>ISO 9001:2015 certified</li><li>PMI and dimensional checks on receipt</li></ul></aside><div class="rfq-main"><div class="panel-heading"><h2 id="requestTitle">Your enquiry.</h2><button type="button" class="dismiss" aria-label="Close enquiry">×</button></div><p id="rfq-status" role="status"></p><div id="rfq-lines"></div><button type="button" class="find-another">Find another product</button><form id="rfq-form"><label>Additional materials or instructions<textarea name="materials" rows="3" placeholder="Paste your material list or add a project note"></textarea></label><div class="delivery-fields"><label>Required delivery<input type="date" name="date"></label><label>Delivery location<input name="location" placeholder="City or site"></label></div><div class="delivery-fields"><label>Full name<input name="name" autocomplete="name"></label><label>Email<input name="email" type="email" autocomplete="email"></label></div><div class="send-actions"><button class="button">Open email draft</button><button type="button" id="download-rfq">Download material list</button></div><a class="sales-address" href="mailto:sales@industrialsupplies.ae">sales@industrialsupplies.ae</a></form></div></dialog>`);
  const $ = (selector,root=document) => root.querySelector(selector);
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
  function words(s) {
    return normalizeQuery(s).replace(/[^a-z0-9\u0600-\u06ff]+/g,' ').trim().split(/\s+/).filter(Boolean).map(w => w.replace(/^ال(?=[ء-ي]{2})/,'').replace(/([a-z]{3,})s$/,'$1'));
  }
  function results() {
    const terms = words(query.value);
    const hits = [];
    productIndex.forEach(p => {
      const title = words([p.name,p.sub,tr(p.name),tr(p.sub),isArabic?p.ar:''].join(' '));
      const variants = p.types.map(type => ({type, tokens:words(type+' '+tr(type))}));
      const rows = p.rows.map((text,i) => ({i,text,tokens:words(text+' '+tr(text))}));
      const inTokens = (term,tokens) => tokens.some(t => t.startsWith(term));
      const matches = (tokens) => terms.every(t => inTokens(t,tokens));
      const score = tokens => terms.filter(t => inTokens(t,tokens)).length;
      const type = variants.filter(v => score(v.tokens)).sort((a,b) => score(b.tokens)-score(a.tokens))[0];
      const combined = [...title,...(type?.tokens || [])];
      const row = rows.filter(r => score(r.tokens) && matches([...combined,...r.tokens])).sort((a,b) => score(b.tokens)-score(a.tokens))[0];
      if (!matches(combined) && !row) return;
      const useRow = row && !matches(combined);
      const params = new URLSearchParams();
      if (type) params.set('type',type.type);
      if (useRow) {
        params.set('row',String(row.i));
        params.set('match',query.value.trim().slice(0,160));
      }
      const detail = [tr(type?.type), useRow ? tr(row.text) : null].filter(Boolean).join(' · ') || p.sub;
      hits.push({p,detail,rank:score(title)*2+(type ? score(type.tokens):0),url:p.key+'.html'+(params.size?'?'+params:'')+(useRow?'#specifications':'')});
    });
    hits.sort((a,b) => b.rank-a.rank);
    const target = $('#search-hits'); target.replaceChildren();
    hits.forEach(({p,detail,url}) => {
      const link=node('a',null,'hit');link.href=url;
      const text=node('span');text.append(node('strong',p.name),node('small',detail));
      link.append(productImage(p.key),text);target.append(link);
    });
    $('#search-status').textContent = hits.length ? hits.length+' matching '+(hits.length===1?'range':'ranges') : 'No matching product. Try a product family, grade or standard.';
  }
  function showSearch() {
    if (rfq.open) rfq.close();
    query.value='';results();search.showModal();query.focus();
  }
  $('.open-search').onclick=showSearch;
  query.addEventListener('input',results);
  query.addEventListener('keydown',e => {
    const first=$('#search-hits a');
    if (first && e.key==='Enter') {e.preventDefault();first.click();}
    if (first && e.key==='ArrowDown') {e.preventDefault();first.focus();}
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
    configureDelivery(contact,details);
  }
  function configureDelivery(f, details) {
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
      status.before(label,trap);
      status.textContent='You can attach up to three files.';
      f.onsubmit=async e=>{
        e.preventDefault();
        const message=details();
        if(!message)return;
        const files=[...input.files];
        if(files.length>3 || files.reduce((sum,file)=>sum+file.size,0)>3000000) {
          status.textContent='Select up to three files, 3 MB combined.';return;
        }
        button.disabled=true;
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
            body:JSON.stringify({name:fields.name.value,email:fields.email.value,website:trap.value,
              topic:fields.topic?.value || 'Material quotation',message,files:attachments})});
          const result=await response.json();
          if(!response.ok){status.textContent=result.message || 'Check your enquiry or use email.';return;}
          status.textContent='Enquiry submitted. Thank you.';
          button.textContent='Submitted';
          (f.closest('dialog') || f).addEventListener('input',()=>{button.disabled=false;button.textContent='Send enquiry';status.textContent='';},{once:true});
          return;
        }catch{status.textContent='Submission could not be confirmed. Your draft is still available.';}
        finally{if(!['Submitted','تم الإرسال'].includes(button.textContent))button.disabled=false;}
      };
    };
    const check=()=>!f.dataset.enabled && fetch('/api/enquiry').then(r=>r.ok?r.json():null).then(data=>{if(data?.ready)enable();}).catch(()=>{});
    if(f.id==='contact-form')check();
    else document.querySelectorAll('.open-list,.review-list,.rfq').forEach(b=>b.addEventListener('click',check,{once:true}));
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
    restore();project.lines.push(...items);save();renderList();input.value='';
    status.textContent=items.length+(items.length===1?' row added.':' rows added.')+' Review quantities and specifications above.';
    $('#rfq-status').scrollIntoView({block:'nearest'});
  };
  const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Enquiry rail: every line hangs as a tag on a steel rail and swings like a pendulum.
     Ported from the ClothingRailHero physics in docs/design-library/product-rail-gallery. */
  const rail=(()=>{
    const box=$('.rfq-rail',rfq),wrap=$('.rfq-tags',rfq),sum=$('.rfq-sum',rfq);
    let tags=[],raf=0,last=0,px=null,pt=0,seen=-1;
    const ref=$('.rfq-ref b',rfq),d=new Date();
    ref.textContent='IS-'+String(d.getFullYear()).slice(2)+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    function tagFor(line,i){
      const t=node('div',null,'rfq-tag'),sw=node('div',null,'rfq-swing'),card=node('div',null,'rfq-card');
      sw.innerHTML='<svg class="rfq-hook" viewBox="0 0 40 46" aria-hidden="true"><path d="M20 44V25c0-5 9-6 9-13a9 9 0 0 0-18 0"/></svg>';
      const face=node('div',null,'rfq-face');
      if(line.key){const im=productImage(line.key);im.decoding='async';face.append(im);}else face.append(node('span','RFQ','rfq-mono'));
      card.append(node('i',null,'rfq-hole'),face,node('b',String(i+1).padStart(2,'0'),'rfq-no'),node('strong',tr(line.name)),node('small',line.qty+' '+tr(line.unit)));
      const cord=[8,64,132,30,104,16,84][i%7];t.style.setProperty('--cord',cord+'px');
      sw.append(node('i',null,'rfq-cord'),card);t.append(sw);return {el:t,sw,card,a:0,v:0,k:30*70/(70+cord)};
    }
    function layout(){
      const n=tags.length;if(!n)return;
      const W=box.clientWidth,cw=tags[0].card.offsetWidth||120,pad=12;
      const step=n>1?Math.min(cw+18,(W-pad*2-cw)/(n-1)):0,span=step*(n-1)+cw,x0=(W-span)/2;
      tags.forEach((t,i)=>{t.el.style.left=(x0+i*step)+'px';t.el.style.zIndex=10+parseInt(t.el.style.getPropertyValue('--cord'));t.x=x0+i*step+cw/2;});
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
        tags.forEach((t,i)=>{t.el.style.setProperty('--d',(120+i*70)+'ms');t.el.classList.add('drop');setTimeout(()=>push(t,(i%2?-1:1)*(55+Math.random()*25)),480+i*70);});
      },
      drop(i){const t=tags[i];if(t)t.el.classList.add('fall');},
      layout
    };
  })();
  addEventListener('resize',()=>{if(rfq.open)rail.layout();});
  /* Animated close for the enquiry panel */
  const shut=HTMLDialogElement.prototype.close;
  function closeRfq(){if(!rfq.open||rfq.classList.contains('closing'))return;if(reducedMotion())return shut.call(rfq);rfq.classList.add('closing');setTimeout(()=>{shut.call(rfq);rfq.classList.remove('closing');},320);}
  $('.dismiss',rfq).addEventListener('click',e=>{e.stopImmediatePropagation();closeRfq();},true);
  rfq.addEventListener('cancel',e=>{e.preventDefault();closeRfq();});
  rfq.addEventListener('click',e=>{if(e.target===rfq)closeRfq();});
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
      qty.onchange=()=>{if(qty.checkValidity())line.qty=Number(qty.value);else qty.value=line.qty;save();};
      const remove=node('button','Remove','remove');remove.type='button';remove.setAttribute('aria-label','Remove '+line.name);remove.onclick=()=>{const go=()=>{project.lines.splice(i,1);save();renderList();};if(reducedMotion())return go();rail.drop(i);wrap.classList.add('leaving');setTimeout(go,420);};
      const controls=node('div',null,'line-controls');controls.append(qty,node('small',line.unit),remove);
      wrap.append(line.key?productImage(line.key):node('span','RFQ','import-label'),info,controls);list.append(wrap);
    });
    $('#rfq-status').textContent=project.lines.length ? project.lines.length+' line item'+(project.lines.length===1?'':'s') : 'Add products from the catalogue or paste your material list below.';
    for(const field of ['materials','date','location']) form.elements[field].value=project[field] || '';
    rail.render(project.lines);
  }
  function showList() {if(search.open)search.close();restore();rail.fresh=true;renderList();rfq.showModal();rfq.classList.remove('closing');$('.rfq-main',rfq).scrollTop=0;rfq.scrollTop=0;rail.enter();}
  document.querySelectorAll('.open-list,.review-list,.rfq').forEach(b=>b.onclick=showList);
  $('.find-another').onclick=showSearch;
  form.addEventListener('input',e=>{if(['materials','date','location'].includes(e.target.name)){project[e.target.name]=e.target.value;save();}});
  function makeBody() {
    return [tr('Material quotation request'),...project.lines.map((l,i)=> (i+1)+'. '+tr(l.name)+(l.type?' / '+tr(l.type):'')+' — '+l.qty+' '+tr(l.unit)+(l.note?'\n   '+l.note:'')),project.materials || '', tr('Required delivery')+': '+(project.date || tr('To confirm')),tr('Delivery location')+': '+(project.location || tr('To confirm'))].filter(Boolean).join('\n\n');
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
  wa.onclick=()=>{if(!hasMaterials())return;const who=[form.elements.name.value,form.elements.email.value].filter(Boolean).join(' · ');window.open((window.waLink||(t=>'https://wa.me/971556892085?text='+encodeURIComponent(t)))((makeBody()+(who?'\n\n'+who:'')).slice(0,3500)),'_blank','noopener');};
  $('#download-rfq').after(wa);
  form.onsubmit=e=>{
    e.preventDefault();if(!hasMaterials())return;
    const body=encodeURIComponent(enquiryText(form,makeBody()));
    if(body.length>6000){download();$('#rfq-status').textContent='Your material list was downloaded. Attach it to the email draft.';}
    location.href='mailto:sales@industrialsupplies.ae?subject='+encodeURIComponent(tr('Material quotation request'))+'&body='+(body.length>6000?encodeURIComponent(tr('Please quote the attached material list.')):body);
  };
  configureDelivery(form, () => hasMaterials() ? makeBody() : '');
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
