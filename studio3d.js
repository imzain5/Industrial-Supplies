// Orthographic inspection viewer. OD, plate, pitch circle and drilling use the
// catalogue row. The hub contour, bevels and schedule-dependent bore are indicative.
window.flangeStudio = function(stage) {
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
  let mode='3D',yaw=-.67,pitch=.43,zoom=1,draw,active=false,frame=0,cut=false,available=false,visible=false;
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
  button(toolbar,'Reset',()=>{yaw=-.67;pitch=.43;zoom=1;cut=false;sync();});
  function sync(){
    active=available&&mode==='3D';
    stage.classList.toggle('fs-active',active);
    three.disabled=!available;
    three.setAttribute('aria-pressed',active);plan.setAttribute('aria-pressed',!active);
    section.setAttribute('aria-pressed',cut);
    toolbar.hidden=canvas.hidden=!active;
    caption.textContent=tr(active?'Drag to rotate · Illustrative profile':available?'Front elevation':'Reference drawing only');
    paint();
  }
  canvas.tabIndex=0;canvas.setAttribute('aria-label',tr('Rotate the flange with the arrow keys'));
  let drag=null;
  canvas.onpointerdown=e=>{if(drag)return;drag=[e.clientX,e.clientY,yaw,pitch,e.pointerId];canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{
    if(!drag||drag[4]!==e.pointerId)return;
    yaw=drag[2]+(e.clientX-drag[0])*.012;pitch=drag[3]+(e.clientY-drag[1])*.012;paint(true);
  };
  canvas.onlostpointercapture=()=>{drag=null;paint();};
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();yaw+=e.key==='ArrowLeft'?-.16:e.key==='ArrowRight'?.16:0;
    pitch+=e.key==='ArrowUp'?-.16:e.key==='ArrowDown'?.16:0;paint();
  };
  wrap.append(canvas,modes,toolbar,caption);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;paint();},{rootMargin:'240px'}).observe(stage);
  new ResizeObserver(()=>paint()).observe(stage);
  let row,kind;
  function update(r,state){
    row=r;kind=state.type;
    stage.append(wrap);
    available=!!draw&&!!r.hole&&!!r.bc&&!!r.t&&!!r.n;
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
    uniform vec3 pose;
    const float PI=3.14159265;
    mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    vec3 object(vec3 p){p.yz=spin(pose.y)*p.yz;p.xz=spin(pose.x)*p.xz;return p;}
    vec3 world(vec3 p){p.xz=spin(-pose.x)*p.xz;p.yz=spin(-pose.y)*p.yz;return p;}
    float joinRound(float a,float b,float k){vec2 q=max(vec2(a,b)+k,0.);return min(max(a,b),-k)+length(q);}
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
    float soft(float a,float b,float x){return smoothstep(a,b,x);}
    float hash(vec2 p){return fract(sin(dot(p,vec2(16.424,77.61)))*4132.4);}
    void main(){
      vec2 q=uv*vec2(view.z,1.)*pose.z;
      vec3 off=vec3(0.,0.,hub.z*.32);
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
      metal+=vec3(.13,.09,.035)*smoothstep(.0,1.,N.x)*.65;
      if(view.y>.5 && (abs(p.x)<.002&&p.y>0.||abs(p.y)<.002&&p.x>0.))metal=vec3(.95,.47,.23)*(.8+.12*sin(190.*(p.z+radius)));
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
      gl.viewport(0,0,W,H);
      const f=label=>parseFloat(row.f.find(v=>DIMS.labels[v[0]]===label)?.[1])||0;
      const nominal=Object.values(DIMS.flanges['weld-neck']).flat().find(v=>v.s===row.s);
      const pipe=f('Pipe OD')||parseFloat(nominal?.f.find(v=>DIMS.labels[v[0]]==='Pipe OD')?.[1])||0;
      const bore=kind==='blind'?0:(f('STD bore')||pipe||row.rf*.64)/row.od;
      const radius=Math.max(bore+.028,pipe/row.od);
      const root=Math.min((row.bc-row.hole)/row.od-.018,Math.max(radius+.032,row.rf/row.od*.97));
      const length=Math.max(0,((row.hub||0)-row.t)*2/row.od);
      gl.uniform4f(loc('plate'),row.t/row.od,row.bc/row.od,row.hole/row.od,row.n);
      gl.uniform4f(loc('hub'),kind==='weld-neck'?radius:root,root,length,(row.rf||0)/row.od);
      gl.uniform4f(loc('view'),bore,Number(cut),w/h,0);
      gl.uniform3f(loc('pose'),yaw,pitch,1.19*Math.max(1,h/w)/zoom);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }
  try{setup();}catch(e){console.warn('Using flange elevation',e);}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();draw=null;available=false;sync();});
  canvas.addEventListener('webglcontextrestored',()=>{setup();available=!!draw&&!!row.hole;sync();});
  return {update,fields,spec};
};
