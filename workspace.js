// A single inspection surface is shared across cards, product pages and the assembly.
const t=(en,ar)=>isArabic?ar:en;
const q=(s,n=document)=>n.querySelector(s);
const all=(s,n=document)=>[...n.querySelectorAll(s)];
const el=(tag,cls='',label='')=>{
  const n=document.createElement(tag);n.className=cls;n.textContent=label;return n;
};
function button(root,title,action,cls='ws-btn'){
  const b=el('button',cls,title);b.type='button';b.onclick=action;root.append(b);return b;
}
function link(root,text,url){
  const a=el('a','ws-link',text);a.href=url;root.append(a);return a;
}
const press=(b,on)=>b.setAttribute('aria-pressed',String(on));
const models=new Set('pipes butt-weld flanges forged valves steel boiler exchanger bars compression mesh demisters solar cooling fasteners gaskets insulation strainers blinds fire forklift'.split(' '));
const dimensions={pipes:'studio',flanges:'dimensions',valves:'dimensions',bars:'sizes',steel:'sizes','butt-weld':'dimensions',forged:'dimensions',gaskets:'dimensions',blinds:'dimensions'};
const stack=['pipes','flanges','gaskets','fasteners','valves'];
const finishes=[
  ['Satin steel','فولاذ ساتان',[.96,.99,1.04]],['Graphite','غرافيت',[.43,.5,.61]],
  ['Brass','نحاس أصفر',[1.34,1.04,.51]],['Copper','نحاس',[1.31,.77,.51]],
  ['Bright steel','فولاذ لامع',[1.26,1.28,1.32]],['Duplex look','مظهر دوبلكس',[.78,.86,.88]]
];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const saveLabel=t('Saved materials','المواد المحفوظة');
const assembleLabel=t('Build an assembly','تجميع المكونات');
const inspectLabel=t('Inspect','معاينة');
const studioLabel=t('Studio','الاستوديو');
const crossLabel=t('Section','مقطع');
const drawingLabel=t('Drawing','رسم');
const keyStore='is-material-shelf-v1';

