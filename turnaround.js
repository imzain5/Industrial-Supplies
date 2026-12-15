// Shutdown planning is local. Nothing is sent by the planner.
(()=>{
  const main=document.querySelector('.turnaround');
  if(!main)return;
  const t=(en,ar)=>isArabic?ar:en;
  const $=(s,n=main)=>n.querySelector(s);
  const all=(s,n=main)=>Array.from(n.querySelectorAll(s));
  const make=(tag,cls='',text='')=>{
    const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
  };
  function button(root,label,fn){
    const b=make('button','ta-button',label);b.type='button';b.onclick=fn;root.append(b);return b;
  }
  function link(root,label,href){
    const a=make('a','ta-link',label);a.href=href;root.append(a);return a;
  }
  function field(root,label,input){
    const wrap=make('label','ta-field',label);wrap.append(input);root.append(wrap);return input;
  }
  function picture(file){
    const im=make('img');im.alt='';im.loading='lazy';im.src=file;return im;
  }
  function heading(root,eye,title){
    const head=make('div','sv-head');head.append(make('p','kicker',eye),make('h2','h2',title));root.append(head);
  }
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const clock=$('.tclock'),phase=$('.tc-phase'),stages=all('.tc-labels button');
  const rfq=$('.sv-btns .rfq');
  const plan=make('section','sv-sec ta-plan');plan.id='materials';
  $('#found-work').before(plan);

  // Calendar months, clamped to the last day of the target month.
  function milestone(iso,months){
    const date=new Date(iso+'T00:00:00Z');
    const day=date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth()-months);
    const end=new Date(date);end.setUTCMonth(end.getUTCMonth()+1,0);
    date.setUTCDate(Math.min(day,end.getUTCDate()));
    return date;
  }
  const format=new Intl.DateTimeFormat(isArabic?'ar-AE':'en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC',calendar:'gregory'});
  const hero=$('.sv-hero'),inner=$('.inner',hero),copy=make('div','ta-copy');
  copy.append(...inner.children);inner.append(copy);
  const face=make('div','ta-face'),dial=make('div','ta-dial'),centre=make('div','ta-centre');
  const time=make('b'),unit=make('span'),name=make('strong'),caption=make('small');
  face.append(dial);dial.append(centre);inner.append(face);
  centre.append(caption,time,unit,name);
  const dots=stages.map((b,i)=>{
    const marker=button(dial,'0'+(i+1),()=>b.click());
    marker.style.setProperty('--angle',(-124+i*62)+'deg');
    marker.setAttribute('aria-label',tr(b.textContent));return marker;
  });
  link(face,t('Explore the timeline ↓','استكشف الجدول الزمني ↓'),'#clock');
  const nav=make('div','ta-nav');hero.after(nav);
  link(nav,t('Timeline','الجدول الزمني'),'#clock');
  link(nav,t('Plan materials','تخطيط المواد'),'#materials');
  link(nav,t('Delivery journey','رحلة التوريد'),'#delivery');
  link(nav,t('Documents','المستندات'),'#documents');
  const urgentText=t('Urgent request','طلب عاجل');
  function review(urgent){
    rfq.click();
    const note=document.querySelector('#rfq-form textarea[name=materials]');
    const existing=note.value.split('\n');
    const extra=[];
    if(urgent)extra.push(t('Urgent turnaround request · Please confirm availability and earliest delivery.','طلب عاجل للصيانة الدورية · يرجى تأكيد التوفر وأقرب موعد للتسليم.'));
    if(date.value&&date.validity.valid){
      const line=t('Planned shutdown','موعد التوقف المخطط')+' · '+date.value;
      try{
        const idx=existing.indexOf(sessionStorage.getItem('ta-added-date'));
        if(idx>=0)existing[idx]=line;
        sessionStorage.setItem('ta-added-date',line);
      }catch{}
      extra.push(line);
    }
    const additions=extra.filter(l=>!existing.includes(l));
    if(additions.length||existing.join('\n')!==note.value){
      note.value=[...existing,...additions].join('\n').trim();
      note.dispatchEvent(new Event('input',{bubbles:true}));
    }
  }
  button(nav,urgentText,()=>review(true));
  const calendar=make('div','ta-calendar'),date=field(calendar,t('Planned shutdown date','تاريخ التوقف المخطط'),make('input'));
  date.type='date';date.min='1901-01-01';date.max='9999-12-31';
  const target=make('strong'),guide=make('div');
  target.setAttribute('aria-live','polite');
  guide.append(target,make('small','',t('Indicative milestones only. Delivery dates are agreed separately.','مواعيد استرشادية فقط. تُحدّد مواعيد التسليم بشكل منفصل.')));
  calendar.append(guide);
  button(calendar,t('Plan materials ↓','تخطيط المواد ↓'),()=>{location.hash='materials'});
  clock.append(calendar);
  function refresh(){
    const i=stages.findIndex(b=>b.getAttribute('aria-current')==='true');
    if(i<0)return;
    dots.forEach((m,j)=>m.setAttribute('aria-pressed',String(i===j)));
    dial.style.setProperty('--angle',(-124+i*62)+'deg');
    time.textContent=tr($('.tc-read').firstChild.textContent);
    unit.textContent=tr($('.tc-read small').textContent);
    name.textContent=tr(stages[i].textContent);
    caption.textContent=t('Turnaround','الصيانة الدورية')+'  /  0'+(i+1);
    target.textContent=!date.value||!date.validity.valid?t('See the dates for each stage','اعرض تواريخ كل مرحلة'):
      name.textContent+' · '+(i===4?t('After restart','بعد إعادة التشغيل'):format.format(milestone(date.value,[12,6,1,0][i])));
  }
  try{date.value=sessionStorage.getItem('ta-date')||''}catch{}
  date.oninput=()=>{
    try{sessionStorage.setItem('ta-date',date.value)}catch{}
    refresh();
  };
  new MutationObserver(refresh).observe(phase,{childList:true});refresh();
  const rush=make('div','ta-rush');
  button(rush,urgentText+' ↗',()=>review(true));
  rush.append(make('small','',t('Review the draft before sending. Availability and delivery require confirmation.','راجع المسودة قبل الإرسال. يتطلب التوفر والتسليم تأكيداً.')));
  $('.callbar').after(rush);

  // Reuse the existing inspection viewer and shared shortlist.
  heading(plan,t('Material planning','تخطيط المواد'),t('Build your work pack.','جهّز حزمة العمل.'));
  const layout=make('div','ta-layout'),stage=make('div','ta-stage'),panel=make('form','ta-panel');
  layout.append(stage,panel);plan.append(layout);
  const image=picture('studio/valves-1.webp'),stageName=make('b'),stageBar=make('div','ta-stagebar');
  stageBar.append(stageName);stage.append(image,stageBar);
  const key=field(panel,t('Product range','فئة المنتج'),make('select'));
  productIndex.forEach(p=>key.add(new Option(tr(p.name),p.key)));
  key.value='valves';
  const actions=make('div','ta-actions');panel.append(actions);
  const pair=make('div','ta-pair');panel.append(pair);
  const qty=field(pair,t('Quantity','الكمية'),make('input'));
  Object.assign(qty,{type:'number',min:'.001',max:'999999',step:'any',value:1,required:true});
  const measure=field(pair,t('Unit','الوحدة'),make('select'));
  ['pcs','m','kg','sets','m²'].forEach(u=>measure.add(new Option(tr(u),u)));
  const spec=field(panel,t('Size, grade and requirements','المقاس والدرجة والمتطلبات'),make('textarea'));
  spec.rows=2;spec.maxLength=300;
  const add=make('button','ta-primary',t('Add to work pack +','أضف إلى حزمة العمل +'));
  add.type='submit';panel.append(add);
  const info=make('small','',t('Illustrative views. Confirm dimensions and compatibility with your project team.','صور توضيحية. تحقّق من الأبعاد والتوافق مع فريق المشروع.'));
  panel.append(info);
  let workspace;
  function select(){
    const p=productIndex.find(p=>p.key===key.value);
    image.src='studio/'+p.key+'-1.webp';image.alt=stageName.textContent=tr(p.name);
    actions.replaceChildren();
    if(workspace){
      workspace.bookmark(actions,p);actions.append(workspace.pick(p));workspace.update();
    }
    link(actions,t('Specifications ↗','المواصفات ↗'),p.key+'.html');
    if(!reduced.matches)image.animate([{opacity:.4,transform:'scale(.96)'},{opacity:1,transform:'scale(1)'}],{duration:400});
  }
  key.onchange=()=>{
    measure.value=key.value==='pipes'?'m':'pcs';select();
  };
  main.addEventListener('inspection-ready',e=>{
    workspace=e.detail;
    layout.before(workspace.tools);
    button(stageBar,t('Inspect in 3D','استعراض ثلاثي الأبعاد'),()=>workspace.open(key.value));
    select();
  },{once:true});
  select();
  const storage='is-turnaround-pack-v1';
  const valid=l=>l&&productIndex.some(p=>p.key===l.key)&&Number.isFinite(l.qty)&&l.qty>=.001&&l.qty<=999999&&
    Array.from(measure.options).some(o=>o.value===l.unit)&&typeof l.note==='string'&&l.note.length<=300;
  let lines=[];
  try{
    const data=JSON.parse(localStorage.getItem(storage)||'[]');
    if(Array.isArray(data))lines=data.filter(valid).slice(0,100);
  }catch{}
  const basket=make('div','ta-list'),status=make('p','ta-status'),queue=make('div','ta-queue');
  status.setAttribute('role','status');plan.append(status,basket,queue);
  function move(urgent){
    if(!window.addTurnaroundDraft(lines)){
      status.textContent=t('Your enquiry can hold up to 100 items. Review the existing list first.','الحد الأقصى 100 بند. راجع الطلب الحالي أولاً.');return;
    }
    lines=[];render();review(urgent);
  }
  const transfer=button(queue,t('Move to enquiry →','نقل إلى طلب التسعير →'),()=>move(false));
  const rushTransfer=button(queue,t('Move as urgent','نقل كطلب عاجل'),()=>move(true));
  button(queue,t('Review enquiry','مراجعة الطلب'),()=>review(false));
  function render(){
    basket.replaceChildren();
    transfer.disabled=rushTransfer.disabled=!lines.length;
    let saved=true;
    try{localStorage.setItem(storage,JSON.stringify(lines))}catch{saved=false}
    status.textContent=lines.length?(lines.length+' · '+(saved?t('Saved in this browser','محفوظ في هذا المتصفح'):t('In this tab only','في علامة التبويب هذه فقط'))):t('Your work pack is empty.','حزمة العمل فارغة.');
    lines.forEach((l,i)=>{
      const row=make('div','ta-line'),text=make('div'),title=tr(productIndex.find(p=>p.key===l.key).name);
      text.append(make('b','',title),make('small','',l.note));
      row.append(text,make('span','',l.qty+' '+tr(l.unit)));
      button(row,t('Remove','حذف'),()=>{lines.splice(i,1);render()}).setAttribute('aria-label',t('Remove ','حذف ')+title);
      basket.append(row);
    });
  }
  panel.onsubmit=e=>{
    e.preventDefault();
    if(lines.length>=100){status.textContent=t('Maximum 100 items','الحد الأقصى 100 بند');return}
    lines.push({key:key.value,qty:qty.valueAsNumber,unit:measure.value,note:spec.value.trim()});
    spec.value='';qty.value=1;render();
  };
  render();

  const journey=make('section','sv-sec ta-journey');journey.id='delivery';
  $('#found-work').after(journey);
  heading(journey,t('Procurement','المشتريات'),t('From enquiry to handover.','من الاستفسار إلى التسليم.'));
  const chapters=[
    ['about-hero',t('Enquiry','الاستفسار'),t('Share the material list, required date and site. Identify items that could hold up the work.','أرسل قائمة المواد والتاريخ المطلوب والموقع، وحدّد البنود التي قد تؤخّر العمل.')],
    ['careers-work',t('Sourcing','التوريد'),t('Review the proposed manufacturer, specification and lead time for each line before placing the order.','راجع المصنّع المقترح والمواصفات ومهلة التوريد لكل بند قبل تقديم الطلب.')],
    ['about-inspection',t('Inspection','الفحص'),t('Match material markings with the certificates and check agreed inspection records before release.','طابق علامات المواد مع الشهادات وراجع سجلات الفحص المتفق عليها قبل الشحن.')],
    ['about-logistics',t('Delivery','التسليم'),t('Confirm the delivery point, packing list and receiving contact for each shipment.','أكّد نقطة التسليم وقائمة التعبئة وبيانات المستلم لكل شحنة.')],
    ['project-habshan',t('Handover','الإقفال'),t('Reconcile delivered quantities with the order and collect the final documentation for your records.','طابق الكميات المستلمة مع الطلب واجمع المستندات النهائية لسجلاتك.')]
  ];
  const film=make('div','ta-film'),shot=picture('media/about-hero.jpg'),story=make('div','ta-story'),step=make('small'),title=make('h3'),body=make('p'),strip=make('div','ta-strip');
  story.setAttribute('aria-live','polite');story.append(step,title,body);film.append(shot,story);journey.append(film,strip);
  const slides=chapters.map(([file,label,copy],i)=>button(strip,label,()=>{
    slides.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    shot.src='media/'+file+'.jpg';step.textContent='0'+(i+1)+'  /  05';title.textContent=label;body.textContent=copy;
    if(!reduced.matches){
      shot.animate([{transform:'scale(1.08)'},{transform:'scale(1)'}],{duration:1400,easing:'ease-out'});
      story.animate([{opacity:.2,transform:'translateY(14px)'},{opacity:1,transform:'translateY(0)'}],{duration:400});
    }
  }));
  slides[0].click();

  const check=make('div','ta-check'),progress=make('strong'),bar=make('progress');
  const send=$('.send');send.before(check);
  check.append(progress,bar);link(check,t('Quality & traceability ↗','الجودة والتتبّع ↗'),'about.html#quality');
  const rows=all('.send>div');bar.max=rows.length;
  const boxes=rows.map((row,i)=>{
    const input=make('input');input.type='checkbox';
    const wrap=make('label');wrap.append(input,...row.childNodes);row.append(wrap);
    try{input.checked=sessionStorage.getItem('ta-doc-'+i)==='1'}catch{}
    input.onchange=()=>{try{sessionStorage.setItem('ta-doc-'+i,input.checked?'1':'0')}catch{}count()};
    return input;
  });
  function count(){
    bar.value=boxes.filter(b=>b.checked).length;
    progress.textContent=t('Ready to share','جاهز للمشاركة')+' · '+bar.value+' / '+bar.max;
    bar.setAttribute('aria-label',progress.textContent);
  }
  count();
  const handover=make('div','ta-handover');
  send.after(handover);
  handover.append(make('h3','',t('Traceability at handover','تتبّع المواد عند التسليم')));
  const records=[
    t('Line references and packing list','مراجع البنود وقائمة التعبئة'),
    t('Heat numbers and matching mill certificates','أرقام الصهر وشهادات المصنع المطابقة'),
    t('Inspection reports required by the order','تقارير الفحص المطلوبة بموجب أمر الشراء')
  ];
  const pack=make('ul');
  records.forEach(r=>pack.append(make('li','',r)));
  handover.append(pack);
  button(handover,t('Download checklist ↓','تنزيل قائمة التحقق ↓'),()=>{
    const text=['Industrial Supplies',tr('Shutdowns and turnarounds'),date.value,'',
      ...rows.map((row,i)=>(boxes[i].checked?'[x] ':'[ ] ')+$('b',row).textContent+' — '+$('span',row).textContent),
      '',$('h3',handover).textContent,...records.map(r=>'[ ] '+r)].join('\n');
    const a=make('a');
    a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/plain;charset=utf-8'}));
    a.download='Industrial-Supplies-Turnaround.txt';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  });
})();
