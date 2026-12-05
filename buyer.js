(() => {
  const $ = selector => document.querySelector(selector);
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
    return s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(Boolean).map(w => w.length > 3 ? w.replace(/s$/, '') : w);
  }
  function results() {
    const terms = words(query.value);
    const hits = [];
    productIndex.forEach(p => {
      const title = words(p.name + ' ' + p.sub);
      const variants = p.types.map(type => ({type, tokens:words(type)}));
      const rows = p.rows.map((text,i) => ({i,text,tokens:words(text)}));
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
      const detail = [type?.type, useRow ? row.text : null].filter(Boolean).join(' · ') || p.sub;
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
  const form=$('#rfq-form');
  function renderList() {
    const list=$('#rfq-lines');list.replaceChildren();
    project.lines.forEach((line,i) => {
      const wrap=node('article',null,'rfq-line');
      const info=node('div');const link=node('a',line.name);link.href=line.key+'.html';
      info.append(link,node('small',line.type || 'Product range'));
      const note=node('input');note.value=line.note;note.placeholder='Size, grade or specification';note.setAttribute('aria-label','Specification for '+line.name);
      note.oninput=()=>{line.note=note.value;save();};info.append(note);
      const qty=node('input');qty.type='number';qty.min='0.001';qty.step='any';qty.value=line.qty;qty.required=true;qty.setAttribute('aria-label','Quantity for '+line.name);
      qty.onchange=()=>{if(qty.checkValidity())line.qty=Number(qty.value);else qty.value=line.qty;save();};
      const remove=node('button','Remove','remove');remove.type='button';remove.setAttribute('aria-label','Remove '+line.name);remove.onclick=()=>{project.lines.splice(i,1);save();renderList();};
      const controls=node('div',null,'line-controls');controls.append(qty,node('small',line.unit),remove);
      wrap.append(productImage(line.key),info,controls);list.append(wrap);
    });
    $('#rfq-status').textContent=project.lines.length ? project.lines.length+' line item'+(project.lines.length===1?'':'s') : 'Add products from the catalogue or paste your material list below.';
    for(const field of ['materials','date','location']) form.elements[field].value=project[field] || '';
  }
  function showList() {if(search.open)search.close();restore();renderList();rfq.showModal();}
  document.querySelectorAll('.open-list,.review-list,.rfq').forEach(b=>b.onclick=showList);
  $('.find-another').onclick=showSearch;
  form.addEventListener('input',e=>{if(e.target.name){project[e.target.name]=e.target.value;save();}});
  function makeBody() {
    return ['Material quotation request',...project.lines.map((l,i)=> (i+1)+'. '+l.name+(l.type?' / '+l.type:'')+' — '+l.qty+' '+l.unit+(l.note?'\n   '+l.note:'')),project.materials || '', 'Required delivery: '+(project.date || 'To confirm'),'Delivery location: '+(project.location || 'To confirm')].filter(Boolean).join('\n\n');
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
  form.onsubmit=e=>{
    e.preventDefault();if(!hasMaterials())return;
    const body=encodeURIComponent(makeBody());
    if(body.length>6000){download();$('#rfq-status').textContent='Your material list was downloaded. Attach it to the email draft.';}
    location.href='mailto:sales@industrialsupplies.ae?subject=Project%20material%20enquiry&body='+(body.length>6000?encodeURIComponent('Please quote the attached material list.'):body);
  };
  const config=$('.config');
  if(config){
    const key=$('.multi').dataset.key,p=productIndex.find(item=>item.key===key),params=new URLSearchParams(location.search);
    const type=$('#type');
    if(type && p.types.includes(params.get('type')))type.value=params.get('type');
    function configureRow(row) {
      const cells=[...row.querySelectorAll('td')];config.elements.note.value=cells.slice(0,2).map(td=>td.textContent).join(' · ');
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
      const same=project.lines.find(l=>l.key===key && l.type===item.type && l.note===item.note && l.unit===item.unit);
      if(same)same.qty=Number((same.qty+item.qty).toFixed(6));else project.lines.push(item);
      save();$('.added-message').textContent='Added '+item.qty+' '+item.unit+' to your RFQ list.';
    };
  }
  restore();
  document.querySelectorAll('.rfq-count').forEach(el=>el.textContent=project.lines.length);
  window.addEventListener('storage',e=>{if(e.key===projectKey){restore();document.querySelectorAll('.rfq-count').forEach(el=>el.textContent=project.lines.length);if(rfq.open)renderList();}});
})();