export function mount({turnaround,hf,grid,gallery,current,tools,quick,facts,byKey,panel,modal,update,pick}){
  const saved=new Set();
  try{for(const k of JSON.parse(localStorage.getItem(keyStore)||'[]'))if(byKey(k))saved.add(k)}catch{}
  if(isArabic){
    const labels={'Pipe studio':'استوديو الأنابيب','Technical file':'الملف الفني','Magnifier':'عدسة مكبرة','Magnifier on':'العدسة مفعّلة','Schedules':'جداول السماكات'};
    Object.assign(window.AR,labels);
    if(gallery)all('.product-nav,.pd-lens-btn').forEach(n=>localize(n));
  }
  const shelf=button(tools,saveLabel,showSaved,'tool ws-shelf');
  button(tools,assembleLabel,()=>open('assembly'),'tool ws-builder');
  function sync(){
    shelf.textContent=saveLabel+' ('+saved.size+')';
    all('[data-bookmark]').forEach(b=>{
      const on=saved.has(b.dataset.bookmark);
      press(b,on);
      b.textContent=on?t('✓ Saved','✓ محفوظ'):t('Save','حفظ');
    });
  }
  function bookmark(root,p){
    const b=button(root,'',()=>{
      if(saved.has(p.key))saved.delete(p.key);else saved.add(p.key);
      try{localStorage.setItem(keyStore,JSON.stringify([...saved]))}catch{}
      sync();if(modal.open&&b.closest('.ws-saved'))showSaved();
    },'ws-btn ws-save');
    b.dataset.bookmark=p.key;b.setAttribute('aria-label',t('Save ','حفظ ')+tr(p.name));
  }
  function showSaved(){
    panel(saveLabel);
    const list=el('div','ws-saved');
    list.append(el('p','',t('Saved in this browser.','محفوظة في هذا المتصفح.')));
    if(!saved.size)link(list,t('Browse the collection','تصفّح المجموعة'),'collection.html#browse');
    for(const k of saved){
      const p=byKey(k),row=el('div','ws-row'),im=el('img');im.src='studio/'+k+'-1.webp';im.alt='';
      row.append(im);link(row,tr(p.name),k+'.html');row.append(pick(p));bookmark(row,p);list.append(row);
    }
    modal.append(list);sync();update();
  }
  const dialog=el('dialog','ws-dialog');
  dialog.setAttribute('aria-label',t('Material inspection','معاينة المواد'));
  document.body.append(dialog);
  const stage=el('div','ws-stage'),canvas=el('canvas','ws-canvas'),lens=el('img','ws-photo');
  const pins=el('div','ws-pins'),caption=el('output','ws-caption');
  canvas.tabIndex=0;canvas.setAttribute('aria-label',t('Drag or use arrow keys to rotate','اسحب أو استخدم الأسهم للتدوير'));
  stage.append(canvas,lens,pins,caption);
  let motion=0,spinButton;
  let draw,model,key,state,host,small,bar,mode='3d',cancel=0,angleFrame=0,turn=0;
  const selection=new Map(stack.map(k=>[k,{use:true,qty:1}]));
  const defaultState=()=>({
    yaw:['flanges','gaskets','insulation','blinds'].includes(key)?-1.07:key==='assembly'?-.22:-.67,
    pitch:key==='assembly'?.24:.39,zoom:1,target:null,gap:0,cut:false,lines:false,
    tint:finishes[0][2],radius:.48,wall:key==='boiler'?.43:key==='steel'?.12:.17,length:2.2,
    travel:0,variant:0,selected:0,axis:0
  });
  function halt(){
    cancelAnimationFrame(angleFrame);cancelAnimationFrame(motion);turn=0;
    if(spinButton)press(spinButton,false);
  }
  function animate(update){
    halt();
    const start=performance.now();
    function frame(now){
      const k=reduced.matches?1:Math.min(1,(now-start)/480);
      update(k*k*(3-2*k));paint();
      if(k<1)motion=requestAnimationFrame(frame);
    }
    frame(start);
  }
  function paint(build=false){
    if(!draw||mode==='photo'||!stage.isConnected)return;
    const marks=draw(key,state,build);
    if(build||pins.children.length!==marks.length){
      pins.replaceChildren();
      marks.forEach((m,i)=>{
        const name=t(m.en,m.ar);
        const b=button(pins,String(i+1),()=>{
          halt();const out=!!state.target;
          const dest=out?null:marks[i].point;
          state.target=dest;state.mark=out?null:i;
          const from=state.zoom;animate(f=>{state.zoom=from+((out?1:1.65)-from)*f});
          caption.textContent=out?'':name;paint();
        },'ws-pin');
        b.title=name;b.setAttribute('aria-label',name);
      });
    }
    marks.forEach((m,i)=>{
      const b=pins.children[i];b.style.left=m.x+'%';b.style.top=m.y+'%';
      b.hidden=!!small||state.lines||m.x<5||m.x>95||m.y<6||m.y>93||(state.target&&i!==state.mark);
    });
  }
  function centre(){state.target=null;state.zoom=1;caption.textContent=''}
  function rotate(x,y){state.yaw+=x;state.pitch+=y;paint()}
  let start;
  canvas.onpointerdown=e=>{
    if(state.lines)return;halt();start=e;canvas.setPointerCapture(e.pointerId);
  };
  canvas.onlostpointercapture=()=>start=null;
  canvas.onpointermove=e=>{
    if(start?.pointerId!==e.pointerId)return;
    rotate((e.clientX-start.clientX)*.014,(e.clientY-start.clientY)*.014);start=e;
  };
  canvas.onkeydown=e=>{
    if(state.lines||!e.key.startsWith('Arrow'))return;
    e.preventDefault();halt();
    rotate(e.key==='ArrowRight'?.2:e.key==='ArrowLeft'?-.2:0,e.key==='ArrowUp'?.2:e.key==='ArrowDown'?-.2:0);
  };
  lens.alt='';
  lens.onpointermove=e=>{
    const r=lens.getBoundingClientRect();
    lens.style.transformOrigin=(e.clientX-r.left)*100/r.width+'% '+(e.clientY-r.top)*100/r.height+'%';
  };
  lens.onclick=()=>stage.classList.toggle('magnify');
  new ResizeObserver(()=>paint()).observe(stage);
  const viewNames={photo:studioLabel,'3d':'3D',section:crossLabel,drawing:drawingLabel};
  function choose(next){
    halt();mode=next;centre();
    state.cut=mode==='section';state.lines=mode==='drawing';
    if(state.lines){state.gap=0;state.yaw=0;}
    if(state.cut){state.pitch=-.62;state.yaw=-.49;}
    if(mode==='3d'){state.yaw=defaultState().yaw;state.pitch=defaultState().pitch;}
    canvas.hidden=mode==='photo';pins.hidden=canvas.hidden;
    lens.hidden=!canvas.hidden;stage.classList.remove('magnify');
    stage.classList.toggle('blueprint',state.lines);
    if(!lens.hidden)lens.src=gallery&&current.key===key?q('#portrait').src:'studio/'+key+'-1.webp';
    all('[data-mode]',bar).forEach(b=>press(b,b.dataset.mode===mode));
    paint(true);
  }
  function stop(){
    ++cancel;halt();stage.remove();if(host)host.remove();host=null;small=null;
    if(dialog.open)dialog.close();
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&small)stop()});
  dialog.addEventListener('cancel',e=>{e.preventDefault();stop()});
  async function open(k,next='3d',inline=null){
    const same=key===k&&!!host;
    const prev=state;
    stop();key=k;small=inline;state=same?prev:defaultState();
    const ticket=cancel;
    if(!draw&&(models.has(k)||k==='assembly')){
      try{
        model=await import('./component-model.js');
        if(ticket!==cancel)return;
        draw=model.renderer(canvas);
      }catch(err){console.warn('3D unavailable',err)}
    }
    if(ticket!==cancel)return;
    if(!draw&&k!=='assembly')next='photo';
    const product=byKey(key),assembly=key==='assembly';
    host=el('div',inline?'ws-inline':'ws-shell');
    bar=el('div','ws-bar');
    if(inline&&(!draw||grid.classList.contains('ws-engineering')))small=inline=null;
    if(inline){
      inline.append(host);host.append(stage,bar);
      button(bar,t('Expand','تكبير'),()=>open(key,mode));
      button(bar,t('Close','إغلاق'),stop);
      choose(next);return;
    }
    const head=el('div','ws-head'),close=button(head,'×',stop,'ws-close');
    close.setAttribute('aria-label',tr('Close'));
    head.prepend(el('h2','',assembly?assembleLabel:tr(product.name)));
    const aside=el('div','ws-aside'),body=el('div','ws-body'),visual=el('div','ws-visual');
    const has3d=draw&&(assembly||models.has(k));
    if(!assembly)bookmark(head,product);
    for(const name of Object.keys(viewNames)){
      if((assembly&&name==='photo')||(!has3d&&name!=='photo'))continue;
      const b=button(bar,viewNames[name],()=>{choose(name);controls()});
      b.dataset.mode=name;
    }
    visual.append(bar,stage);body.append(visual,aside);host.append(head,body);
    dialog.replaceChildren(host);dialog.showModal();close.focus();
    const tray=el('div','ws-tray');visual.append(tray);
    const actions=el('div','ws-actions');
    aside.append(actions);
    function slider(en,ar,min,max,step,prop){
      const l=el('label','ws-slide',t(en,ar)),input=el('input');
      input.type='range';input.min=min;input.max=max;input.step=step;input.value=state[prop];
      input.oninput=()=>{centre();state[prop]=+input.value;paint(true)};
      l.append(input);actions.append(l);
    }
    function controls(){
      tray.replaceChildren();actions.replaceChildren();
      if(!has3d&&assembly){
        canvas.hidden=pins.hidden=lens.hidden=true;
        caption.textContent=t('3D unavailable · Select items below','العرض غير متاح · اختر المكونات');
        return;
      }
      if(mode==='photo'){
        const count=['pipes','forged'].includes(key)?5:['mesh','solar','cooling','fire','insulation','forklift'].includes(key)?3:4;
        for(let i=1;i<=count;i++){
          const b=button(tray,'0'+i,()=>{lens.src='studio/'+key+'-'+i+'.webp';stage.classList.remove('magnify');controls()});
          press(b,lens.src.endsWith('-'+i+'.webp'));
        }
        button(tray,t('Magnify','تكبير'),()=>stage.classList.toggle('magnify'));
        actions.append(el('p','',t('Select a view and point at the finish to magnify it.','اختر صورة ثم اضغط عليها لتكبير التفاصيل.')));
        if(models.has(key)&&!draw)actions.append(el('p','',t('3D requires WebGL 2.','يتطلب العرض ثلاثي الأبعاد WebGL 2.')));
        return;
      }
      for(const step of [-.18,.18]){
        const b=button(tray,step>0?'+':'−',()=>{state.zoom=Math.min(2.8,Math.max(.45,state.zoom+step));paint()});
        b.setAttribute('aria-label',step>0?t('Zoom in','تكبير'):t('Zoom out','تصغير'));
      }
      if(state.lines&&key==='pipes'&&window.DIMS?.pipes){
        const pipe=window.DIMS.pipes.find(p=>p.s==='4');
        if(pipe){
          const ref=el('div','ws-reference');
          ref.append(el('strong','','NPS 4 · '+pipe.od+' mm'));
          for(const [schedule,wall,id] of pipe.sch.filter(r=>['40','80'].includes(r[0]))){
            button(ref,'SCH '+schedule+' · '+wall+' mm',()=>{
              state.wall=1-id/pipe.od;state.axis=1;centre();paint(true);controls();
            });
          }
          actions.append(ref);
        }
      }
      if(!state.lines){
        const spin=button(tray,t('Rotate','تدوير'),()=>{
          if(turn){halt();return}
          if(reduced.matches){rotate(.45,0);return}
          press(spin,true);turn=performance.now();
          function frame(now){
            if(!turn)return;
            rotate(Math.min(50,now-turn)*.00055,0);turn=now;angleFrame=requestAnimationFrame(frame);
          }
          angleFrame=requestAnimationFrame(frame);
        });
        spinButton=spin;
        if('assembly flanges valves compression strainers gaskets steel demisters mesh exchanger fasteners insulation'.split(' ').includes(key)){
          const explode=button(tray,t('Explode','تفكيك'),()=>{
            centre();
            const from=state.gap,to=from>.5?0:1;
            press(explode,!!to);animate(f=>{state.gap=from+(to-from)*f});
          });
          press(explode,state.gap>0);
        }
      }
      button(tray,t('Reset','إعادة ضبط'),()=>{state=defaultState();choose(mode);controls()});
      if(state.lines){
        const planes=el('div','ws-bar');
        const axes=[t('Side','جانبي'),t('End','أمامي'),t('Top','علوي')];
        axes.forEach((a,i)=>{
          const b=button(planes,a,()=>{state.axis=i;paint();controls()});press(b,i===state.axis);
        });
        actions.append(planes,el('p','ws-note',t('Orthographic study · not to scale','مسقط توضيحي غير مرسوم بمقياس')));
      }
      if(!state.lines){
        const colors=el('div','ws-colors');
        const finishLabel=el('small','');
        const setLabel=name=>finishLabel.textContent=t('Illustrative finish','مظهر توضيحي')+' · '+name;
        actions.append(finishLabel,colors);
        for(const [en,ar,rgb] of finishes){
          const b=button(colors,'',()=>{state.tint=rgb;setLabel(t(en,ar));paint();for(const v of colors.children)press(v,v===b)},'ws-metal');
          if(state.tint===rgb)setLabel(t(en,ar));
          b.title=t(en,ar);b.setAttribute('aria-label',b.title);press(b,state.tint===rgb);
          b.style.setProperty('--metal','rgb('+rgb.map(x=>Math.round(x*183)).join(',')+')');
        }
      }
      if(!state.lines&&['pipes','boiler','bars'].includes(key))slider('Diameter','القطر',.23,.87,.01,'radius');
      if(!state.lines&&['pipes','boiler'].includes(key))slider('Wall','السماكة',.05,.74,.01,'wall');
      if(!state.lines&&key==='bars')slider('Length','الطول',1,2.8,.05,'length');
      if(!state.lines&&key==='steel')slider('Thickness','السماكة',.04,.28,.01,'wall');
      if(!state.lines&&['valves','fasteners'].includes(key))slider(key==='valves'?'Handwheel':'Nut position',key==='valves'?'العجلة':'موضع الصامولة',0,1,.01,'travel');
      if(key==='blinds'&&!state.lines)button(actions,t('Turn blind','تدوير الصفيحة'),()=>{
        const initial=state.pitch;animate(f=>state.pitch=initial+Math.PI*f);
      });
      if(key==='butt-weld')for(const [i,name] of [t('Elbow','كوع'),t('Tee','وصلة ثلاثية'),t('Reducer','مخفّض')].entries()){
        const b=button(actions,name,()=>{state.variant=i;centre();paint(true);controls()});press(b,i===state.variant);
      }
    }
    choose(next);controls();sync();
    aside.append(el('p','ws-note',t('Illustration only. Proportions and finishes are visual aids. Confirm sizes, materials and compatibility separately.','عرض توضيحي فقط. يجب التحقق من المقاسات والمواد والتوافق بشكل مستقل.')));
    if(assembly){
      aside.append(el('p','ws-note',t('Select a name to highlight the part. Check quantities before adding.','اختر الاسم لإبراز المكوّن وراجع الكميات قبل الإضافة.')));
      const form=el('form','ws-lines');
      form.append(el('strong','',t('Select items for your enquiry','اختر بنود طلبك')));
      stack.forEach((id,i)=>{
        const row=el('div','ws-line'),box=el('input'),qty=el('input'),choice=selection.get(id),name=tr(byKey(id).name);
        const unit=id==='pipes'?t('m','م'):t('pcs','قطعة');
        box.type='checkbox';box.checked=choice.use;box.setAttribute('aria-label',name);
        qty.type='number';qty.required=true;qty.min=1;qty.max=99999;qty.value=choice.qty;qty.disabled=!choice.use;
        qty.setAttribute('aria-label',name+' · '+unit);
        box.onchange=()=>{choice.use=box.checked;qty.disabled=!box.checked};
        qty.oninput=()=>choice.qty=Number(qty.value);
        row.append(box);
        button(row,name,()=>{state.selected=state.selected===i+1?0:i+1;if(has3d)paint()},'ws-identify');
        row.append(qty,el('small','',unit));form.append(row);
      });
      const err=el('p','');err.setAttribute('role','status');
      const add=el('button','ws-primary',t('Add selected items to RFQ','إضافة المحدد إلى طلب التسعير'));add.type='submit';
      form.append(add,err);aside.append(form);
      form.onsubmit=e=>{
        e.preventDefault();
        const items=stack.filter(id=>selection.get(id).use).map(id=>({key:id,qty:selection.get(id).qty}));
        if(!window.addAssemblyDraft(items,!!hf)){err.textContent=t('Select at least one item. Maximum 100 enquiry lines.','اختر بنداً واحداً على الأقل. الحد الأقصى ١٠٠ بند.');return}
        stop();q(hf||turnaround?'.sv-btns .rfq':'.open-list').click();
      };
    }else{
      const dim=dimensions[key];
      if(has3d)aside.append(el('p','ws-note',t('Drag to rotate. Select a numbered point to inspect it, then select again to return.','اسحب للتدوير. اختر نقطة مرقمة لمعاينتها واضغط عليها مجددًا للعودة.')));
      if(dim){
        const reference=link(aside,t('Dimension reference','مرجع الأبعاد'),key+'.html#'+dim);
        if(current?.key===key)reference.onclick=e=>{
          const target=document.getElementById(dim); if(!target)return;
          e.preventDefault();stop();
          target.scrollIntoView({block:'start'});
          const plan=q('.fs-modes button:nth-child(2)',target);
          if(plan)plan.click();
        };
      }
      if(hf){
        button(aside,t('Add to HF enquiry','أضف إلى طلب الألكلة'),()=>{
          if(window.addAssemblyDraft([{key,qty:1}],true)){stop();q('.sv-btns .rfq').click()}
          else{stop();q('.open-list').click()}
        },'ws-primary');
        const compare=pick(product);aside.append(compare);update();
        button(aside,t('Review comparison','عرض المقارنة'),()=>{stop();q('.compare-open').click()});
      }
      link(aside,t('Configure enquiry','إعداد طلب التسعير'),key+'.html#configure');
      button(aside,assembleLabel,()=>open('assembly'));
    }
  }
  if(turnaround){
    // Wait for the deferred service script even on a warm module cache.
    const connect=()=>turnaround.dispatchEvent(new CustomEvent('inspection-ready',{detail:{tools,open,pick,bookmark,update}}));
    if(turnaround.querySelector('#materials'))connect();
    else document.addEventListener('DOMContentLoaded',connect,{once:true});
  }
  if(hf){
    document.addEventListener('exhibit-inspect',e=>{
      if(!byKey(e.detail))return;
      e.preventDefault();open(e.detail,'photo');
    });
    for(const a of all('.sv-card',hf)){
      const p=byKey(a.getAttribute('href').split('.')[0]);
      if(!p)continue;
      const item=el('article','hf-product'),actions=el('div','hf-actions');
      a.before(item);item.append(a,actions);
      button(actions,t('Inspect 3D','عرض ثلاثي الأبعاد'),()=>open(p.key));
      bookmark(actions,p);actions.append(pick(p));
      button(actions,t('+ Enquiry','+ استفسار'),()=>{
        if(window.addAssemblyDraft([{key:p.key,qty:1}],true))q('.sv-btns .rfq').click();
        else q('.open-list').click();
      });
    }
    update();
  }
  if(grid){
    const toggle=el('div','ws-toggle');
    const studio=button(toggle,studioLabel,()=>switchLayout(false));
    const table=button(toggle,t('Engineering','هندسي'),()=>switchLayout(true));
    function switchLayout(on){
      grid.classList.toggle('ws-engineering',on);press(studio,!on);press(table,on);
      if(small)stop();
    }
    switchLayout(false);tools.prepend(toggle);
    for(const item of all('.range-card',grid)){
      const a=q('.pcard',item),id=a.getAttribute('href').split('.')[0],p=byKey(id);
      if(!p)continue;
      const strip=el('div','ws-card');
      if(models.has(id))button(strip,'3D',()=>open(id,'3d',item),'ws-btn ws-cube');
      button(strip,inspectLabel,()=>open(id,models.has(id)?'3d':'photo'));
      bookmark(strip,p);
      const sheet=el('dl','ws-facts');
      for(const [k,v] of facts(p))sheet.append(el('dt','',tr(k)),el('dd','',tr(v)));
      item.append(sheet,strip);
      new MutationObserver(()=>{if(item.hidden&&small===item)stop()}).observe(item,{attributeFilter:['hidden']});
    }
  }
  if(current){
    bookmark(tools,current);
    const id=current.key,range=el('div','ws-entry');
    const modes=el('div','ws-toggle');
    button(modes,studioLabel,()=>open(id,'photo'));
    if(models.has(id)){
      button(modes,'3D',()=>open(id));
      button(modes,crossLabel,()=>open(id,'section'));
      button(modes,drawingLabel,()=>open(id,'drawing'));
    }
    range.append(modes);
    gallery.after(range);range.prepend(gallery);
    const routes=el('div','ws-routes');
    routes.append(el('strong','',t('Specialist applications','تطبيقات متخصصة')));
    if(['pipes','butt-weld','flanges','forged','valves','gaskets','fasteners','bars','steel','exchanger','blinds'].includes(id))
      link(routes,tr('HF alkylation service'),'hf-alkylation.html#range');
    link(routes,tr('Shutdowns and turnarounds'),'shutdowns.html');
    link(routes,t('Industries','القطاعات'),'index.html#sectors-title');
    tools.after(routes);
  }
  sync();
}
