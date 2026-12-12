// Orthographic inspection viewer. OD, plate, pitch circle and drilling use the
// catalogue row. The hub contour, bevels and schedule-dependent bore are indicative.
window.flangeStudio = stage => engineeringViewer(stage,'flange');
window.engineeringViewer = function(stage,product) {
  const flange=product==='flange',valve=product==='valve';
  stage.classList.add('eng-stage','eng-'+product);
  const initial=valve?[.68,.34]:flange?[-.67,.43]:[-.92,.49];
  let turn=0,anim=0;
  const make=(tag,cls,txt)=>{const n=document.createElement(tag);n.className=cls;if(txt)n.textContent=tr(txt);return n;};
  const fields=make('div','fs-fields');
  function select(label,options){
    const l=make('label','',label),s=make('select','');
    for(const value of ['',...options])s.add(new Option(tr(value||'To confirm'),value));
    l.append(s);fields.append(l);return s;
  }
  const grade=select('Requested grade',['A105','A350 LF2','A182 F304L','A182 F316L']);
  const face=select('Requested facing',['RF','FF','RTJ']);
  const notice=make('small','','Subject to technical review. The illustration shows the nominal profile only.');
  fields.append(notice);
  const spec=()=>[grade.value||tr('Grade to confirm'),face.value||tr('Facing to confirm')].join(' · ');
  const canvas=make('canvas','fs-canvas'),toolbar=make('div','fs-tools'),modes=make('div','fs-modes');
  const caption=make('small','fs-caption'),wrap=make('div','fs-view');
  let mode='3D',yaw=initial[0],pitch=initial[1],zoom=1,draw,active=false,frame=0,cut=false,available=false,visible=false;
  const paint=(low=false)=>{
    cancelAnimationFrame(frame);
    if(active&&visible)frame=requestAnimationFrame(()=>draw(low));
  };
  function button(parent,label,action){
    const b=make('button','',label);b.type='button';b.onclick=action;parent.append(b);return b;
  }
  const three=button(modes,'3D',()=>{mode='3D';sync();});
  const plan=button(modes,'Drawing',()=>{mode='Drawing';sync();});
  const section=button(toolbar,'Section',()=>{cut=!cut;sync();});
  const scale=step=>{zoom=Math.min(2.5,Math.max(.65,zoom+step));paint();};
  button(toolbar,'−',()=>scale(-.15)).ariaLabel=tr('Zoom out');
  button(toolbar,'+',()=>scale(.15)).ariaLabel=tr('Zoom in');
  button(toolbar,'Reset',()=>{cancelAnimationFrame(anim);turn=0;yaw=initial[0];pitch=initial[1];zoom=1;cut=false;sync();});
  const rotate=button(toolbar,'↻',()=>{
    cancelAnimationFrame(anim);
    const start=performance.now(),base=turn;
    function step(now){
      const u=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,Math.max(0,now-start)/1250);
      turn=base+Math.PI*1.5*u*u*(3-2*u);paint(u<1);
      if(u<1)anim=requestAnimationFrame(step);
    }
    step(start);
  });
  rotate.ariaLabel=rotate.title=tr('Turn handwheel');
  const expand=button(modes,'⛶',()=>{
    const open=stage.classList.toggle('eng-full');
    if(stage.showPopover){if(open){stage.popover='manual';stage.showPopover();}else{stage.hidePopover();stage.removeAttribute('popover');}}
    document.body.classList.toggle('eng-lock',open);
    expand.setAttribute('aria-pressed',open);
    if(open)stage.scrollTop=0;
    paint();
  });
  expand.ariaLabel=expand.title=tr('Full screen');
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&stage.classList.contains('eng-full'))expand.click();});
  function sync(){
    rotate.hidden=!valve||row.code>2;
    active=available&&mode==='3D';
    stage.classList.toggle('fs-active',active);
    three.disabled=!available;
    three.setAttribute('aria-pressed',active);plan.setAttribute('aria-pressed',!active);
    section.setAttribute('aria-pressed',cut);
    finish.hidden=toolbar.hidden=canvas.hidden=!active;
    caption.textContent=tr(active?'Drag to rotate · Illustrative profile':available?'Drawing':'Reference drawing only');
    paint();
  }
  canvas.tabIndex=0;canvas.setAttribute('aria-label',tr('Rotate the model with the arrow keys'));
  let drag=null;
  canvas.onpointerdown=e=>{if(drag)return;drag=[e.clientX,e.clientY,yaw,pitch,e.pointerId];canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{
    if(!drag||drag[4]!==e.pointerId)return;
    yaw=drag[2]+(e.clientX-drag[0])*.012;pitch=drag[3]+(e.clientY-drag[1])*.012;paint(true);
  };
  canvas.onlostpointercapture=()=>{drag=null;paint();};
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();yaw+=e.key==='ArrowLeft'?-.16:e.key==='ArrowRight' ? .16 : 0;
    pitch+=e.key==='ArrowUp'?-.16:e.key==='ArrowDown' ? .16 : 0;paint();
  };
  const finish=make('div','eng-finishes');
  finish.setAttribute('role','group');finish.ariaLabel=tr('Surface preview');
  let tone=0;
  ['Satin','Graphite','Bronze'].forEach((label,i)=>{
    const b=button(finish,'',()=>{
      tone=i;
      [...finish.children].forEach((el,j)=>el.setAttribute('aria-pressed',i===j));
      paint();
    });
    b.ariaLabel=b.title=tr('Surface preview')+' · '+tr(label);
    b.setAttribute('aria-pressed',i===0);
  });
  wrap.append(canvas,modes,toolbar,caption,finish);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;paint();},{rootMargin:'240px'}).observe(stage);
  // Keep floating enquiry controls clear of the viewer while it is on screen.
  new IntersectionObserver(([e])=>document.body.classList.toggle('eng-inspecting',e.isIntersecting)).observe(stage);
  new ResizeObserver(()=>paint()).observe(stage);
  let row,kind;
  function update(r,state){
    row=r;kind=state.type;
    stage.append(wrap);
    available=!!draw&&(flange?!!(r.hole&&r.bc&&r.t&&r.n):!!r.od);
    stage.dataset.model=state.type;
    stage.dataset.measure=r.measure||'';
    if(!available&&!flange){wrap.hidden=true;}else wrap.hidden=false;
    sync();
  }
  function setup(){
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,preserveDrawingBuffer:true});
    if(!gl)return;
    const program=gl.createProgram();
    function shader(type,source){
      const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);
    }
    shader(gl.VERTEX_SHADER,`#version 300 es
    out vec2 uv;
    void main(){uv=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(uv,0.,1.);}`);
    shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec2 uv;out vec4 color;
    uniform vec4 plate,hub,view;
    uniform vec3 pose;uniform float tone;
    const float PI=3.14159265;
    mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    vec3 object(vec3 p){p.yz=spin(pose.y)*p.yz;p.xz=spin(pose.x)*p.xz;return p;}
    vec3 world(vec3 p){p.xz=spin(-pose.x)*p.xz;p.yz=spin(-pose.y)*p.yz;return p;}
    float joinRound(float a,float b,float k){vec2 q=max(vec2(a,b)+k,0.);return min(max(a,b),-k)+length(q);}
    ${valve?`    float cyl(vec2 p,float y,float r,float h){return joinRound(length(p)-r,abs(y)-h,.005);}
    float surface(vec3 p){
      // x runs along the line. Body, bolted bonnet, yoke and operator are separate solids.
      p.y+=plate.y;
      float x=abs(p.x),y=p.y,r=length(p.yz),a=length(p.xz);
      float h=plate.x,w=plate.z,H=plate.w,k=hub.x;
      float b=hub.y;
      float d=cyl(p.yz,p.x,b*.69,h);
      float shell=length(p*vec3(k==1.?1.45:k==6.?3.2:1.,1.,1.))-b;
      if(k==6.)shell=max(r-b,x-h);
      d=min(d,shell*.68);
      if(k!=6.){
        float f=cyl(p.yz,x-h+.042,b*1.29,.045);
        float ang=mod(atan(p.z,p.y)+PI,PI/4.)-PI/8.;
        f=max(f,.033-length(vec2(cos(ang),sin(ang))*r-vec2(b*1.02,0.)));
        d=min(d,f);
      }
      d=max(d,b*.48-r);
      float cap=b*1.18;
      d=min(d,cyl(p.xz,y-b*.72,b*.73,b*.47));
      d=min(d,cyl(p.xz,y-cap,b*.98,.052));
      d=max(d,.008-abs(y-cap));
      float t=mod(atan(p.z,p.x)+PI,PI/4.)-PI/8.;
      vec2 bolt=vec2(cos(t),sin(t))*a-vec2(.84*b,0.);
      d=min(d,cyl(bolt,y-cap,.029,.087));
      if(k==3.)d=min(d,cyl(p.xz,y-cap-.048,b*.62,.047));
      else if(k>=4.){
        d=min(d,cyl(p.xz,y-cap-.12,.055,.14));
        vec3 lever=p-vec3(.23,cap+.25,0.);
        lever.xz=spin(hub.z)*lever.xz;
        d=min(d,cyl(lever.yz,lever.x,.038,.35));
      }else{
        float top=H-.12;
        float m=clamp((y-cap)/(top-cap),0.,1.);
        vec2 rail=vec2(abs(p.x)-mix(.18,.082,smoothstep(.62,1.,m)),p.z);
        d=min(d,cyl(p.xz,y-cap-.20,.066,.036));
        d=min(d,cyl(p.xz,y-(cap+.26),.043,.09));
        d=min(d,cyl(p.xz,y-top+.07,.072,.028));
        d=min(d,cyl(rail,y-(cap+top)*.5,.033,(top-cap)*.5));
        d=min(d,cyl(p.xz,y-top,.115,.044));
        d=min(d,cyl(p.xz,y-(H+cap)*.5,.023+.003*sin(y*290.),(H-cap)*.5+.042));
        d=min(d,cyl(p.xz,y-cap-.10,.085,.05));
        d=min(d,length(vec2(a-w,y-H))-.031);
        d=min(d,cyl(p.xz,y-H,.066,.05));
        vec2 s=spin(hub.z)*p.xz;
        d=min(d,max(max(min(abs(s.x),abs(s.y))-.018,abs(y-H)-.017),a-w));
      }
      if(view.y>.5){
        d=max(d,min(p.z,b*1.52-y));
        if(k<3.)d=min(d,cyl(p.xz,y-cap*.55,.026,cap*.45));
        if(k==4.)d=min(d,max(length(p)-b*.74,b*.42-r));
        else if(k==6.||k==3.)d=min(d,cyl(p.yz,p.x,b*.48,.021));
        else d=min(d,cyl(p.xz,y-.055-hub.w*.115,b*.42,.032));
      }
      return d;
    }
`:!flange?`    float cyl(vec2 p,float y,float r,float h){return joinRound(length(p)-r,abs(y)-h,.005);}
    float surface(vec3 p){
      float edge=abs(p.z)-plate.x;
      float r=length(p.xy);
      float d=joinRound(r-plate.y,edge,.006);
      if(plate.z>0.)d=max(d,plate.z-r);
      if(view.y>.5)d=max(d,min(-p.x+.18*p.y,p.y+.18*p.x));
      return d;
    }
`:`
    float surface(vec3 p){
      float r=length(p.xy),z=p.z;
      float d=joinRound(r-1.,abs(z)-plate.x,.012);
      float a=mod(atan(p.y,p.x)+PI,2.*PI/plate.w)-PI/plate.w;
      float hole=length(vec2(cos(a),sin(a))*r-vec2(plate.y,0.))-plate.z;
      d=joinRound(d,-hole,.006);
      float t=clamp((z-plate.x)/max(.001,hub.z),0.,1.);
      float neck=max((r-mix(hub.y,hub.x,t))*.78,max(z-plate.x-hub.z,-z));
      if(hub.z>.0)d=min(d,neck);
      if(hub.w>.0)d=min(d,max(r-hub.w,abs(z+plate.x)-.012));
      if(view.x>.0)d=joinRound(d,view.x-r,.007);
      if(view.y>.5)d=max(d,min(p.x,p.y));
      return d;
    }
    `}
    float soft(float a,float b,float x){return smoothstep(a,b,x);}
    float hash(vec2 p){return fract(sin(dot(p,vec2(16.424,77.61)))*4132.4);}
    void main(){
      vec2 q=uv*vec2(view.z,1.)*pose.z;
      vec3 off=vec3(0.,0.,${flange?"hub.z*.32":"0."});
      vec3 ro=object(vec3(q,2.5))+off,rd=object(vec3(0.,0.,-1.));
      float t=.8;vec3 p;float d;
      for(int i=0;i<90;i++){p=ro+rd*t;d=surface(p);if(d<.00065||t>4.3)break;t+=d*.91;}
      if(d>.002||t>4.3){color=vec4(0.);return;}
      vec2 h=vec2(.001,0.);
      vec3 n=normalize(vec3(surface(p+h.xyy)-surface(p-h.xyy),surface(p+h.yxy)-surface(p-h.yxy),surface(p+h.yyx)-surface(p-h.yyx)));
      vec3 N=world(n),V=normalize(vec3(-q*.32,1.)),R=reflect(-V,N);
      float ao=1.;
      for(int i=1;i<=4;i++){float l=float(i)*.055;ao-=max(0.,l-surface(p+n*l))*.83;}
      float angle=atan(p.y,p.x),radius=length(p.xy);
      float field=R.x*.79+R.y*.54;
      float bands=.27+.21*R.y+.45*exp(-pow(abs(field+.42)*4.,2.))+.54*exp(-pow(abs(field-.54)*6.,2.));
      bands+=.20*exp(-pow(abs(field+.83)*18.,2.));
      float lathe=.5+.5*cos(2.*angle+.5+pose.x*1.7);
      float face=abs(n.z);
      float luminance=mix(bands,.46+.34*lathe+.13*p.y+.11*bands,face);
      luminance+=.13*pow(1.-abs(dot(N,V)),3.);
      float grain=hash(gl_FragCoord.xy)-.5;
      luminance+=.033*grain+.026*sin(radius*1060.)*face;
      vec3 metal=vec3(.94,.975,1.03)*luminance*ao;
      if(tone>.5)metal*=tone>1.5?vec3(1.24,.84,.54):vec3(.50,.56,.63);
      metal+=vec3(.13,.09,.035)*smoothstep(.0,1.,N.x)*.65;
      if(view.y>.5 && (${valve?"abs(p.z)<.002&&p.y+plate.y<hub.y*1.52":flange?"abs(p.x)<.002&&p.y>0.||abs(p.y)<.002&&p.x>0.":"abs(p.x-.18*p.y)<.002&&p.y>0.||abs(p.y+.18*p.x)<.002&&p.x<0."}))metal=vec3(.95,.47,.23)*(.8+.12*sin(190.*(p.z+radius)));
      color=vec4(metal,1.);
    }`);
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const loc=name=>gl.getUniformLocation(program,name);
    draw=low=>{
      const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
      const ratio=Math.min(devicePixelRatio*1.3,(low?370:1100)/Math.max(w,h));
      const W=Math.round(w*ratio),H=Math.round(h*ratio);
      if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
      gl.viewport(0,0,W,H);gl.uniform1f(loc("tone"),tone);
      if(!flange){
        if(valve){
          const H=row.height,body=row.body;
          gl.uniform4f(loc('plate'),row.half,(H-1.29*body)*.5,row.wheel,H);
          gl.uniform4f(loc('hub'),row.code,body,turn,Math.abs(Math.sin(turn/3)));
        }else{
          const radius=row.radius;
          gl.uniform4f(loc('plate'),row.half,radius,radius*(row.inner/row.od),0);
          gl.uniform4f(loc('hub'),0,0,0,0);
        }
        gl.uniform4f(loc('view'),0,Number(cut),w/h,0);
        gl.uniform3f(loc('pose'),yaw,pitch,(valve?1.18:1.15)*Math.max(1,h/w)/zoom);
        gl.drawArrays(gl.TRIANGLES,0,3);
        return;
      }
      const f=label=>parseFloat(row.f.find(v=>DIMS.labels[v[0]]===label)?.[1])||0;
      const nominal=Object.values(DIMS.flanges['weld-neck']).flat().find(v=>v.s===row.s);
      const pipe=f('Pipe OD')||parseFloat(nominal?.f.find(v=>DIMS.labels[v[0]]==='Pipe OD')?.[1])||0;
      const bore=kind==='blind'?0:(f('STD bore')||(kind==='large-a'?pipe*.95:pipe)||row.rf*.64)/row.od;
      const radius=Math.max(bore+.028,pipe/row.od);
      const root=row.root?row.root/row.od:Math.min((row.bc-row.hole)/row.od-.018,Math.max(radius+.032,row.rf/row.od*.97));
      const length=Math.max(0,((row.hub||0)-row.t)*2/row.od);
      gl.uniform4f(loc('plate'),row.t/row.od,row.bc/row.od,row.hole/row.od,row.n);
      gl.uniform4f(loc('hub'),kind==='large-a'?pipe/row.od:kind==='weld-neck'?radius:root,root,length,(row.rf||0)/row.od);
      gl.uniform4f(loc('view'),bore,Number(cut),w/h,0);
      gl.uniform3f(loc('pose'),yaw,pitch,1.19*Math.max(1,h/w)/zoom);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }
  try{setup();}catch(e){console.warn('Using flange elevation',e);}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();draw=null;available=false;sync();});
  canvas.addEventListener('webglcontextrestored',()=>{setup();update(row,{type:kind});});
  return {update,fields,spec};
};
