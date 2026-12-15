// Geometry is dimensionless and illustrative. Catalogue dimensions and RFQ values
// are intentionally independent of the preview proportions.
const pi=Math.PI, tau=pi*2, {sin,cos}=Math;
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],O=[0,0,0];
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k);
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const norm=v=>v.map(x=>x/(Math.hypot(...v)||1));


function geometry(key,s){
  const vertices=[],pins=[];
  let part=0, delta=O, size=1.6;
  const pin=(point,en,ar)=>pins.push({point,delta,en,ar});
  function quad(a,b,c,d,material,na,nb){
    const n=na||norm(cross(add(b,a,-1),add(d,a,-1)));
    const push=(p,v)=>vertices.push(...p,...v,...delta,material,part);
    push(a,n);push(b,nb||n);push(c,nb||n); push(a,n);push(c,nb||n);push(d,n);
  }
  function box(p,x,y,z,m=0){
    const slice=s.cut&&['steel','solar','cooling'].includes(key);
    if(slice){
      if(p[2]>=z/2)return;
      if(p[2]>-z/2){
        const low=p[2]-z/2;
        p=[p[0],p[1],low/2];z=-low;
      }
    }
    const r=[x/2,y/2,z/2];
    for(let i=0;i<3;i++)for(const sign of [-1,1]){
      const pt=(u,v)=>p.map((n,j)=>n+r[j]*[sign,u,v][(j-i+3)%3]);
      quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),slice&&i===2&&sign>0?3:m);
    }
  }
  // Closed annular profile including its bore and cut faces.
  function tube(p,axis,R,r,L,m=0,N=56,section=true,end=R){
    const u=norm(cross(axis,Math.abs(axis[1])>.9?Z:Y)),v=cross(axis,u);
    const radial=a=>add(u.map(k=>k*cos(a)),v,sin(a));
    const at=(a,b,h)=>add(add(p,axis,h),radial(a),b);
    const cut=section&&s.cut, h=L/2;
    for(let j=0;j<(cut?N/2:N);j++){
      const a=tau*j/N,b=tau*(j+1)/N;
      const side=(x,y,m1)=>{
        const normal=t=>N<=8?undefined:norm(add(radial(t),axis,(x-y)/L));
        quad(at(a,x,-h),at(b,x,-h),at(b,y,h),at(a,y,h),m1,normal(a),normal(b));
      };
      side(R,end,m);
      if(r)side(r,r,m===0?1:m);
      for(const z of [-h,h]){
        const w=z<0?R:end;
        quad(at(a,r,z),at(b,r,z),at(b,w,z),at(a,w,z),m,axis,axis);
      }
    }
    if(cut)for(const a of [0,pi])quad(at(a,r,-h),at(a,R,-h),at(a,end,h),at(a,r,h),3);
  }
  const disc=(x,R,r,L,m=0,N=64,cut=true)=>tube([x,0,0],X,R,r,L,m,N,cut);
  function flange(x,sign=1,bolts=false){
    // The two drilled faces use a polar hole mask. Inner cylinders form the bore walls.
    disc(x,.87,.34,.19,5,128);
    disc(x-sign*.106,.55,.34,.022);
    tube([x+sign*.25,0,0],X,sign>0?.53:.395,.34,.31,0,64,true,sign>0?.395:.53);
    for(let i=0;i<(s.cut?4:8);i++){
      const a=(i+.5)*tau/8,y=.701*sin(a),z=-.701*cos(a);
      // Open drilled holes, aligned with the plate mask.
      for(let j=0;j<28;j++){
        const q=(k,t)=>[x+t,y+.082*sin(tau*k/28),z+.082*cos(tau*k/28)];
        quad(q(j,-.095),q(j+1,-.095),q(j+1,.095),q(j,.095),1);
      }
      if(bolts){
        delta=[.95,0,0];
        tube([0,y,z],X,.06,0,.81,1,24,false);
        for(const n of [-1,1]){
          delta=[n*1.05,0,0];
          tube([n*.31,y,z],X,.112,.06,.105,0,6,false);
        }
        delta=[sign*.6,0,0];
      }
    }
  }
  function valve(x){
    // Keep all valve parts on the same axis when the whole joint separates.
    const offset=delta[0];
    const lift=s.travel*.22;
    tube([x,0,0],X,.35,.24,1.45);
    for(const side of [-1,1])tube([x+side*.68,0,0],X,.54,.24,.12);
    tube([x,.11,0],Y,.48,.27,.61,0,64,true,.42);
    tube([x,.44,0],Y,.54,.18,.12);
    delta=[offset,.36,0];
    tube([x,.55,0],Y,.54,.1,.095);
    tube([x,.73,0],Y,.38,.09,.28,0,48,true,.15);
    for(const n of [-1,1])box([x+n*.24,1.06,0],.07,.5,.085);
    box([x,1.3,0],.54,.085,.1);
    delta=[offset,.62,0];
    tube([x,.88+lift,0],Y,.055,0,1.33,1,32,false);
    tube([x,.24+lift,0],Y,.23,0,.115,2,48,false);
    const h=1.53+lift;
    tube([x,h,0],Y,.52,.46,.07,1,72,false);
    tube([x,h,0],Y,.105,.01,.15,0,6,false);
    for(let i=0;i<5;i++){
      const d=i*tau/5+s.travel*3.9;
      tube([x+.26*cos(d),h,.26*sin(d)],[cos(d),0,sin(d)],.027,0,.47,0,14,false);
    }
    pin([x,h,0],'Handwheel · operator','عجلة التشغيل');
    delta=[offset,0,0];pin([x,.44,.35],'Bolted bonnet','غطاء مثبت بالمسامير');
  }
  const holes=(n,R,fn)=>{for(let i=0;i<n;i++)fn(R*cos(tau*i/n),R*sin(tau*i/n),i)};
  switch(key){
    case 'assembly':
      size=4.2;
      part=1;delta=[-1,0,0];disc(-2.45,.395,.34,1.4);
      pin([-2.45,.39,0],'Pipe · confirm schedule','الأنبوب · حدّد السماكة');
      part=2;delta=[-.65,0,0];flange(-1.35,-1);
      pin([-1.35,.87,0],'Flange pair','زوج الفلنجات');
      part=3;delta=O;disc(-1.22,.59,.345,.045,2);
      pin([-1.22,-.59,0],'Sealing ring','حلقة الإحكام');
      part=2;delta=[.65,0,0];flange(-1.09);
      part=4;holes(8,.701,(_,__,i)=>{
        const a=(i+.5)*tau/8,y=.701*sin(a),z=-.701*cos(a);
        delta=[1.1,0,0];tube([-1.22,y,z],X,.06,0,.78,1,18,false);
        for(const n of [-1,1]){
          delta=[n*1.15,0,0];tube([-1.22+n*.29,y,z],X,.107,.06,.11,0,6,false);
        }
      });
      delta=[1.1,0,0];pin([-.85,0,.7],'Studs and nuts','المسامير والصواميل');
      part=5;delta=[1.45,0,0];valve(1.14);
      // Short connecting spool between the joint and the illustrative valve.
      delta=[.93,0,0];disc(-.145,.395,.34,1.08);disc(.34,.54,.34,.1);
      break;
    case 'flanges':
      size=1.43;
      for(const sign of [-1,1]){
        delta=[sign*.6,0,0];flange(sign*.13,sign,sign===1);
      }
      delta=O;disc(0,.575,.34,.042,2);
      pin([0,-.575,0],'Gasket · sealing face','الحشية · سطح الإحكام');
      delta=[.6,0,0];pin([.53,0,.37],'Weld neck','عنق اللحام');
      delta=[1.05,0,0];pin([.34,.65,0],'Bolt circle','دائرة المسامير');break;
    case 'valves':size=1.85;valve(0);pin([.72,0,0],'Flanged end','طرف بفلنجة');break;
    case 'pipes':case 'boiler':case 'bars':{
      const bar=key==='bars',r=s.radius, bore=bar?0:r*(1-s.wall);
      disc(0,r,bore,bar?s.length:2.34,0,96);
      pin([bar?s.length/2:1.17,r*.85,0],bar?'Solid end':'Tube wall',bar?'طرف مصمت':'جدار الأنبوب');
      pin([-.62,r,0],'Outer surface','السطح الخارجي'); break;
    }
    case 'fire':{
      // Representative sprinkler silhouette for the fire protection category.
      tube([0,.72,0],Y,.29,.15,.53,2);
      for(let i=0;i<10;i++)tube([0,.52+i*.046,0],Y,.319,.29,.025,2,36);
      tube([0,.37,0],Y,.46,.15,.19,2,6);
      for(const x of [-1,1]){
        box([x*.33,-.1,0],.094,.86,.14,2);
        box([x*.2,-.55,0],.35,.09,.14,2);
      }
      tube([0,-.12,0],Y,.092,0,.72,7);
      tube([0,-.66,0],Y,.12,0,.27,2);
      tube([0,-.8,0],Y,.5,0,.058,2);
      pin([.3,.7,0],'Sprinkler · inlet','مدخل المرشّ');
      pin([0,-.8,0],'Deflector','صفيحة توزيع المياه');break;
    }
    case 'forklift':{
      disc(-.36,.37,.29,1.46,1);disc(-1.06,.42,0,.11);
      disc(.33,.42,.22,.14);disc(.59,.21,0,1.23);
      tube([1.23,0,0],Z,.25,.13,.3,1);
      pin([1.24,.17,0],'Hydraulic cylinder · eye','عروة الأسطوانة الهيدروليكية');
      pin([-.64,.37,0],'Barrel','جسم الأسطوانة');break;
    }
    case 'steel':case 'solar':case 'cooling':{
      const n=key==='steel'?5:1;
      for(let i=0;i<n;i++){
        const y=n===1?0:i-2;
        delta=[0,y*.12,0];
        box([0,y*(s.wall+.012),0],2.26,s.wall,1.38,key==='solar'?0:1);
      }
      if(key==='solar')for(let i=0;i<12;i++)for(let j=0;j<6;j++)
        box([(i-5.5)*.183,s.wall/2,(j-2.5)*.22],.17,.02,.21,6);
      if(key==='cooling')for(let i=0;i<82;i++){
        const x=(i-40.5)*.027;
        for(let j=0;j<(s.cut?6:12);j++){
          const z=(j-6)*.11;
          const pt=(k,h)=>[x+(k%2)*.018,h,z+.11*k];
          quad(pt(0,.09),pt(1,.09),pt(1,.34),pt(0,.34),2);
        }
      }
      pin([1.12,0,.6],key==='steel'?'Plate edge':'Panel edge',key==='steel'?'حافة اللوح':'حافة اللوحة');break;
    }
    case 'butt-weld':case 'forged':{
      if(s.variant===1){
        disc(0,.4,.33,2);tube([0,.51,0],Y,.4,.33,1.02);
        pin([0,1,0],'Branch','فرع');
      }else if(s.variant===2){
        tube(O,X,.65,.31,1.8,0,72,true,.38);
        pin([.9,.35,0],'Small end','الطرف الأصغر');
      }else{
        // Swept elbow, closed by a pair of annular end faces.
        const R=.92,r=.36;
        const pt=(a,b,h)=>[(R+h*cos(b))*cos(a)-.55,(R+h*cos(b))*sin(a)-.55,h*sin(b)];
        for(let i=0;i<48;i++)for(let j=0;j<(s.cut?20:40);j++){
          const a=i*pi/96,A=a+pi/96,b=j*tau/40,B=b+tau/40;
          for(const h of [r,.27])quad(pt(a,b,h),pt(A,b,h),pt(A,B,h),pt(a,B,h),h===r?0:1);
          if(!i)for(const t of [0,pi/2])quad(pt(t,b,r),pt(t,B,r),pt(t,B,.27),pt(t,b,.27),0);
          if(!j&&s.cut)for(const t of [0,pi])quad(pt(a,t,r),pt(A,t,r),pt(A,t,.27),pt(a,t,.27),3);
        }
        if(key==='forged'){
          tube([.37,-.54,0],Y,.44,.27,.42,0,8);
          tube([-.54,.37,0],X,.44,.27,.42,0,8);
          for(let i=0;i<9;i++)tube([-.73+i*.04,.37,0],X,.278,.25,.018,1);
        }
        pin([.37,-.55,.3],key==='forged'?'Socket':'Bend end',key==='forged'?'التجويف':'طرف الكوع');
        pin([.34,.34,0],'Outer radius','نصف القطر الخارجي');
      }break;
    }
    case 'gaskets':case 'insulation':{
      for(let i=0;i<3;i++){
        delta=[(i-1)*.59,0,0];disc(0,[.68,.96,1.22][i],[.5,.68,.96][i],.11,[0,1,2][i]);
        pin([[0,.6,0],[0,-.47,.65],[0,-.63,-.91]][i],['Inner ring','Sealing element','Outer ring'][i],['الحلقة الداخلية','عنصر الإحكام','الحلقة الخارجية'][i]);
      }
      if(key==='insulation')holes(8,1.04,(y,z)=>tube([.16,y,z],X,.085,.057,.36,0,20,false));
      break;
    }
    case 'compression':{
      disc(0,.45,.21,.6,0,6);
      for(const n of [-1,1]){
        delta=O;disc(n*.46,.335,.21,.4);
        for(let i=0;i<8;i++)disc(n*(.34+.04*i),.35,.33,.02);
        delta=[n*.18,0,0];disc(n*.69,.29,.19,.13,2);
        pin([n*.69,.29,0],'Ferrule','حلقة الضغط');
        delta=[n*.48,0,0];disc(n*.925,.46,.215,.44,0,6);
        disc(n*1.17,.38,.215,.06);
      }break;
    }
    case 'fasteners':
      disc(0,.225,0,2.45,1);
      // Continuous helical ridge with two thread flanks.
      for(let i=0;i<39*32;i++){
        if(s.cut&&i%32>15)continue;
        const edge=(k,d,r)=>[-1.19+.061*k/32+d,-r*sin(k*tau/32),r*cos(k*tau/32)];
        for(const d of [-.03,.03])quad(edge(i,0,.253),edge(i+1,0,.253),edge(i+1,d,.224),edge(i,d,.224),0);
      }
      for(const n of [-1,1]){
        const x=n*(.65+s.travel*.43);delta=[n*.5,0,0];
        disc(x,.44,.253,.35,0,6);pin([x,.4,0],'Hex nut','صامولة سداسية');
      }break;
    case 'blinds':
      for(const n of [-1,1]){
        tube([0,n*.687,0],X,.625,n===1?.42:0,.12);
        pin([0,n*1.18,0],n===1?'Open ring':'Solid disc',n===1?'حلقة مفتوحة':'قرص مصمت');
      }
      box(O,.105,.36,.26);break;
    case 'strainers':{
      disc(0,.36,.28,2);for(const n of [-1,1])disc(n,.58,.27,.12);
      const axis=norm([1,-1,0]);tube([0,0,0],axis,.42,.33,.99);
      delta=[.43,-.43,0];
      for(let i=0;i<16;i++)tube(axis.map(v=>v*(.44+.032*i)),axis,.322,.29,.023,1,32);
      pin([.54,-.54,.3],'Screen','شبكة الترشيح');
      delta=[.68,-.68,0];tube([.73,-.73,0],axis,.49,0,.15);break;
    }
    case 'exchanger':{
      for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)if(i*i+j*j<17&&(!s.cut||i<=0))
        tube([0,i*.165,j*.165],X,.07,.049,2.36,0,16,false);
      for(const x of [-1.13,-.58,0,.58,1.13]){
        delta=[x*.44,0,0];disc(x,.8,.733,.09);
      }
      pin([1.13,.77,0],'Bundle support','دعامة الحزمة');break;
    }
    case 'demisters':case 'mesh':{
      for(let k=-2;k<=2;k++){
        delta=[0,k*.19,0];
        for(let i=-18;i<=18;i++){
          const r=i*.06,l=key==='mesh'?2.2:2*Math.sqrt(1.23-r*r);
          if(!s.cut||r<=0)tube([0,k*.073,r],X,.021,0,l,0,6,false);
          tube([r,k*.073+.034,s.cut?-l/4:0],Z,.021,0,s.cut?l/2:l,1,6,false);
        }
        if(key==='demisters')tube([0,k*.073,0],Y,1.14,1.095,.079);
      }
      pin([0,.19,0],'Mesh layer','طبقة الشبك');break;
    }
    default: throw Error('No illustrative model');
  }
  return {vertices:new Float32Array(vertices),pins,size};
}

