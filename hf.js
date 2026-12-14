(() => {
  const $ = (q, root=document) => root.querySelector(q);
  const ar = document.documentElement.lang === 'ar';
  const t = (en,arabic) => ar ? arabic : en;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const el = (tag,cls,text) => {
    const n=document.createElement(tag);
    n.className=cls;
    if(text) n.textContent=text;
    return n;
  };
  const button = (root,label,action,short=label) => {
    const b=el('button','hf-btn',short);
    b.type='button'; b.title=label; b.setAttribute('aria-label',label);
    b.onclick=action; root.append(b); return b;
  };
  const pressed=(b,on)=>b.setAttribute('aria-pressed',String(on));
  function scene(canvas,plant=false){
    try{return window.hfModel(canvas,plant)}catch{return null}
  }
  function tween(duration,step){
    let id, start=performance.now();
    function run(now){
      const f=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/duration));
      step(f*f*(3-2*f));
      if(f<1)id=requestAnimationFrame(run);
    }
    run(start);
    return ()=>cancelAnimationFrame(id);
  }
  const hero=$('.hf-flange');
  function inspector(){
    const svg=$('svg',hero), replay=$('button',hero);
    const stage=el('div','hf-stage');
    const canvas=el('canvas','hf-object');
    const draw=scene(canvas);
    if(!draw)return;
    const hint=t('Drag to rotate · Illustrative model','اسحب للتدوير · نموذج توضيحي');
    canvas.tabIndex=0; canvas.setAttribute('aria-label',hint+' · '+t('Arrow keys to rotate','مفاتيح الأسهم للتدوير'));
    stage.append(canvas,el('small','hf-hint',hint));
    svg.before(stage); svg.style.display='none';
    hero.classList.add('hf-ready');
    const bar=el('div','hf-bar');
    stage.after(bar);
    const initial={yaw:-.68,pitch:.34,scale:.89,spread:0,cut:false,tone:0};
    const state={...initial};
    const render=()=>draw(state);
    let motion=()=>{}, paint=()=>{}, pointer;
    function zoom(step){state.scale=Math.max(.45,Math.min(1.85,state.scale+step));render()}
    const cut=button(bar,t('Cutaway','مقطع'),()=>{state.cut=!state.cut;pressed(cut,state.cut);render()});
    const split=button(bar,t('Explode','تفكيك'),()=>{
      motion();
      const on=split.getAttribute('aria-pressed')!=='true';
      pressed(split,on);
      const from=state.spread, angle=state.yaw;
      motion=tween(600,f=>{
        state.spread=from+((on ? .43 : 0)-from)*f;
        state.yaw=angle+((on?-.89:initial.yaw)-angle)*f;render();
      });
    });
    const finish=button(bar,t('Graphite finish','لون غرافيتي'),()=>{
      state.tone=1-state.tone;pressed(finish,state.tone);render();
    });
    button(bar,t('Zoom out','تصغير'),()=>zoom(-.15),'−');
    button(bar,t('Zoom in','تكبير'),()=>zoom(.15),'+');
    function reset(){
      motion(); Object.assign(state,initial);
      [cut,split,finish].forEach(b=>pressed(b,false));render();
    }
    button(bar,t('Reset view','إعادة ضبط العرض'),reset,'↺');
    const diagram=button(bar,t('Diagram','الرسم'),()=>{
      const flat=!stage.hidden;
      stage.hidden=flat;svg.style.display=flat?'block':'none';
      pressed(diagram,flat);
      for(const b of bar.children)if(b!==diagram)b.disabled=flat;
      if(!flat)render();
    });
    [cut,split,finish,diagram].forEach(b=>pressed(b,false));
    canvas.onpointerdown=e=>{
      motion(); pointer=e;canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{
      if(pointer?.pointerId!==e.pointerId)return;
      state.yaw+=(e.clientX-pointer.clientX)*.012;
      state.pitch+=(e.clientY-pointer.clientY)*.012;
      pointer=e;render();
    };
    canvas.onlostpointercapture=()=>pointer=null;
    canvas.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;
      motion();e.preventDefault();
      state.yaw+=e.key==='ArrowLeft'?-.18:e.key==='ArrowRight' ? .18 : 0;
      state.pitch+=e.key==='ArrowUp'?-.18:e.key==='ArrowDown' ? .18 : 0;render();
    };
    function colour(){
      paint();state.dye=0;render();
      paint=tween(2350,f=>{state.dye=Math.max(0,(f-.18)/.82);render()});
    }
    replay.addEventListener('click',()=>{
      if(reduced.matches) {state.dye=0;render()}
    });
    const observer=new MutationObserver(()=>{if(hero.classList.contains('hit'))colour()});
    observer.observe(hero,{attributes:true,attributeFilter:['class']});
    if(hero.classList.contains('hit'))colour();
    new ResizeObserver(render).observe(canvas);
    canvas.addEventListener('webglcontextlost',()=>{svg.style.display='';stage.remove();bar.remove();hero.classList.remove('hf-ready');observer.disconnect()});
    motion=tween(1500,f=>{state.yaw=initial.yaw+.48*(1-f);render()});
  }

  function tour(){
    const map=$('.unit-map'),chips=[...document.querySelectorAll('.unit-chips button')];
    if(chips.length!==7)return;
    const pane=el('div','hf-plant');
    const canvas=el('canvas','');
    const draw=scene(canvas,true);
    const line=el('div','hf-tour');
    const nav=el('div','hf-steps');
    const label=el('b','');
    const tools=el('div','hf-modes');
    line.append(tools,nav);map.before(line,pane);
    const view={yaw:-.42,pitch:.45,scale:.248,center:[0,1.35,0],focus:2};
    let current=1, flat=!draw, stop=()=>{};
    const marks=chips.map((b,i)=>button(pane,b.textContent,()=>visit(i),String(i+1)));
    const caption=el('small','hf-caption',t('Illustrative layout · Use the diagram for flow paths','تصوّر توضيحي · راجع الرسم لمعرفة مسارات التدفق'));
    pane.prepend(canvas);pane.append(caption);
    function render(){
      if(flat)return;
      draw(view).forEach(([x,y],i)=>{
        marks[i].style.left=x+'%';marks[i].style.top=y+'%';
      });
    }
    function update(){
      current=chips.findIndex(b=>b.getAttribute('aria-pressed')==='true');
      if(current<0)return;
      label.textContent='0'+(current+1)+' / 07';
      marks.forEach((m,i)=>pressed(m,i===current));
      view.focus=current+1;
      const active=chips[current];
      if(chips[0].parentElement.scrollWidth>chips[0].parentElement.clientWidth){
        const strip=active.parentElement;
        strip.scrollBy({left:active.getBoundingClientRect().left-strip.getBoundingClientRect().left+(active.offsetWidth-strip.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'});
      }
      const from=view.yaw, to=-.42+(current-3)*.047;
      stop();stop=tween(520,f=>{view.yaw=from+(to-from)*f;render()});
    }
    function visit(i){
      chips[(i+7)%7].click();
    }
    button(nav,t('Previous area','المنطقة السابقة'),()=>visit(current-1),ar?'→':'←');
    nav.append(label);
    button(nav,t('Next area','المنطقة التالية'),()=>visit(current+1),ar?'←':'→');
    const mode=button(tools,t('3D model','نموذج ثلاثي الأبعاد'),()=>switchView(false));
    const scheme=button(tools,t('Flow diagram','مخطط التدفق'),()=>switchView(true));
    function switchView(isFlat){
      flat=isFlat;overview.textContent=flat?original:tourCopy;
      pane.hidden=flat;map.hidden=!flat;
      pressed(mode,!flat);pressed(scheme,flat);
      render();
    }
    const overview=$('#unit .lede');
    const original=overview.textContent;
    const tourCopy=t('Choose a numbered area or use the arrows to explore the seven areas and see the materials we supply. Switch to the flow diagram to trace the gold acid loop.',
      'اختر رقمًا أو استخدم الأسهم لاستكشاف المناطق السبع والمواد التي نورّدها. انتقل إلى مخطط التدفق لتتبّع مسار الحمض باللون الذهبي.');
    if(!draw)tools.hidden=true;
    canvas.addEventListener('webglcontextlost',()=>{switchView(true);tools.hidden=true});
    new MutationObserver(update).observe($('.unit-panel'),{childList:true});
    new ResizeObserver(render).observe(canvas);
    switchView(flat);update();
  }
  function report(){
    const form=$('.chk-cert');
    const status=$('.chk-verdict');
    const download=button($('.chk-out'),t('Download screening summary','تنزيل ملخص الفحص'),()=>{
      if(status.classList.contains('incomplete'))return;
      const lines=['Industrial Supplies (FZE)',t('HF certificate screening','فحص شهادة المواد لخدمة HF'),
        new Date().toISOString().slice(0,10),$('.heat-mode').textContent,
        t('Values by weight (%)','القيم كنسبة مئوية بالوزن'),
        ...[...form.querySelectorAll('input')].map(v=>v.name+' = '+v.value.trim()),
        '',...[...document.querySelectorAll('.chk-r')].map(r=>$('.lab',r).firstChild.textContent+'  '+$('.val',r).textContent),
        '',status.textContent,$('.chk-out .sv-note').textContent];
      const a=el('a','');
      a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\n')],{type:'text/plain;charset=utf-8'}));
      a.download='Industrial-Supplies-HF-screening.txt';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    });
    // Mirrors the five display rows in services.js. Calculations stay in the checker.
    const inputs=['Cu Ni','Cu Ni Cr','C','C Mn Cr Mo V Ni Cu','V Nb'];
    const parts=[];
    document.querySelectorAll('.chk-r').forEach((row,i)=>{
      const group=el('details','hf-values');
      group.append(el('summary','',t('Review inputs','مراجعة القيم')));
      for(const name of inputs[i].split(' ')){
        const field=form.elements[name];
        const item=button(group,t('Edit ','تعديل ')+name,()=>field.focus());
        item.dir='ltr';
        parts.push([item,field]);
      }
      row.append(group);
    });
    const sync=()=>{
      download.disabled=status.classList.contains('incomplete');
      for(const [item,field] of parts)item.textContent=field.name+'  '+field.value.trim()+'%';
    };
    new MutationObserver(sync).observe(status,{attributes:true,attributeFilter:['class']});sync();
  }
  function record(){
    const box=$('.case').parentElement;
    box.id='record';
    const time=el('div','hf-record');
    const years=['1973','2019','2022'];
    const texts=[t('Elbow installed','تركيب الكوع'),t('Philadelphia refinery incident','حادث مصفاة فيلادلفيا'),t('CSB report published','صدور تقرير مجلس السلامة الكيميائية')];
    const detail=el('p','hf-event');
    detail.setAttribute('aria-live','polite');
    const copy=[t('The elbow entered service in the refinery’s HF alkylation unit.','بدأ استخدام الكوع في وحدة الألكلة بحمض HF بالمصفاة.'),
      t('In June, the elbow ruptured after 46 years in service.','في يونيو تمزّق الكوع بعد ٤٦ عامًا من الخدمة.'),
      t('On 11 October the US Chemical Safety Board released its findings.','في ١١ أكتوبر نشر مجلس السلامة الكيميائية الأمريكي نتائج تحقيقه.')];
    const steps=years.map((y,i)=>{
      const b=button(time,y+' · '+texts[i],()=>select(i),y);
      b.append(el('small','',texts[i]));return b;
    });
    function select(i){
      steps.forEach((b,j)=>pressed(b,i===j));
      detail.textContent=copy[i];
    }
    box.append(time,detail);select(0);
    const reveal=new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting){time.classList.add('arrived');reveal.disconnect()}
    });
    reveal.observe(time);
  }
  function gallery(){
    document.querySelectorAll('#range .sv-card').forEach(a=>{
      const key=a.getAttribute('href').split('.')[0];
      const image=el('img','hf-thumb');
      image.loading='lazy'; image.alt=''; image.src='studio/'+key+'-1.webp';
      a.prepend(image);
    });
  }
  inspector();tour();report();record();gallery();
})();
