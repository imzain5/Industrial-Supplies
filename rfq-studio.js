import {workbook,readWorkbook} from './rfq-workbook.js';
const t=(en,ar)=>isArabic?ar:en;
function el(tag,cls='',text=''){
  const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
}
function btn(root,label,fn,cls='eq-btn'){
  const b=el('button',cls,label);b.type='button';b.onclick=fn;root.append(b);return b;
}
function field(root,label,type='text',name=''){
  const wrap=el('label','',label),n=el(type==='select'?'select':'input');
  if(type!=='select')n.type=type;
  if(name)n.name=name;
  wrap.append(n);root.append(wrap);return n;
}
function options(n,labels){labels.forEach((label,i)=>n.add(new Option(label,i)))}
function download(blob,name){
  const a=el('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
const uid=()=> 'IS-'+crypto.randomUUID().slice(0,8).toUpperCase();
const units=['pcs','m','sets','kg','m²'];
export function mount({rfq,form,paste,rail,read,replace,save,renderList,makeBody,productImage}){
  const q=(s,n=rfq)=>n.querySelector(s),all=(s,n=rfq)=>[...n.querySelectorAll(s)];
  const main=q('.rfq-main'),side=q('.rfq-side'),list=q('#rfq-lines'),bar=q('.send-actions'),send=q('.button',bar);
  const status=q('.delivery-status'),fields=form.elements,notes=fields.materials.closest('label');
  const [delivery,contact]=all('.delivery-fields',form);
  const title=q('#requestTitle'),head=q('.panel-heading',main),nav=el('div','eq-nav'),footer=el('div','eq-footer');
  const names=[t('Materials','المواد'),t('Project','المشروع'),t('Contact','التواصل'),t('Review','المراجعة')];
  const titles=[t('Your materials.','مواد الطلب'),t('Project & delivery.','المشروع والتسليم'),t('Contact & files.','التواصل والملفات'),t('Review enquiry.','مراجعة الطلب')];
  const panes=names.map(()=>el('div','eq-pane'));
  const [items,project,person,review]=panes;
  const tools=el('div','eq-tools'),modes=el('div','eq-row'),saves=el('details','eq-saves'),undo=el('div','eq-row'),preview=el('div','eq-import');
  const pager=el('div','eq-pager'),visual=el('div','eq-visual'),ready=el('div','eq-ready');
  let stage=0,group=0,removed,importKey='',files=[],urls=[],sent='',pending=false;
  const warning=el('div','eq-warning');warning.setAttribute('role','status');
  const summary=el('div','eq-document'),exports=el('div','eq-row'),receipt=el('div','eq-receipt');
  const keys=names.map((label,i)=>btn(nav,label,()=>go(i),'eq-step'));
  const back=btn(footer,t('← Back','رجوع →'),()=>go(stage-1));
  const progress=el('span','eq-progress');footer.append(progress);
  const next=btn(footer,'',()=>go(stage+1),'eq-next');
  const count=q('#rfq-status'),find=q('.find-another');
  const projectFields=el('div','eq-grid');
  const projectName=field(projectFields,t('Project or reference','المشروع أو المرجع'));
  const kind=field(projectFields,t('Enquiry type','نوع الطلب'),'select');
  const types=[t('Standard procurement','شراء عادي'),t('EPC project','مشروع هندسي'),t('Shutdown & turnaround','صيانة دورية'),t('HF alkylation','ألكلة HF'),t('Urgent requirement','طلب عاجل'),t('Tender','مناقصة')];
  options(kind,types);
  const extra=field(projectFields,'');
  const prompts=['',t('Approved manufacturers','المصنّعون المعتمدون'),t('Shutdown window','فترة التوقف'),t('Material class and documents','فئة المواد والوثائق'),t('Preferred contact method','طريقة التواصل المفضلة'),t('Quotation deadline','الموعد النهائي للتسعير')];
  const method=field(projectFields,t('Delivery method','طريقة التسليم'),'select');
  options(method,[t('To confirm','يحدّد لاحقاً'),t('Collection','استلام ذاتي'),t('Domestic delivery','توصيل محلي'),t('International shipping','شحن دولي')]);
  const timing=field(projectFields,t('Requested timing','التوقيت المطلوب'),'select');
  options(timing,[t('Flexible','مرن'),t('As soon as possible','في أقرب وقت'),t('Within 7 days','خلال 7 أيام'),t('Within 30 days','خلال 30 يوماً'),t('Specific date','تاريخ محدد')]);
  const additions=el('div','eq-grid');
  const company=field(additions,t('Company','الشركة'),'text','company'),phone=field(additions,t('Phone','الهاتف'),'tel','phone');
  company.autocomplete='organization';phone.autocomplete='tel';
  for(const n of [company,phone,projectName,extra])n.maxLength=140;
  const details={projectName,kind,extra,method,timing};
  function settings(){
    extra.closest('label').hidden=!+kind.value;
    extra.closest('label').firstChild.textContent=prompts[kind.value];
    fields.date.closest('label').hidden=+timing.value!==4;
  }
  function restoreSettings(){
    const config=read().preferences||{};
    for(const [k,n] of Object.entries(details))n.value=config[k]??(n===kind?/urgent|عاجل/i.test(read().materials)?4:/HF/i.test(read().materials)?3:/turnaround|صيانة دورية/i.test(read().materials)?2:0:n.tagName==='SELECT'?0:'');
    if(read().date)timing.value=4;
    settings();
  }
  projectFields.oninput=e=>{
    if(e.target===kind)extra.value='';
    if(e.target===timing&&+timing.value!==4)read().date=fields.date.value='';
    settings();read().preferences=Object.fromEntries(Object.entries(details).map(([k,n])=>[k,n.value]));save();illustrate();
  };
  function context(){
    return [read().reference,projectName.value,company.value,phone.value,types[kind.value],
      +kind.value&&extra.value?prompts[kind.value]+' · '+extra.value:'',
      method.selectedOptions[0]?.textContent,timing.selectedOptions[0]?.textContent,
      ...files.map(f=>f.category+' · '+f.file.name)].filter(Boolean);
  }
  function go(i){
    if(pending)return;
    stage=i;rfq.dataset.stage=i;title.textContent=titles[i];warning.textContent='';
    panes.forEach((p,j)=>{p.hidden=i!==j;keys[j].setAttribute('aria-current',j===i?'step':'false')});
    back.hidden=i===0;next.hidden=i===3;send.hidden=i!==3;
    next.textContent=names[i+1]?names[i+1]+(isArabic?' ←':' →'):'';
    progress.textContent='0'+(i+1)+' / 04';
    if(i===3)documentView();
    illustrate();main.scrollTop=0;rfq.scrollTop=0;
    if(!i)requestAnimationFrame(rail.layout);
  }
  function illustrate(){
    visual.replaceChildren();ready.replaceChildren();
    const loc=fields.location.value.trim();
    if(stage===1){
      const map=el('div','eq-map'),img=el('img');img.alt='';img.src='media/footprint-map.svg';map.append(img);
      const place=el('strong','',loc||t('Destination pending','الوجهة غير محددة'));
      // Same Gulf map and representative positions as the project register.
      const routes=[
        [/dubai|دبي|sharjah|شارقة|emirates|uae|إمارات|ظبي/i,83.8,48],
        [/saudi|riyadh|السعودية|الرياض/i,61.8,51.5],[/\boman\b|مسقط|عُمان/i,86.9,53.5],
        [/qatar|doha|قطر|الدوحة/i,73.9,44.8],[/kuwait|الكويت/i,65.3,27.4],
        [/iraq|العراق/i,63.5,16.6],[/jordan|الأردن/i,35.2,10.5],[/egypt|مصر/i,22.2,13.8]
      ];
      const route=routes.find(([re])=>re.test(loc));
      if(route){
        const [,x,y]=route;const pin=el('i');pin.style.left=x+'%';pin.style.top=y+'%';map.append(pin);
        const line=el('b');line.style.width=Math.hypot(x-83.8,(y-48)/2)+'%';line.style.transform='rotate('+Math.atan2((y-48)/2,x-83.8)+'rad)';map.append(line);
      }
      visual.append(map,el('small','',route?t('Illustrative destination','وجهة تقريبية'):t('UAE  /  Origin','الإمارات  /  نقطة الانطلاق')),place,el('span','',fields.date.value||timing.selectedOptions[0].textContent));
    }else if(stage===2){
      const stack=el('div','eq-folder');files.forEach(({file})=>stack.append(el('span','',file.name)));
      visual.append(stack,el('strong','',company.value||t('Project documents','مستندات المشروع')),el('small','',files.length+' / 3'));
    }else if(stage===3){
      const mini=el('div','eq-mini');mini.append(el('small','',read().reference),el('strong','',projectName.value||t('Material enquiry','طلب مواد')));
      read().lines.slice(0,4).forEach(l=>mini.append(el('span','',tr(l.name)+' · '+l.qty+' '+tr(l.unit))));
      visual.append(mini);
    }
    const checks=[[read().lines.length||fields.materials.value.trim(),names[0],0],[loc,names[1],1],[fields.name.value.trim()&&fields.email.value&&fields.email.validity.valid,names[2],2]];
    for(const [ok,label,i] of checks)btn(ready,(ok?'✓  ':'○  ')+label,()=>go(i));
  }
  function start(){
    if(pending)return;
    if(sent&&sentBody!==makeBody())changed();
    if(!read().reference){read().reference=uid();save()}
    q('.rfq-ref b').textContent=read().reference;restoreSettings();go(0);
  }
  const railBox=q('.rfq-rail');
  function page(n){
    const tags=all('.rfq-tag');group=Math.max(0,Math.min(n,Math.ceil(tags.length/3)-1));
    tags.forEach((tag,i)=>{
      tag.hidden=Math.floor(i/3)!==group;
      tag.tabIndex=0;tag.setAttribute('role','button');
      tag.onclick=()=>all('.rfq-line input:not([type=number])')[i]?.focus();
      tag.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();tag.click()}};
    });
    pager.replaceChildren();pager.hidden=tags.length<=3;
    if(tags.length>3){
      btn(pager,'‹',()=>page(group-1)).disabled=!group;
      pager.append(el('span','',(group+1)+' / '+Math.ceil(tags.length/3)));
      btn(pager,'›',()=>page(group+1)).disabled=(group+1)*3>=tags.length;
    }
    rail.layout();
  }
  function totals(i){
    const l=read().lines[i];rail.summary(read().lines);
    const text=all('.rfq-card small')[i];if(text)text.textContent=l.qty+' '+tr(l.unit);
  }
  function undoable(i){
    removed={index:i,line:read().lines[i]};undo.replaceChildren();
    btn(undo,t('Undo removal','تراجع عن الحذف'),()=>{
      if(!removed||read().lines.length>=100)return;
      read().lines.splice(removed.index,0,removed.line);undo.replaceChildren();removed=null;save();renderList();
    });
  }
  let view=0,drag=-1,renderer;
  const canvas=el('canvas','eq-canvas'),spin=el('div','eq-spin'),fallback=el('img');
  const choose=el('select');choose.setAttribute('aria-label',t('Inspect product','استعراض المنتج'));
  spin.append(canvas,fallback,choose);
  let yaw=-.6,pitch=.3;
  async function inspect(){
    const l=read().lines[+choose.value];if(!l||!l.key)return;
    try{
      renderer??=(await import('./component-model.js')).renderer(canvas);
      fallback.hidden=true;canvas.hidden=false;paint(true);
    }catch{canvas.hidden=true;fallback.hidden=false;fallback.src='studio/'+l.key+'-1.webp';fallback.alt=tr(l.name)}
  }
  function paint(rebuild=false){
    const l=read().lines[+choose.value];if(!renderer||!l?.key||spin.hidden)return;
    renderer(l.key,{yaw,pitch,zoom:1,gap:0,selected:0,tint:[1,1,1],travel:0,variant:0,radius:.48,wall:.17,length:2.2},rebuild);
  }
  canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){yaw+=e.movementX*.012;pitch+=e.movementY*.012;paint()}};
  new ResizeObserver(()=>paint()).observe(canvas);choose.onchange=inspect;
  const switches=[t('Signature','بطاقات'),t('3D studio','استوديو ثلاثي الأبعاد'),t('Engineering','جدول هندسي')].map((name,i)=>btn(modes,name,()=>setView(i)));
  function setView(i){
    view=i;rfq.dataset.view=i;spin.hidden=i!==1;switches.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
    if(i===1)inspect();else requestAnimationFrame(rail.layout);
  }
  function reorder(from,to){
    const lines=read().lines;
    if(from<0||to<0||from>=lines.length||to>=lines.length||from===to)return;
    lines.splice(to,0,lines.splice(from,1)[0]);save();renderList();
  }
  const starter=el('div','eq-starter');
  starter.append(el('strong','',t('Start with a product','ابدأ باختيار منتج')));
  for(const k of ['pipes','flanges','valves']){
    const product=productIndex.find(p=>p.key===k);
    const b=btn(starter,'+ '+tr(product.name),()=>{
      read().lines.push({name:product.name,key:k,type:'',note:'',qty:1,unit:k==='pipes'?'m':'pcs'});
      save();renderList();q('.rfq-line input').focus();
    });
    b.prepend(productImage(k));
  }
  function render(){
    starter.hidden=!!read().lines.length;
    find.textContent=read().lines.length?tr('Find another product'):t('Browse all products','تصفّح جميع المنتجات');
    if(sent&&sentBody!==makeBody())changed();
    choose.replaceChildren();
    all('.rfq-line').forEach((row,i)=>{
      const l=read().lines[i],box=el('div','eq-rowtools');
      if(l.key)choose.add(new Option(tr(l.name)+' · '+(i+1),i));
      const unit=el('select');unit.setAttribute('aria-label',t('Unit','الوحدة'));
      for(const u of new Set([...units,l.unit]))unit.add(new Option(tr(u),u));
      unit.value=l.unit;unit.onchange=()=>{l.unit=unit.value;save();totals(i)};
      q('.line-controls small',row).replaceWith(unit);
      const note=q('input',row);
      const image=q('img',row);
      if(image){
        image.title=t('Inspect in 3D','عرض ثلاثي الأبعاد');
        image.style.cursor='zoom-in';
        image.onclick=()=>{choose.value=i;setView(1)};
      }
      const prompts={pipes:t('Size, schedule, grade','المقاس والسماكة والدرجة'),flanges:t('Size, class, facing','المقاس والفئة والوجه'),valves:t('Type, size, pressure class','النوع والمقاس وفئة الضغط')};
      note.placeholder=prompts[l.key]||note.placeholder;
      note.onfocus=()=>page(Math.floor(i/3));
      const handle=el('span','eq-grip','⠿');handle.draggable=true;handle.ondragstart=e=>{drag=i;e.dataTransfer.setData('text/plain',String(i))};
      handle.ondragend=()=>drag=-1;
      row.ondragover=e=>{if(drag>=0)e.preventDefault()};
      row.ondrop=e=>{if(drag>=0){e.preventDefault();reorder(drag,i);drag=-1}};
      box.append(handle);
      btn(box,'↑',()=>reorder(i,i-1)).disabled=i===0;
      btn(box,'↓',()=>reorder(i,i+1)).disabled=i===read().lines.length-1;
      btn(box,t('Duplicate','نسخ'),()=>{
        read().lines.splice(i+1,0,{...l});save();renderList();
      }).disabled=read().lines.length>=100;
      row.append(box);
    });
    switches[1].disabled=!choose.length;page(group);setView(!choose.length&&view===1?0:view);
    if(stage===3){
      documentView();
      const missing=read().lines.filter(l=>!l.note&&!l.type).length;
      if(missing)warning.textContent=t('Lines without a specification','بنود بلا مواصفات')+' · '+missing;
    }
  }
  // Named snapshots omit contact details and attachment bytes.
  const store='is-rfq-projects-v1';
  let projects=[];
  try{const data=JSON.parse(localStorage.getItem(store));if(Array.isArray(data))projects=data}catch{}
  saves.append(el('summary','',t('Saved projects','المشاريع المحفوظة')));
  const storeBar=el('div','eq-row'),saved=el('div'),savedNote=el('small','',t('This browser only. Files and contact fields are excluded.','على هذا المتصفح فقط. لا تُحفظ الملفات وبيانات الاتصال.'));
  const label=el('input');label.placeholder=t('Project name','اسم المشروع');label.maxLength=90;
  saves.append(storeBar,savedNote,saved);storeBar.append(label);
  function persist(){
    try{localStorage.setItem(store,JSON.stringify(projects))}catch{savedNote.textContent=t('Browser storage unavailable.','التخزين غير متاح.')}
    library();
  }
  function library(){
    saved.replaceChildren();
    projects.forEach((p,i)=>{
      const row=el('div','eq-row');row.append(el('strong','',p.title));
      btn(row,t('Open copy','فتح نسخة'),()=>{
        if(!confirm(t('Replace this draft and clear files? Save a copy first to keep it.','استبدال المسودة وإزالة الملفات؟ احفظ نسخة أولاً للاحتفاظ بها.')))return;
        reset({...structuredClone(p.data),reference:uid()});
      });
      btn(row,t('Delete','حذف'),()=>{if(confirm(t('Delete this saved copy?','حذف النسخة المحفوظة؟'))){projects.splice(i,1);persist()}});
      saved.append(row);
    });
  }
  function reset(data){
    files=[];syncFiles();removed=null;undo.replaceChildren();paste.querySelector('textarea').value='';invalidate();
    fields.name.value=fields.email.value=company.value=phone.value='';
    replace(data);saves.open=false;start();changed();
  }
  btn(storeBar,t('Save copy','حفظ نسخة'),()=>{
    projects.unshift({title:label.value.trim()||projectName.value||read().reference,data:structuredClone(read())});
    label.value='';persist();
  });
  btn(storeBar,t('New draft','مسودة جديدة'),()=>{
    if(confirm(t('Clear this draft and files? Save a copy first to keep it.','مسح المسودة والملفات؟ احفظ نسخة أولاً.')))reset({reference:uid(),lines:[],materials:'',location:'',date:''});
  });
  library();
  const spreadsheet=el('input');spreadsheet.type='file';spreadsheet.accept='.xlsx';spreadsheet.hidden=true;
  const text=q('textarea',paste),importButton=q('button',paste),feedback=q('[role=status]',paste);
  const original=importButton.textContent;
  function invalidate(){importKey='';preview.replaceChildren();importButton.textContent=tr(original)}
  text.addEventListener('input',invalidate);
  function confirmImport(rows,input){
    if(input===importKey){invalidate();return true}
    preview.replaceChildren();
    rows.forEach(l=>preview.append(el('div','',tr(l.name)+'  ·  '+l.qty+' '+tr(l.unit)+'  ·  '+l.note)));
    importKey=input;importButton.textContent=t('Confirm import','تأكيد الاستيراد');
    feedback.textContent=t('Review all rows before confirming.','راجع جميع الصفوف قبل التأكيد.');return false;
  }
  const fileTools=el('div','eq-row');text.before(fileTools);text.after(preview);
  fileTools.append(spreadsheet);
  btn(fileTools,t('Open Excel file','فتح ملف إكسل'),()=>spreadsheet.click());
  fileTools.append(el('small','',t('First sheet · values only · 5 MB','الورقة الأولى · قيم فقط · 5 ميغابايت')));
  async function load(file){
    invalidate();feedback.textContent=t('Reading…','جارٍ التحميل…');
    try{
      const rows=await readWorkbook(file),header=Array.from(rows[0],s=>(s||'').toLowerCase());
      const columns=[/^(product|item|description|product description|المنتج|الوصف)$/, /^(quantity|qty|الكمية)$/, /^(unit|uom|الوحدة)$/].map(re=>header.findIndex(x=>re.test(x)));
      if(columns.every(i=>i>=0)){
        rows.shift();
        for(let r=0;r<rows.length;r++){
          const row=rows[r],notes=[];
          row.forEach((v,i)=>{if(!columns.includes(i)&&v)notes.push((header[i]&&!/^(specification|المواصفات)$/.test(header[i])?header[i]+' = ':'')+v)});
          rows[r]=[...columns.map(i=>row[i]||''),notes.join(' · ')];
        }
      }
      text.value=rows.map(row=>row.map(s=>s.replace(/[\t\r\n]/g,' ')).join('\t')).join('\n');
      importButton.click();
    }catch{feedback.textContent=t('Use a values-only XLSX with Product, Quantity and Unit, or paste the rows.','استخدم ملف إكسل بقيم فقط للمنتج والكمية والوحدة أو الصق الصفوف.')}
  }
  spreadsheet.onchange=()=>{if(spreadsheet.files.length)load(spreadsheet.files[0]);spreadsheet.value=''};
  paste.ondragover=e=>e.preventDefault();paste.ondrop=e=>{e.preventDefault();paste.open=true;load(e.dataTransfer.files[0])};
  const drop=el('div','eq-drop'),fileList=el('div','eq-files'),fileStatus=el('small');
  let input;
  function syncFiles(){
    if(!input)return;
    const dt=new DataTransfer();files.forEach(f=>dt.items.add(f.file));input.files=dt.files;
    urls.forEach(url=>URL.revokeObjectURL(url));urls=[];fileList.replaceChildren();
    const total=files.reduce((a,f)=>a+f.file.size,0);
    fileStatus.textContent=files.length+' / 3   ·   '+(total/1e6).toFixed(2)+' / 3 MB';
    files.forEach(({file,category},i)=>{
      const row=el('div','eq-file'),name=el('span','',file.name),cat=el('select');
      cat.setAttribute('aria-label',t('Document category','نوع المستند'));
      for(const c of categories)cat.add(new Option(c,c));cat.value=category;
      cat.onchange=()=>{files[i].category=cat.value;changed()};
      const url=URL.createObjectURL(file);urls.push(url);
      if(/\.(png|jpe?g)$/i.test(file.name)){
        const thumb=el('img');thumb.src=url;thumb.alt='';row.append(thumb);
      }
      row.append(name,cat);
      if(/\.(pdf|png|jpe?g)$/i.test(file.name)&&['application/pdf','image/jpeg','image/png'].includes(file.type)){
        const a=el('a','',t('Preview','معاينة'));a.href=url;a.target='_blank';a.rel='noopener';row.append(a);
      }
      btn(row,'×',()=>{files.splice(i,1);syncFiles()}).setAttribute('aria-label',t('Remove ','حذف ')+file.name);fileList.append(row);
    });
    illustrate();changed();
  }
  const categories=[t('Other','أخرى'),t('Material take-off','قائمة المواد'),t('Drawing','رسم'),t('Data sheet','ورقة بيانات'),t('Vendor list','المورّدون')];
  function addFiles(incoming){
    const proposed=files.concat([...incoming].map(file=>({file,category:categories[0]})));
    const invalid=proposed.length>3||proposed.reduce((a,f)=>a+f.file.size,0)>3000000||proposed.some(f=>!f.file.size||!(/\.(pdf|xlsx|png|jpe?g)$/i.test(f.file.name)));
    if(!invalid)files=proposed;
    syncFiles();
    if(invalid)fileStatus.textContent=t('Files not added. Select up to 3 supported files, 3 MB combined.','لم تُضف الملفات. الحد ثلاثة ملفات مدعومة بمجموع 3 ميغابايت.');
  }
  function attachments(){
    if(input)return;
    input=q('input[type=file]',form);if(!input)return;
    input.closest('label').hidden=true;input.hidden=true;
    for(const n of [fields.name,fields.email]){
      n.closest('label').append(el('small','eq-required',t('Required','مطلوب')));
    }
    drop.append(el('strong','',t('Drop files here','اسحب الملفات هنا')),el('small','','PDF · XLSX · JPG · PNG'));
    btn(drop,t('Choose files','اختر الملفات'),()=>input.click());drop.append(fileStatus);
    person.append(drop,fileList);
    input.onchange=()=>addFiles(input.files);
    drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
    drop.ondragleave=()=>drop.classList.remove('over');
    drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');addFiles(e.dataTransfer.files)};
    addFiles(input.files);
    const fallback=q('.draft-link',form);if(fallback)review.append(fallback);
    send.textContent=t('Send enquiry','إرسال الطلب');
  }
  const schedule=()=>read().lines.map(l=>[tr(l.name),l.qty,tr(l.unit),l.note,tr(l.type||'')]);
  const headings=[t('Product','المنتج'),t('Quantity','الكمية'),t('Unit','الوحدة'),t('Specification','المواصفات'),t('Type','النوع')];
  function documentView(){
    summary.replaceChildren();
    const brand=el('div','eq-brand','Industrial Supplies');brand.append(el('small','',read().reference));
    summary.append(brand,el('h3','',projectName.value||types[kind.value]),el('p','',[company.value,fields.name.value,fields.email.value,phone.value].filter(Boolean).join(' · ')));
    const table=el('table'),header=table.insertRow();
    for(const k of [headings[0],headings[3],headings[1]])header.append(el('th','',k));
    schedule().forEach(([name,qty,unit,note,type],i)=>{
      const row=table.insertRow(),cell=row.insertCell(),l=read().lines[i];
      if(l.key)cell.append(productImage(l.key));
      cell.append(name);row.insertCell().textContent=[type,note].filter(Boolean).join(' · ')||'—';row.insertCell().textContent=qty+' '+unit;
    });
    if(read().lines.length)summary.append(table);
    const info=[...context().slice(1).filter(x=>x!==company.value&&x!==phone.value&&x!==projectName.value&&(projectName.value||x!==types[kind.value])),fields.date.value,fields.location.value,fields.materials.value];
    summary.append(el('p','',info.filter(Boolean).join('\n')));
    if(files.length)summary.append(el('small','',t('Attach files separately for WhatsApp or email drafts.','أرفق الملفات يدوياً عند استخدام واتساب أو مسودة البريد.')));
  }
  btn(exports,t('Print / Save PDF','طباعة / حفظ PDF'),()=>{
    const paper=summary.cloneNode(true);paper.classList.add('eq-paper');document.body.append(paper);
    window.addEventListener('afterprint',()=>paper.remove(),{once:true});window.print();
  });
  btn(exports,t('Export Excel','تنزيل إكسل'),()=>{
    const meta=[...context(),fields.name.value,fields.email.value,fields.location.value,fields.date.value,fields.materials.value];
    download(workbook([[names[0],[headings,...schedule()]],[names[1],meta.filter(Boolean).map((v,i)=>[i+1,v])]],isArabic),read().reference+'.xlsx');
  });
  function changed(e){
    if(e&&(e.target===choose||saves.contains(e.target)||paste.contains(e.target)))return;
    if(pending)return;
    if(sent||send.disabled){
      status.textContent='';
      sent='';receipt.replaceChildren();send.disabled=false;
      send.textContent=form.dataset.enabled?t('Send enquiry','إرسال الطلب'):tr('Open email draft');
    }
  }
  function busy(flag){
    pending=flag;rfq.classList.toggle('eq-busy',flag);
    for(const n of [nav,side,back,review])n.inert=flag;
  }
  let sentBody='';
  function success(ref){
    sentBody=makeBody();
    sent=ref||read().reference;
    receipt.replaceChildren(el('strong','',t('Enquiry submitted','تم إرسال الطلب')),el('p','',(ref?t('Reference','المرجع'):t('Your draft ID','رقم المسودة'))+' · '+sent));
    main.scrollTop=0;
    warning.textContent='';
  }
  form.addEventListener('submit',e=>{
    if(stage!==3||pending||sent){e.preventDefault();e.stopImmediatePropagation();if(stage!==3)go(stage+1);return}
    if(+timing.value===4&&!fields.date.value){
      e.preventDefault();e.stopImmediatePropagation();go(1);warning.textContent=t('Choose a date or another timing option.','اختر تاريخاً أو توقيتاً آخر.');fields.date.focus();return;
    }
    if(!read().lines.length&&!fields.materials.value.trim()){
      e.preventDefault();e.stopImmediatePropagation();go(0);warning.textContent=t('Add materials or enter a project note.','أضف مواد أو اكتب ملاحظة للمشروع.');return;
    }
  },true);
  form.addEventListener('invalid',e=>{
    const to=person.contains(e.target)?2:1;
    if(stage!==to)go(to);
  },true);
  rfq.addEventListener('input',changed);
  rfq.addEventListener('focusin',e=>{
    if(e.target===text&&stage!==0)go(0);
  });
  paste.addEventListener('toggle',()=>{if(paste.open&&stage!==0)go(0)});
  person.addEventListener('input',illustrate);delivery.addEventListener('input',illustrate);
  rfq.addEventListener('keydown',e=>{
    if(e.altKey&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();go(Math.min(3,Math.max(0,stage+(e.key==='ArrowRight'?1:-1))))}
  });
  tools.append(saves,modes);items.append(tools,count,undo,starter,list,find,paste);
  project.append(projectFields,delivery,notes);
  person.append(contact,additions);
  review.append(receipt,summary,exports,bar,q('.sales-address'));
  send.setAttribute('form',form.id);footer.append(send);
  const frame=el('div','eq-frame');main.before(frame);frame.append(head,nav,main,warning,status,footer);
  main.replaceChildren(items,form);form.prepend(project,person,review);
  q('.rfq-steps',rfq)?.remove();
  railBox.after(pager,spin,visual);side.append(ready);
  rfq.classList.add('eq');
  attachments();
  return {render,start,confirmImport,undoable,context,attachments,totals,busy,success};
}
