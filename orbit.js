// Orthographic globe. Markers represent countries, not specific facilities or shipments.
(()=>{
 const root=document.getElementById('footprint');
 if(!root||!window.PROJECTS?.length)return;
 const ar=document.documentElement.lang==='ar',t=(e,a)=>ar?a:e;
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const coords={
  'United Arab Emirates':[54.4,24.1],'Saudi Arabia':[44.7,23.7],Ghana:[-1,7.8],Malaysia:[102,4],
  Kuwait:[47.6,29.45],Oman:[57.2,21],Iraq:[43.8,33],Jordan:[36.6,31],Qatar:[51.2,25.3],Egypt:[30,26.4],
  'Neutral Zone (KSA–Kuwait)':[47.9,28.75]
 };
 const photographs=[[/habshan 5/i,'habshan'],[/borouge 3/i,'borouge'],[/Ras Laffan.*QCS/i,'raslaffan'],[/Sadara Tank Farm/i,'sadara'],[/West Qurna Field/i,'westqurna'],[/Shaybah Central/i,'shaybah']];
 const origin=[55.5,25.33],home='United Arab Emirates',countries=Object.keys(coords);
 const rows=PROJECTS.map(([name,client,country,date])=>({name,client,country,date,year:Number(date.match(/(?:19|20)\d\d/)?.[0])||null}));
 const dated=rows.filter(r=>r.year),end=Math.max(...dated.map(r=>r.year));
 const el=(tag,cls='',label='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=label;return n};
 function button(parent,label,action){
   const n=el('button','',label);n.type='button';n.onclick=action;parent.append(n);return n;
 }
 const press=(b,on)=>b.setAttribute('aria-pressed',String(on));
 const box=el('div','orbit'),top=el('div','ob-top'),tabs=el('div','ob-row'),tools=el('div','ob-row');
 const grid=el('div','ob-grid'),stage=el('div','ob-stage'),canvas=el('canvas'),layer=el('canvas'),ctx=layer.getContext('2d');
 const panel=el('div','ob-panel'),select=el('select'),detail=el('div','ob-detail'),bottom=el('div','ob-bottom');
 const loading=el('span','ob-loading',t('Loading globe…','جارٍ تحميل الكرة الأرضية…'));
 loading.setAttribute('role','status');stage.append(loading);
 const hint=el('small','ob-hint'),nav=el('div','ob-row ob-nav'),progress=el('input'),stamp=el('b'),note=el('small'),total=el('small');
 top.append(el('strong','',t('Sharjah  /  Project atlas','الشارقة  /  أطلس المشاريع')),tabs,tools);
 stage.append(canvas,layer,hint,nav);panel.append(total,select,detail);
 grid.append(stage,panel);box.append(top,grid,bottom);
 root.prepend(box);
 const labels=[t('Earth','الأرض'),t('Network','الشبكة'),t('Atlas','الأطلس')];
 let mode=0,selected=home,all=true,cutoff=end,lon=48,lat=22,zoom=1,focus=null,hover=null;
 let glDraw,available=false,borders={},frame=0,visible=false,playing=!reduce.matches,drift=true,intro=true,started=0,last=0,elapsed=0;
 const rad=Math.PI/180,{sin,cos,abs,min,max}=Math,clamp=(x,l,h)=>max(l,min(h,x));
 const matches=r=>all||(r.year&&r.year<=cutoff);
 const active=c=>rows.filter(r=>r.country===c&&matches(r));
 let places=[];
 const buttons=labels.map((s,i)=>button(tabs,s,()=>view(i)));
 const motion=button(tools,'',()=>{
   if(intro){intro=false;drift=false;lon=48;lat=22;zoom=1}
   else playing=!playing;
   focus=null;sync();request();
 });
 function sync(){
   motion.textContent=intro?t('Skip intro','تخطّي المقدمة'):playing?t('Pause','إيقاف مؤقت'):t('Play','تشغيل');
   buttons.forEach((b,i)=>press(b,i===mode));
   hint.textContent=mode===2?t('Select a country','اختر دولة'):t('Drag to rotate · Pinch to zoom','اسحب للتدوير · قرّب بإصبعين');
 }
 const full=button(tools,'⛶',()=>document.fullscreenElement?document.exitFullscreen():box.requestFullscreen().catch(()=>full.hidden=true));
 full.setAttribute('aria-label',t('Toggle fullscreen','تبديل ملء الشاشة'));full.hidden=!box.requestFullscreen;
 const zoomBy=k=>{interrupt();zoom=clamp(zoom*k,.85,8);request()};
 button(nav,'−',()=>zoomBy(.8)).setAttribute('aria-label',t('Zoom out','تصغير'));
 button(nav,'+',()=>zoomBy(1.25)).setAttribute('aria-label',t('Zoom in','تكبير'));
 button(nav,t('Reset','إعادة ضبط'),()=>{interrupt();fly(48,22,1)});
 select.setAttribute('aria-label',t('Project country','بلد المشروع'));
 countries.forEach(c=>select.add(new Option(tr(c),c)));
 select.onchange=()=>choose(select.value);
 progress.type='range';progress.min=1993;progress.max=end+1;progress.value=end+1;progress.step=1;
 progress.setAttribute('aria-label',t('References by start year','المشاريع حسب سنة البدء'));
 const scaleBar=el('div','ob-years'),ticks=el('div','ob-ticks');
 ticks.append(el('span','','1993'),el('span','',t('First recorded start · ','أول تاريخ مسجل · ')+Math.min(...dated.map(r=>r.year))),el('span','',t('All','الكل')));
 scaleBar.append(progress,ticks);bottom.append(stamp,scaleBar,note);
 progress.oninput=()=>{
   cutoff=Number(progress.value);all=cutoff>end;
   if(!active(selected).length)selected=countries.find(c=>active(c).length)||home;
   interrupt();fly(48,22,1);
   refresh();request();
 };
 function refresh(){
   places=countries.filter(c=>active(c).length);
   const list=active(selected);
   total.textContent=rows.filter(matches).length+' / '+rows.length+' '+t('references','مرجعاً');
   stamp.textContent=all?t('All years','كل السنوات'):String(cutoff);
   note.textContent=all?t('Includes '+(rows.length-dated.length)+' undated records','يشمل '+(rows.length-dated.length)+' مرجعاً بلا تاريخ'):t('Start years through '+cutoff+' · Dated records only','حتى '+cutoff+' · المراجع المؤرخة فقط');
   progress.setAttribute('aria-valuetext',note.textContent);
   select.value=selected;
   for(const option of select.options)option.textContent=tr(option.value)+'   ·   '+active(option.value).length;
   detail.replaceChildren();
   const feed=el('div','ob-feed');
   if(cutoff<Math.min(...dated.map(r=>r.year)))feed.append(el('strong','',t('1993 · Industrial Supplies founded in the UAE','1993 · تأسيس إندستريال سبلايز في الإمارات')));
   if(!list.length)feed.append(el('p','',t('No dated references in this period. Move the timeline forward.','لا توجد مراجع مؤرخة في هذه الفترة. حرّك المؤشر إلى الأمام.')));
   for(const r of list){
     const row=el('div');
     const image=photographs.find(([re])=>re.test(r.name));
     if(image){
       const photo=el('img');photo.src='media/project-'+image[1]+'.jpg';photo.loading='lazy';photo.alt='';
       row.append(photo);
     }
     row.append(el('strong','',tr(r.name)),el('small','',[r.client,tr(r.date)].filter(Boolean).join(' · ')));feed.append(row);
   }
   detail.append(feed);
   button(detail,t('Full country register ↓','سجل الدولة بالكامل ↓'),()=>{
     const search=document.getElementById('register-search');search.value='';
     const chip=[...document.querySelectorAll('#country-chips button')].find(b=>[selected,tr(selected)].includes(b.firstChild.textContent));
     chip?.click();document.getElementById('register').scrollIntoView();
   });
   if(selected===home&&all){
     const link=el('a','ob-link',t('Enter the HF exhibition →','ادخل معرض الألكلة ←'));
     link.href='hf-alkylation.html?journey=1'+(ar?'&lang=ar':'')+'#unit';
     link.onclick=e=>{
       if(reduce.matches||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
       e.preventDefault();interrupt();fly(...origin,7);box.classList.add('ob-depart');
       setTimeout(()=>location.assign(link.href),850);
     };detail.append(link);
   }
 }
 window.addEventListener('pageshow',()=>box.classList.remove('ob-depart'));
 function interrupt(){intro=false;drift=false;focus=null;velocity=0;sync()}
 function fly(x,y,z){
   const dx=((x-lon)%360+540)%360-180;
   focus={x:lon,y:lat,z:zoom,dx,dy:y-lat,dz:z-zoom,time:performance.now()};request();
 }
 function choose(c){
   interrupt();selected=c;refresh();fly(...coords[c],c==='Malaysia'?2.4:3.4);
 }
 function view(i){
   interrupt();mode=i;nav.hidden=i===2;canvas.hidden=i===2;
   box.dataset.mode=i;sync();request();
 }
 const credit=el('small','ob-credit',t('Illustrative routes · Earth imagery via Three Globe · Boundaries by Natural Earth','مسارات توضيحية · صور الأرض من Three Globe · الحدود من Natural Earth'));
 box.append(credit);
 const items=[...root.querySelectorAll('#footprint-list li')];
 items.forEach(li=>{
   const label=li.querySelector('strong').textContent;
   const country=countries.find(c=>c===label||tr(c)===label);
   if(!country)return;
   li.tabIndex=0;li.setAttribute('role','button');
   li.onclick=()=>{all=true;progress.value=end+1;choose(country);box.scrollIntoView({block:'center'})};
   li.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();li.click()}};
 });
 // One fragment per visible pixel. The texture and route overlay use the same camera.
 async function earth(){
   const gl=canvas.getContext('webgl2',{alpha:true,antialias:false});
   if(!gl)throw Error('No WebGL');
   const prog=gl.createProgram();
   function shader(type,code){
     const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+code);
     gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s);
   }
   shader(gl.VERTEX_SHADER,'void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}');
   shader(gl.FRAGMENT_SHADER,`
    uniform vec3 camera,viewport;
    uniform float time,network;
    uniform sampler2D earthMap,lights,cloud;
    out vec4 color;
    void main(){
      vec2 p=(gl_FragCoord.xy-viewport.xy*.5)/viewport.z;
      float r=length(p);
      if(r>1.){
        float a=.63*exp(-55.*(r-1.))+.14*exp(-11.*(r-1.));
        color=vec4(vec3(.20,.59,1.)*a,a);return;
      }
      float depth=sqrt(max(0.,1.-r*r));
      vec3 n=vec3(p,depth);
      float y=p.y*cos(camera.y)+depth*sin(camera.y);
      float z=depth*cos(camera.y)-p.y*sin(camera.y);
      vec2 uv=vec2(.5+(camera.x+atan(p.x,z))/6.283185,.5-asin(clamp(y,-1.,1.))/3.141593);
      vec3 land=texture(earthMap,uv).rgb;
      vec3 city=texture(lights,uv).rgb;
      float sun=dot(n,normalize(vec3(-.82,.48,.28)));
      float mist=texture(cloud,uv+vec2(time*.00075,0.)).a;
      float ocean=smoothstep(.02,.12,land.b-land.r);
      vec3 base=mix(land,vec3(.02,.095,.19),ocean*.45);
      base=mix(base,vec3(.96),mist*.54);
      float day=smoothstep(-.23,.46,sun);
      vec3 rgb=mix(city*1.55+base*.09,base*(.79+.44*sun),day);
      float grid=max(abs(sin(uv.x*113.0973)),abs(sin(uv.y*56.5487)));
      vec3 graph=vec3(.032,.091,.15)+land.g*vec3(.09,.20,.29)+city*1.18;
      graph+=.07*smoothstep(.9994,.99998,grid);
      rgb=mix(rgb,graph,network);
      rgb+=vec3(.15,.48,.92)*pow(1.-depth,3.)+.036*vec3(.2,.5,.9);
      color=vec4(rgb,1.);
    }`);
   gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('Globe shader');gl.useProgram(prog);
   const u=k=>gl.getUniformLocation(prog,k);
   await Promise.all(['day','night','cloud'].map(async (file,i)=>{
     const img=new Image();img.src='media/orbit/'+file+'.webp';await img.decode();
     gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
     gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(u(['earthMap','lights','cloud'][i]),i);
   }));
   return radius=>{
     gl.viewport(0,0,canvas.width,canvas.height);
     gl.uniform3f(u('viewport'),canvas.width,canvas.height,radius);
     gl.uniform3f(u('camera'),lon*rad,lat*rad,0);gl.uniform1f(u('network'),mode);
     gl.uniform1f(u('time'),elapsed);gl.drawArrays(gl.TRIANGLES,0,3);
   };
 }
 const atlas=new Image();
 atlas.onload=()=>request();
 let hits=[],polygons=[],velocity=0,dragged=false,dist=0;
 const fingers=new Map();
 const distance=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
 function pick(e){
   const rect=layer.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
   const key=hits.map(([a,b,k])=>[Math.hypot(x-a,y-b),k]).sort((a,b)=>a[0]-b[0])[0];
   if(key&&key[0]<11)return key[1];
   return polygons.find(([path])=>ctx.isPointInPath(path,x*layer.width/rect.width,y*layer.height/rect.height))?.[1];
 }
 layer.tabIndex=0;layer.setAttribute('aria-label',t('Drag to rotate or use the arrow keys. Choose a country from the list.','اسحب للتدوير أو استخدم الأسهم. اختر دولة من القائمة.'));
 layer.onpointerdown=e=>{
   interrupt();velocity=0;layer.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e);
   dragged=fingers.size>1;if(fingers.size===2)dist=distance();
 };
 layer.onpointermove=e=>{
   const prev=fingers.get(e.pointerId);
   if(!prev){
     const c=pick(e);if(hover!==c){hover=c;layer.style.cursor=c?'pointer':'grab';request()}return;
   }
   const dx=e.clientX-prev.clientX,dy=e.clientY-prev.clientY;
   if(!dragged&&Math.hypot(dx,dy)<4)return;
   dragged=true;fingers.set(e.pointerId,e);
   if(mode===2)return;
   if(fingers.size===2){const d=distance();if(dist)zoomBy(d/dist);dist=d}
   else{velocity=clamp(-dx*.24/zoom,-2,2);lon-=dx*.24/zoom;lat=clamp(lat+dy*.24/zoom,-85,85)}
   request();
 };
 layer.onpointerup=e=>{if(!dragged){const c=pick(e);if(c)choose(c)}};
 layer.onlostpointercapture=e=>{fingers.delete(e.pointerId);request()};
 layer.onpointerleave=()=>{hover=null;request()};
 layer.onkeydown=e=>{
   if(!e.key.startsWith('Arrow')||mode===2)return;
   e.preventDefault();interrupt();lon+=(e.key==='ArrowLeft'?-8:e.key==='ArrowRight'?8:0);
   lat=clamp(lat+(e.key==='ArrowUp'?8:e.key==='ArrowDown'?-8:0),-85,85);request();
 };
 function request(){if(!frame&&visible)frame=requestAnimationFrame(draw)}
 function draw(now){
   frame=0;if(!visible)return;
   const animate=playing&&!document.hidden;
   if(animate&&!focus&&now-last<(intro?35:65)){request();return}
   if(animate)elapsed+=min(80,now-last)/1000;
   last=now;
   if(intro&&available){
     started||=now;const reveal=clamp((innerHeight-stage.getBoundingClientRect().top)/max(1,stage.clientHeight),0,1);
     const f=animate?min(1,(now-started)/3200+reveal*.15):1;
     lon=48+78*(1-f)**3;lat=22*f;zoom=.88+.12*f;
     if(f>.995){intro=false;sync()}
   }
   if(animate&&!intro&&drift&&available)lon=48+9*sin(elapsed*.10-.30);
   if(focus){
     const f=reduce.matches?1:min(1,(now-focus.time)/950),s=f*f*(3-2*f);
     lon=focus.x+focus.dx*s;lat=focus.y+focus.dy*s;zoom=focus.z+focus.dz*s;if(f>=1)focus=null;
   }else if(!fingers.size&&abs(velocity)>.01&&!reduce.matches){lon+=velocity;velocity*=.9}
   const w=stage.clientWidth,h=stage.clientHeight,d=min(devicePixelRatio,1.6,1300/w);
   if(!w||!h)return;
   for(const c of [canvas,layer])if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
   const R=min(w,h)*.445*zoom,flat=mode===2||!available;
   if(!flat)glDraw(R*d);
   ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
   const a=sin(lat*rad),b=cos(lat*rad),scale=min(w/133,h/63);
   function project([x,y],lift=0){
     if(flat)return [w/2+(x-53)*scale,h/2-(y-19)*scale-lift*scale*30,1];
     const Y=y*rad,X=(x-lon)*rad,z=cos(Y)*cos(X),r=R*(1+lift);
     return [w/2+r*cos(Y)*sin(X),h/2-r*(b*sin(Y)-a*z),a*sin(Y)+b*z];
   }
   if(flat&&atlas.naturalWidth){
     ctx.save();ctx.globalAlpha=.42;
     ctx.drawImage(atlas,w/2-233*scale,h/2-71*scale,360*scale,180*scale);
     ctx.fillStyle='#0b2544';ctx.fillRect(0,0,w,h);ctx.restore();
   }
   hits=[];polygons=[];
   for(const [country,rings] of Object.entries(borders)){
     const on=places.includes(country)&&(country===hover||(!hover&&selected===country));
     for(const ring of rings){
       const path=new Path2D();let start=true;
       for(const pt of ring){
         const [x,y,z]=project(pt);if(z<0){start=true;continue}
         if(start)path.moveTo(x,y);else path.lineTo(x,y);start=false;
       }
       if(start)continue;
       polygons.push([path,country]);
       ctx.fillStyle=on?'#f8b04550':flat?'#22425b88':'#ffffff04';ctx.fill(path);
       ctx.strokeStyle=on?'#ffe0a0':flat||mode===1?'#83b2d7a0':'#e9e8cf55';
       ctx.lineWidth=on?1.2:.65;ctx.stroke(path);
     }
   }
   function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
   const labels=[];
   for(const c of places){
     const p=coords[c],on=c===(hover||selected),[x,y,z]=project(p);
     if(z<0)continue;
     hits.push([x,y,c]);
     const arc=f=>project([origin[0]+(p[0]-origin[0])*f,origin[1]+(p[1]-origin[1])*f+sin(f*Math.PI)*abs(p[0]-origin[0])*.19],sin(f*Math.PI)*min(.12,abs(p[0]-origin[0])*.003));
     if(project(origin)[2]>0){
       ctx.beginPath();
       for(let k=0;k<=55;k++){const [u,v]=arc(k/55);ctx.lineTo(u,v)}
       ctx.lineWidth=on?2:1.25;ctx.strokeStyle=on?'#ffdc96':'#ffda90dc';ctx.stroke();
       const [u,v]=arc((elapsed*.19+p[0])%1);dot(u,v,on?6:4,'#ffca584d');dot(u,v,on?3:2,'#fff7cd');
     }
     dot(x,y,on?11:5,'#ffbf473b');dot(x,y,on?5:2.7,on?'#fff':'#ffcf79');
     if(on||flat||zoom>2)labels.push([x,y,c,on]);
   }
   const [x,y,z]=project(origin);
   if(z>0){
     dot(x,y,12+4*sin(elapsed*2),'#84deff40');dot(x,y,4,'#a6efff');
     labels.push([x,y,t('Sharjah','الشارقة'),true]);
   }
   ctx.font='500 12px Arial';ctx.textAlign='center';
   const used=[];
   for(const [x,y,c,on] of labels.sort((a,b)=>Number(b[3])-Number(a[3]))){
     const text=tr(c),width=ctx.measureText(text).width+15;
     if(x<0||x>w||y<0||y>h)continue;
     const left=clamp(x-width/2,4,w-width-4);
     const top=[y-34,y+13,y-59].find(v=>v>4&&v<h-45&&!used.some(([l,r,u])=>left<r&&left+width>l&&abs(u-v)<24));
     if(!top)continue;
     used.push([left,left+width,top]);ctx.fillStyle='#05121ee8';ctx.fillRect(left,top,width,22);
     ctx.fillStyle=on?'#ffdfa1':'#d7e4ec';ctx.fillText(text,left+width/2,top+15);
   }
   if(animate||focus||(!reduce.matches&&abs(velocity)>.01&&!fingers.size))request();
 }
 function fallback(){loading.hidden=true;available=false;buttons[0].disabled=buttons[1].disabled=true;view(2)}
 canvas.addEventListener('webglcontextlost',fallback);
 refresh();sync();
 if(location.hash==='#footprint')requestAnimationFrame(()=>box.scrollIntoView({block:'start',behavior:'instant'}));
 let loaded=false;
 new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting;
   if(visible&&!loaded){
     loaded=true;
     atlas.src='media/orbit/day.webp';
     fetch('media/orbit/borders.json').then(r=>r.json()).then(data=>{borders=data;request()}).catch(()=>{});
     earth().then(draw=>{loading.hidden=true;available=true;glDraw=draw;request()}).catch(fallback);
   }
   request();
 },{rootMargin:'100px'}).observe(stage);
 new ResizeObserver(request).observe(stage);
 document.addEventListener('visibilitychange',request);
})();