// An orthographic camera keeps the inspection points attached while dragging.
export function renderer(canvas){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true});
  if(!gl)throw Error('WebGL 2 unavailable');
  const program=gl.createProgram();
  function compile(type,source){
    const sh=gl.createShader(type);
    gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+source);
    gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program,sh);gl.deleteShader(sh);
  }
  compile(gl.VERTEX_SHADER,`
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 offset;
    layout(location=3) in vec2 code;
    uniform mat3 camera;
    uniform vec3 scale;
    uniform vec3 centre;
    out vec3 N,P;
    flat out vec2 id;
    void main(){
      N=camera*normal;P=position;id=code;
      vec3 p=camera*(position+offset*scale.z-centre);
      gl_Position=vec4(p.xy*scale.xy,-p.z*.08,1.);
    }`);
  compile(gl.FRAGMENT_SHADER,`
    in vec3 N,P;
    flat in vec2 id;
    uniform vec3 tint;
    uniform float selected;
    uniform bool lines;
    out vec4 outColor;
    void main(){
      float k=id.x;
      if(k==5.){
        float a=mod(atan(P.y,P.z),.78539816)-.39269908;
        if(length(length(P.yz)*vec2(cos(a),sin(a))-vec2(.701,0))<.082)discard;
      }
      vec3 n=normalize(N);if(n.z<0.)n=-n;
      vec3 r=reflect(vec3(0.,0.,-1.),n);
      float shine=.43+.21*dot(n,normalize(vec3(-.42,.7,.6)))+.18*r.y;
      shine+=.7*pow(max(0.,1.-abs(r.x+.32)),10.)+.5*pow(max(0.,1.-abs(r.y-.56)),13.);
      float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(7.2,42.7)))*4375.);
      shine+=.036*grain+.013*sin(length(P.yz)*640.);
      if(k==5.)shine+=.12*sin(5.*atan(P.y,P.z));
      vec3 color=tint*shine;
      if(k==1.)color*=.42;
      if(k==2.)color=vec3(1.,.57,.22)*shine;
      if(k==7.)color=vec3(1.,.13,.09)*shine;
      if(k==6.)color=vec3(.08,.25,.5)*shine;
      if(k==3.)color=vec3(1.,.51,.19)*(.92+.08*sin((gl_FragCoord.x+gl_FragCoord.y)*1.5));
      if(selected>0.&&selected==id.y)color=mix(color,vec3(1.,.5,.22),.5);
      if(lines){
        color=mix(vec3(.12,.21,.32),vec3(.91,.94,.96),smoothstep(.04,.18,n.z)*(.71+.27*n.z));
        if(k==1.)color*=.62;
      }
      outColor=vec4(color,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  [3,3,3,2].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,44,i*12)});
  const u=Object.fromEntries(['camera','scale','centre','selected','lines','tint'].map(k=>[k,gl.getUniformLocation(program,k)]));
  let mesh;
  return (key,s,rebuild)=>{
    if(rebuild||!mesh){
      mesh=geometry(key,s);
      gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
    }
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return [];
    const d=Math.min(2,devicePixelRatio,1550/w);
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
      canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    }
    const yaw=s.lines&&s.axis===1?-pi/2:s.lines?0:s.yaw,pitch=s.lines&&s.axis===2?pi/2:s.lines?0:s.pitch;
    const c=cos(yaw),a=cos(pitch),b=sin(pitch),v=sin(yaw);
    const mat=[c,v*b,-v*a,0,a,b,v,-c*b,c*a];
    const centre=s.target||[0,s.lines&&s.axis===2?0:key==='valves' ? .63 : key==='assembly' ? .48 : 0,0];
    const base=key==='assembly'?Math.min(w/mesh.size,h/2.05):Math.min(w,h)/mesh.size;
    const x=base*s.zoom/w,y=base*s.zoom/h;
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(u.camera,false,mat);gl.uniform3fv(u.centre,centre);
    gl.uniform3f(u.scale,x,y,s.gap);gl.uniform3fv(u.tint,s.tint);
    gl.uniform1f(u.selected,s.selected);gl.uniform1i(u.lines,s.lines?1:0);
    gl.drawArrays(gl.TRIANGLES,0,mesh.vertices.length/11);
    return mesh.pins.map(({point:anchor,delta,en,ar})=>{
      const point=add(anchor,delta,s.gap);
      const [i,j,k]=add(point,centre,-1);
      return {point,en,ar,x:50*(1+x*(c*i+v*k)),y:50*(1-y*(v*b*i+a*j-c*b*k))};
    });
  };
}
