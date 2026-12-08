(() => {
  // Shared across all pages, including the product catalogue.
  document.body.insertAdjacentHTML("beforeend", `<dialog id="search-panel" aria-labelledby="search-title"><div class="panel-heading"><h2 id="search-title">Find a product.</h2><button type="button" class="dismiss" aria-label="Close search">×</button></div><label for="global-query">Search by product, type, standard or grade</label><input id="global-query" type="search" autocomplete="off" placeholder="Try blind flange, A335 or S32760"><p id="search-status" role="status"></p><div id="search-hits"></div></dialog><dialog id="rfq-panel" aria-labelledby="requestTitle"><div class="panel-heading"><h2 id="requestTitle">Your enquiry.</h2><button type="button" class="dismiss" aria-label="Close enquiry">×</button></div><p id="rfq-status" role="status"></p><div id="rfq-lines"></div><button type="button" class="find-another">Find another product</button><form id="rfq-form"><label>Additional materials or instructions<textarea name="materials" rows="3" placeholder="Paste your material list or add a project note"></textarea></label><div class="delivery-fields"><label>Required delivery<input type="date" name="date"></label><label>Delivery location<input name="location" placeholder="City or site"></label></div><div class="delivery-fields"><label>Full name<input name="name" autocomplete="name"></label><label>Email<input name="email" type="email" autocomplete="email"></label></div><div class="send-actions"><button class="button">Open email draft</button><button type="button" id="download-rfq">Download material list</button></div><a class="sales-address" href="mailto:sales@industrialsupplies.ae">sales@industrialsupplies.ae</a></form></dialog>`);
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
  function renderList() {
    const list=$('#rfq-lines');list.replaceChildren();
    project.lines.forEach((line,i) => {
      const wrap=node('article',null,'rfq-line');
      const info=node('div');const link=node(line.key?'a':'strong',line.name);if(line.key)link.href=line.key+'.html';
      info.append(link,node('small',line.type || 'Product range'));
      const note=node('input');note.value=line.note;note.placeholder='Size, grade or specification';note.setAttribute('aria-label','Specification for '+line.name);
      note.oninput=()=>{line.note=note.value;save();};info.append(note);
      const qty=node('input');qty.type='number';qty.min='0.001';qty.step='any';qty.value=line.qty;qty.required=true;qty.setAttribute('aria-label','Quantity for '+line.name);
      qty.onchange=()=>{if(qty.checkValidity())line.qty=Number(qty.value);else qty.value=line.qty;save();};
      const remove=node('button','Remove','remove');remove.type='button';remove.setAttribute('aria-label','Remove '+line.name);remove.onclick=()=>{project.lines.splice(i,1);save();renderList();};
      const controls=node('div',null,'line-controls');controls.append(qty,node('small',line.unit),remove);
      wrap.append(line.key?productImage(line.key):node('span','RFQ','import-label'),info,controls);list.append(wrap);
    });
    $('#rfq-status').textContent=project.lines.length ? project.lines.length+' line item'+(project.lines.length===1?'':'s') : 'Add products from the catalogue or paste your material list below.';
    for(const field of ['materials','date','location']) form.elements[field].value=project[field] || '';
  }
  function showList() {if(search.open)search.close();restore();renderList();rfq.showModal();}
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
