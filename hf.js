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
        marks[i].hidden=x<3||x>97||y<4||y>91;
        marks[i].style.left=x+'%';marks[i].style.top=y+'%';
      });
    }
    function update(){
      current=chips.findIndex(b=>b.getAttribute('aria-pressed')==='true');
      if(current<0)return;
      label.textContent='0'+(current+1)+' / 07';
      marks.forEach((m,i)=>pressed(m,i===current));
      view.focus=current+1;products();
      const active=chips[current];
      if(chips[0].parentElement.scrollWidth>chips[0].parentElement.clientWidth){
        const strip=active.parentElement;
        strip.scrollBy({left:active.getBoundingClientRect().left-strip.getBoundingClientRect().left+(active.offsetWidth-strip.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'});
      }
      const from=view.yaw, to=running?[-.25,-.66,.33,-.58,.42,-.22,.75][current]:-.42+(current-3)*.047;
      const basePitch=view.pitch;
      const origin=view.center,zoom=view.zoom||1;
      const dest=closeUp?draw.sites[current]:[0,1.35,0];
      stop();stop=tween(running?1800:740,f=>{
        if(running)view.pitch=basePitch+([.35,.52,.28,.3,.51,.42,.36][current]-basePitch)*f;
        view.yaw=from+(to-from)*f;
        view.center=origin.map((v,i)=>v+(dest[i]-v)*f);
        view.zoom=zoom+((closeUp?1.72:1)-zoom)*f;
        render();
      });
    }
    function visit(i){
      chips[(i+7)%7].click();
    }
    button(nav,t('Previous area','المنطقة السابقة'),()=>visit(current-1),ar?'→':'←');
    nav.append(label);
    button(nav,t('Next area','المنطقة التالية'),()=>visit(current+1),ar?'←':'→');
    const mode=button(tools,t('Cinematic','سينمائي'),()=>switchView(false));
    const blue=button(tools,t('Blueprint','مخطط هندسي'),()=>switchView(false,true));
    const scheme=button(tools,t('Flow diagram','مخطط التدفق'),()=>switchView(true));
    function switchView(isFlat,ink=false){
      view.xray=0;pressed(ghost,false);
      view.blueprint=Number(ink);
      lights.hidden=dock.hidden=isFlat;
      if(isFlat)pause();
      pane.classList.toggle('blueprint',ink);
      pressed(blue,ink);
      flat=isFlat;overview.textContent=flat?original:tourCopy;
      pane.hidden=flat;map.hidden=!flat;focus.hidden=flat;
      pressed(mode,!flat&&!ink);pressed(scheme,flat);
      render();
    }
    const overview=$('#unit .lede');
    const original=overview.textContent;
    const tourCopy=t('Choose a numbered area or use the arrows to explore the seven areas and see the materials we supply. Switch to the flow diagram to trace the gold acid loop.',
      'اختر رقمًا أو استخدم الأسهم لاستكشاف المناطق السبع والمواد التي نورّدها. انتقل إلى مخطط التدفق لتتبّع مسار الحمض باللون الذهبي.');
    let closeUp=false,last;
    const focus=button(tools,t('Detail','تفاصيل'),()=>{closeUp=!closeUp;pressed(focus,closeUp);update()});
    const deck=map.parentElement;
    const full=button(nav,t('Expand view','توسيع العرض'),()=>{
      if(document.fullscreenElement)document.exitFullscreen();
      else deck.requestFullscreen().catch(()=>{full.hidden=true});
    },'⛶');
    full.hidden=!deck.requestFullscreen;
    document.addEventListener('fullscreenchange',()=>{pressed(full,document.fullscreenElement===deck);render()});
    canvas.tabIndex=0;
    canvas.setAttribute('aria-label',t('Drag or use arrow keys to orbit','اسحب أو استخدم الأسهم للتدوير'));
    function orbit(dx,dy){
      pause();stop();view.yaw+=dx;view.pitch=Math.min(1.3,Math.max(.05,view.pitch+dy));render();
    }
    canvas.onpointerdown=e=>{pause();last=e;canvas.setPointerCapture(e.pointerId)};
    canvas.onpointermove=e=>{
      if(!last)return;
      orbit((e.clientX-last.clientX)*.006,(e.clientY-last.clientY)*.005);last=e;
    };
    canvas.onlostpointercapture=()=>last=null;
    canvas.onkeydown=e=>{
      const key={ArrowUp:[0,.12],ArrowDown:[0,-.12],ArrowLeft:[-.18,0],ArrowRight:[.18,0]}[e.key];
      if(key){e.preventDefault();orbit(...key)}
    };
    marks.forEach((b,i)=>{
      b.onpointerenter=()=>{view.hover=i+1;render()};
      b.onpointerleave=()=>{view.hover=0;render()};
    });
    const lights=el('div','ex-lights'),dock=el('div','ex-dock'),film=el('div','ex-film');
    const strip=el('div','ex-products'),area=el('strong',''),timeline=el('progress','');
    timeline.max=7;
    const modeNames=[t('Day','نهار'),t('Golden hour','الغروب'),t('Night','ليل'),t('Studio','استوديو')];
    let timer=0,lighting=()=>{},paused=false,running=false;
    const presets=[[0,0,0],[1,0,0],[0,1,0],[0,0,1]];
    const options=modeNames.map((s,i)=>button(lights,s,()=>light(i)));
    function light(i){
      if(flat||view.blueprint)switchView(false);
      options.forEach((b,k)=>pressed(b,k===i));
      const props=['warmth','night','studio'],initial=props.map(p=>view[p]||0);
      pane.dataset.light=i;
      lighting();lighting=tween(700,f=>{
        props.forEach((p,k)=>view[p]=initial[k]+(presets[i][k]-initial[k])*f);
        render();
      });
    }
    const ghost=button(tools,t('X-ray','أشعة'),()=>{
      const enable=!view.xray;
      switchView(false);view.xray=Number(enable);pressed(ghost,enable);
      pressed(mode,!enable);render();
    });
    const tourButton=button(dock,t('Start guided tour','ابدأ الجولة'),()=>{
      if(running){pause();return}
      if(flat)switchView(false);
      running=true;
      if(!paused){closeUp=true;pressed(focus,true);visit(0)}
      paused=false;state();schedule();
    });
    const exit=button(dock,t('End tour','إنهاء الجولة'),reset);
    const skip=button(dock,t('Next stop','المحطة التالية'),()=>{
      if(current===6){reset();return}
      visit(current+1);if(running)schedule();
    });
    button(dock,t('Zoom in','تكبير'),()=>scale(1.2),'+');
    button(dock,t('Zoom out','تصغير'),()=>scale(.83),'−');
    button(dock,t('Reset','إعادة ضبط'),reset);
    button(dock,t('Rotate left','تدوير لليسار'),()=>orbit(-.25,0),'↶');
    button(dock,t('Rotate right','تدوير لليمين'),()=>orbit(.25,0),'↷');
    function scale(k){pause();stop();view.zoom=Math.max(.8,Math.min(3.3,(view.zoom||1)*k));render()}
    function state(){
      const label=running?t('Pause tour','أوقف الجولة مؤقتاً'):paused?t('Resume tour','متابعة الجولة'):t('Start guided tour','ابدأ الجولة');
      tourButton.textContent=tourButton.title=label;
      tourButton.setAttribute('aria-label',label);
      skip.hidden=exit.hidden=!running&&!paused;
      film.classList.toggle('playing',running);
    }
    function pause(){
      if(!running)return;
      clearTimeout(timer);running=false;paused=true;stop();state();
    }
    function reset(){
      clearTimeout(timer);running=paused=closeUp=false;state();pressed(focus,false);
      view.pitch=.45;view.yaw=-.42;view.zoom=1;view.center=[0,1.35,0];
      switchView(false);light(0);update();
    }
    function schedule(){
      clearTimeout(timer);
      timer=setTimeout(()=>{
        if(!running)return;
        if(current===6){reset();return}
        visit(current+1);schedule();
      },6500);
    }
    function products(){
      area.textContent=chips[current].textContent;timeline.value=current+1;
      strip.replaceChildren();
      for(const a of document.querySelectorAll('.unit-panel a')){
        const key=a.getAttribute('href').split('.')[0];
        const title=$('b',a).textContent;
        const choice=button(strip,title,async()=>{
          pause();
          if(document.fullscreenElement===deck)await document.exitFullscreen();
          const event=new CustomEvent('exhibit-inspect',{detail:key,cancelable:true});
          if(document.dispatchEvent(event))location.href=a.href;
        });
        const img=el('img','');img.src='studio/'+key+'-1.webp';img.loading='lazy';img.alt='';
        choice.prepend(img);choice.append(el('span','','↗'));
      }
    }
    film.append(area,timeline);pane.before(lights);pane.after(film,dock,strip);
    state();pressed(options[0],true);
    for(const b of [...chips,...marks,...nav.querySelectorAll('button'),...tools.querySelectorAll('button')]){
      b.addEventListener('click',e=>{if(e.isTrusted)pause()});
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
    new IntersectionObserver(([e])=>{if(!e.isIntersecting)pause()}).observe(deck);
    const viaGlobe=new URLSearchParams(location.search).get('journey')==='1';
    if(viaGlobe&&draw){
      const back=el('a','ex-back',t('← Return to globe','العودة إلى الكرة الأرضية →'));
      back.href='projects.html'+(ar?'?lang=ar':'')+'#footprint';line.prepend(back);
      pane.classList.add('ex-arrival');
      light(1);
      requestAnimationFrame(()=>deck.scrollIntoView({block:'center',behavior:'instant'}));
    }
    if(!draw)tools.hidden=true;
    canvas.addEventListener('webglcontextlost',()=>{closeUp=false;switchView(true);tools.hidden=true});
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
        '',status.textContent,$('.chk-out .sv-note').textContent,...passportLines()];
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
    new MutationObserver(sync).observe(status,{childList:true,attributes:true,attributeFilter:['class']});sync();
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
  function exhibit(){
    const main=$('.hf-page');
    const list=(s,n=main)=>[...n.querySelectorAll(s)];
    const link=(root,label,href)=>{
      const a=el('a','',label);a.href=href;root.append(a);return a;
    };
    const ranges=list('#range .sv-card');
    const card=id=>ranges.find(a=>a.getAttribute('href')===id+'.html');
    const title=id=>$('b',card(id)).textContent;
    const header=(root,key,name)=>{
      root.append(el('p','kicker',key),el('h2','h2',name));
    };
    const assembly=el('section','sv-sec hx-assembly');
    assembly.id='assembly';
    $('#check').before(assembly);
    const intro=el('div','hx-intro'),scene=el('div','hx-scene'),controls=el('div','hx-control');
    assembly.append(intro,scene,controls);
    header(intro,t('Assembly study','دراسة التجميع'),t('Inside the joint.','داخل الوصلة.'));
    button(intro,t('Build an assembly','تكوين مجموعة'),()=>{
      const b=$('#range .ws-builder');
      if(b)b.click();else location.hash='range';
    });
    const canvas=el('canvas','');
    const fallback=el('img','');
    fallback.src='studio/flanges-1.webp';fallback.loading='lazy';fallback.alt=title('flanges');
    scene.append(fallback,canvas);
    const slider=el('input','');slider.type='range';slider.min=0;slider.max=100;slider.value=0;
    slider.setAttribute('aria-label',t('Separate components','فصل المكونات'));
    controls.append(el('span','',t('Assembled','مجمّعة')),slider,el('span','',t('Exploded','مفكّكة')));
    const parts=el('div','hx-parts');assembly.append(parts);
    const keys=['pipes','flanges','gaskets','fasteners','valves'];
    const state={yaw:-.3,pitch:.25,zoom:1.2,gap:0,tint:[.96,.99,1.04],selected:0};
    const leader=el('span','hx-leader');
    leader.hidden=true;scene.append(leader);
    keys.forEach((id,i)=>{
      const a=link(parts,'0'+(i+1)+'  '+title(id),id+'.html');
      const highlight=n=>{state.selected=n;paint()};
      a.onpointerenter=a.onfocus=()=>highlight(i+1);
      a.onpointerleave=a.onblur=()=>highlight(0);
    });
    assembly.append(el('small','',t('Illustrative assembly · Confirm dimensions and compatibility against your specification.','مجموعة توضيحية · تحقّق من الأبعاد والتوافق وفق مواصفات المشروع.')));
    let draw,manual=false;
    function paint(){
      if(!draw)return;
      state.gap=slider.value/100;
      state.zoom=1.24-.25*state.gap;state.yaw=-.35+.24*state.gap;
      const points=draw('assembly',state);
      const pin=points[state.selected-1];
      leader.hidden=!pin;
      if(pin){
        leader.style.left=pin.x+'%';leader.style.top=pin.y+'%';
        leader.textContent='0'+state.selected;
      }
    }
    slider.oninput=()=>{manual=true;paint()};
    controls.hidden=true;canvas.hidden=true;
    const observer=new IntersectionObserver(async entries=>{
      if(!entries[0].isIntersecting)return;
      observer.disconnect();
      try{
        draw=(await import('./component-model.js')).renderer(canvas);
        if(!draw)return;
        canvas.hidden=controls.hidden=false;fallback.hidden=true;
        new ResizeObserver(paint).observe(canvas);
        paint();
      }catch{canvas.hidden=controls.hidden=true;fallback.hidden=false;draw=null}
    },{rootMargin:'550px'});
    observer.observe(assembly);
    canvas.addEventListener('webglcontextlost',()=>{draw=null;canvas.hidden=controls.hidden=true;fallback.hidden=false});

    const library=el('section','sv-sec hx-library');library.id='materials';assembly.after(library);
    const figure=el('div','hx-surface'),photo=el('img',''),info=el('div','hx-info');
    photo.alt='';photo.loading='lazy';figure.append(photo);library.append(figure,info);
    header(info,t('Material library','مكتبة المواد'),t('Explore the finishes.','استكشف الأسطح.'));
    const tabs=el('div','hx-tabs'),desc=el('p','lede'),options=el('div','hx-options');
    info.append(tabs,desc,options,el('small','',t('Studio finishes are illustrative. Verify the grade using the mill certificate.','الصور توضيحية. تحقّق من الدرجة بالرجوع إلى شهادة المصنع.')));
    const families=[
      [t('Carbon steel','الفولاذ الكربوني'),'flanges',['pipes','butt-weld','flanges','forged'],t('Review the specified residual limits for each product form.','راجع حدود العناصر المتبقية المحددة لكل شكل من أشكال المنتج.')],
      [t('Alloy 400','سبيكة 400'),'bars',['bars','steel','flanges','exchanger'],t('Explore the available product forms and their catalogue references.','استكشف أشكال المنتجات المتاحة ومراجعها في الكتالوج.')],
      [t('Stainless steel','الفولاذ المقاوم للصدأ'),'pipes',['pipes','bars','steel'],t('General catalogue only. This selection does not imply suitability for HF service.','من الكتالوج العام فقط. لا يعني هذا الاختيار ملاءمة المادة لخدمة HF.')]
    ];
    const choices=families.map(([label,id,items,copy],i)=>button(tabs,label,()=>{
      choices.forEach((b,j)=>pressed(b,i===j));
      photo.src='studio/'+id+'-3.webp';desc.textContent=copy;options.replaceChildren();
      if(!reduced.matches)photo.animate([{opacity:.4,transform:'scale(1.05)'},{opacity:1,transform:'scale(1)'}],{duration:520});
      items.forEach(k=>link(options,title(k)+' ↗',k+'.html'));
    }));
    choices[0].click();
    figure.onpointermove=e=>{
      if(!reduced.matches)figure.style.setProperty('--light',100*e.offsetX/figure.clientWidth+'%');
    };
    const hero=$('.sv-hero'),chem=$('.rx').closest('section'),docs=$('.docs').closest('section');
    hero.id='overview';chem.id='chemistry';docs.id='documentation';
    const sections=[hero,chem,$('#unit'),assembly,library,$('#check'),$('#record'),$('#range'),docs];
    const names=ar?['نظرة عامة','الكيمياء','الوحدة','التجميع','المواد','الشهادات','دراسة حالة','المنتجات','الوثائق']:['Overview','Chemistry','Unit tour','Assembly','Materials','Certificates','Case study','Products','Documents'];
    const rail=el('div','hx-rail'),menu=el('details',''),summary=el('summary',''),chapters=el('div','');
    menu.append(summary,chapters);rail.append(menu);main.append(rail);
    const jumps=sections.map((n,i)=>{
      const a=link(chapters,'0'+(i+1)+'   '+names[i],'#'+n.id);
      a.onclick=()=>menu.open=false;return a;
    });
    button(rail,t('Enquire','استفسر'),()=>{menu.open=false;$('.sv-btns .rfq').click()});
    document.addEventListener('pointerdown',e=>{if(!rail.contains(e.target))menu.open=false});
    rail.onkeydown=e=>{if(e.key==='Escape'){menu.open=false;summary.focus()}};
    let frame=0,index=-1;
    const backdrop=$('.ps-sea img',hero);
    function refresh(){
      frame=0;
      const top=assembly.getBoundingClientRect(),vh=innerHeight;
      if(!manual&&!reduced.matches&&top.bottom>0&&top.top<vh){
        const val=Math.round(100*Math.min(1,Math.max(0,(vh*.74-top.top)/(vh*.47))));
        if(+slider.value!==val){slider.value=val;paint()}
      }
      if(!reduced.matches&&scrollY<vh)backdrop.style.transform='scale('+(1.02+.1*scrollY/vh)+')';
      const active=Math.max(0,sections.filter(n=>n.getBoundingClientRect().top<vh*.36).length-1);
      if(index!==active){
        index=active;summary.textContent='0'+(index+1)+'   '+names[index];
        jumps.forEach((a,i)=>a.setAttribute('aria-current',i===active?'location':'false'));
      }
      const controls=$('.unit>div').getBoundingClientRect();
      const overlaps=controls.top<vh-12&&controls.bottom>vh-100;
      rail.hidden=main.getBoundingClientRect().bottom<vh*.92||(!menu.open&&overlaps);
      rail.style.setProperty('--done',Math.min(100,100*scrollY/Math.max(1,main.offsetHeight-vh))+'%');
    }
    const request=()=>{if(!frame)frame=requestAnimationFrame(refresh)};
    addEventListener('scroll',request,{passive:true});addEventListener('resize',request);refresh();
  }
  function passport(){
    const form=$('.chk-cert'),fields=[...form.querySelectorAll('input')];
    const shelf=el('div','hx-pass'),ref=el('input',''),compare=el('div','hx-compare');
    ref.placeholder=t('Heat number (optional)','رقم الصهرة (اختياري)');ref.maxLength=48;
    ref.setAttribute('aria-label',ref.placeholder);
    shelf.append(el('h3','',t('Material passport','جواز المادة')),ref);
    $('.chk').after(shelf,compare);
    let baseline=null;
    const valid=()=>!$('.chk-verdict').classList.contains('incomplete');
    const snapshot=()=>[ref.value.trim(),$('.heat-mode').textContent,...fields.map(f=>f.value.trim())];
    const capture=button(shelf,t('Pin for comparison','تثبيت للمقارنة'),()=>{
      baseline=snapshot();ref.value='';update();
    });
    const clear=button(shelf,t('Remove reference','إزالة المرجع'),()=>{baseline=null;update()});
    const hint=el('small','',t('Pin a complete heat, then change the values above to compare. The reference clears on reload.','ثبّت بيانات صهرة مكتملة ثم عدّل القيم أعلاه للمقارنة. يُحذف المرجع عند إعادة تحميل الصفحة.'));
    shelf.append(hint);
    function update(){
      capture.disabled=!valid();clear.hidden=!baseline;compare.replaceChildren();
      if(!baseline)return;
      const current=snapshot(),table=el('table','');
      const labels=[t('Heat','الصهرة'),t('Source','المصدر'),...fields.map(f=>f.name+' %')];
      const row=table.insertRow();
      [t('Field','الحقل'),t('Reference','المرجع'),t('Current','الحالي')].forEach(x=>row.append(el('th','',x)));
      labels.forEach((label,i)=>{
        const r=table.insertRow();r.append(el('th','',label));
        r.insertCell().textContent=baseline[i]||'—';
        const cell=r.insertCell();cell.textContent=current[i]||'—';
        if(i>1&&current[i]!==baseline[i])cell.className='changed';
      });
      compare.append(table);
    }
    ref.oninput=update;
    new MutationObserver(update).observe($('.chk-verdict'),{childList:true,attributes:true,attributeFilter:['class']});update();
    return ()=>[ref.value.trim()?t('Heat ','الصهرة ')+ref.value.trim():'',...(baseline?[compare.innerText]:[])].filter(Boolean);
  }
  inspector();tour();record();gallery();
  const passportLines=passport();
  report();exhibit();
})();
