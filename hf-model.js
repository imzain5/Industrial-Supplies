// Local WebGL mesh renderer for the two illustrative exhibits. Units are arbitrary.
// The rings and vessels are turned profiles. The same camera projects the tour markers.
window.hfModel = (canvas, plant) => {
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
  if (!gl) return null;
  const program = gl.createProgram();
  const shader = (type,code) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+code);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program,sh);
  };
  shader(gl.VERTEX_SHADER,`
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 meta;
    uniform mat3 rotation;
    uniform vec4 lens;
    uniform float spread,shadow;
    out vec3 n, local;
    flat out float surface, zone;
    void main(){
      local=pos; surface=meta.x; zone=meta.z;
      vec3 world=rotation*(pos+vec3(0.,0.,meta.y*spread));
      if(shadow>.5){
        vec3 floorPos=vec3(pos.x+max(0.,pos.y)*.32,-.145,pos.z-max(0.,pos.y)*.18);
        world=rotation*floorPos;
      }
      n=rotation*normal;
      gl_Position=vec4((world.xy-lens.xy)*lens.zw,-world.z*.055,1.);
    }`);
  shader(gl.FRAGMENT_SHADER,`
    in vec3 n, local;
    flat in float surface, zone;
    uniform float shadow,dye, focus, tone, blueprint, hover, warmth,night,studio,xray;
    out vec4 color;
    void main(){
      if(shadow>.5){color=vec4(.02,.035,.06,.32);return;}
      float radius=length(local.xy);
      if(surface==1.){
        float a=mod(atan(local.y,local.x),.78539816)-.39269908;
        if(length(radius*vec2(cos(a),sin(a))-vec2(.795,0.))<.097)discard;
      }
      vec3 N=normalize(n);
      vec3 R=reflect(vec3(0,0,-1),N);
      float key=dot(N,normalize(vec3(-.4,.85,.55)));
      float strip=pow(max(0.,1.-abs(R.x+.38)),12.)+.75*pow(max(0.,1.-abs(R.y-.61)),10.);
      float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(7.23,43.76)))*4321.);
      float radial=sin(6.*atan(local.y,local.x)+.8);
      float shine=.42+.26*key+.14*R.y+.6*strip+.045*grain;
      if(surface==1.||surface==2.)shine+=.12*radial+.027*sin(radius*550.);
      if(surface==3.)shine*=.36+.18*key;
      if(surface==4.)shine*=.32;
      vec3 steel=mix(vec3(.92,.966,1.),vec3(.37,.445,.55),tone);
      vec3 rgb=steel*shine;
      if(surface==5.)rgb=mix(vec3(1.,.7,.15),vec3(.95,.18,.065),dye)*(.8+.25*key);
      if(zone>0.){
        float edge=1.-smoothstep(.04,.50,abs(N.z));
        float ambient=smoothstep(-.18,.82,local.y);
        float fillet=pow(max(0.,dot(N,normalize(vec3(-.7,.32,.63)))),8.);
        rgb*=mix(.58,1.,ambient);
        rgb+=vec3(.25,.28,.32)*fillet;
        rgb=mix(rgb,rgb*vec3(1.25,.89,.62)+vec3(.27,.12,.03)*fillet,warmth);
        rgb=mix(rgb,rgb*vec3(.28,.44,.64)+vec3(.05,.14,.26)*edge,night);
        rgb=mix(rgb,vec3(.72,.765,.82)*(.65+.44*key+.36*strip),studio);
        if(surface==7.)rgb=vec3(1.,.8,.42)*(.6+night*.9);
        rgb*=zone==focus?1.22:.93;
        rgb+=vec3(.18,.27,.4)*edge;
        if(blueprint>.5){
          float contour=smoothstep(.09,.45,length(fwidth(N)));
          rgb=mix(vec3(.047,.16,.285)+.09*key,vec3(.62,.89,1.),max(edge,contour));
        }
        if(zone==hover)rgb+=vec3(.45,.32,.14);
        if(zone==focus)rgb+=vec3(.32,.155,.03);
        if(surface==6.)rgb=vec3(.95,.62,.21)*(.9+key*.2);
      }
      if(xray>.5&&zone!=focus&&zone>0.){
        float rim=pow(1.-abs(N.z),3.);
        if(rim<.1&&length(fwidth(N))<.18)discard;
        rgb=mix(vec3(.06,.18,.29),vec3(.58,.85,1.),rim);
      }
      color=vec4(rgb,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const locations = new Map();
  function u(k){
    if(!locations.has(k))locations.set(k,gl.getUniformLocation(program,k));
    return locations.get(k);
  }
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12);
  }
  gl.enable(gl.DEPTH_TEST);
  const tau=Math.PI*2, cos=Math.cos,sin=Math.sin;
  const points=[];
  let zone=0;
  function build(cut){
    const data=[];
    // A segment of a surface of revolution around the chosen axis.
    function band(center,axis,r1,h1,r2,h2,kind=0,shift=0,half=false,count=plant?(Math.max(r1,r2)<.06?6:Math.max(r1,r2)<.2?12:28):144){
      const dy=h2-h1,dr=r1-r2,d=Math.hypot(dy,dr);
      const orient=(x,y,z)=>axis===1?[x,z,y]:axis===0?[z,x,y]:[x,y,z];
      function point(a,r,h){
        const p=orient(cos(a)*r,sin(a)*r,h);
        return [p[0]+center[0],p[1]+center[1],p[2]+center[2],
          ...orient(cos(a)*dy/d,sin(a)*dy/d,dr/d),kind,shift,zone];
      }
      const quad=(a,b,c,d)=>data.push(...a,...b,...c,...a,...c,...d);
      for(let j=half?count/2:0;j<count;j++){
        const a=tau*j/count,b=tau*(j+1)/count;
        quad(point(a,r1,h1),point(b,r1,h1),point(b,r2,h2),point(a,r2,h2));
      }
    }
    function flange(side){
      const z=side*.205, shift=side, half=cut;
      const face=(a,b,h,k)=>band([0,0,0],2,a,h,b,h,k,shift,half);
      face(.985,.428,z+.13,1);
      face(.428,.985,z-.13,1);
      const turn=(r,a,s,b,k)=>band([0,0,0],2,r,z+a,s,z+b,k,shift,half);
      turn(.985,-.13,1,-.115,0);turn(1,-.115,1,.115,0);turn(1,.115,.985,.13,0);
      turn(1.001,-.03,1.001,.03,5);
      turn(.428,-.13,.428,.13,3);
      for(let j=half?4:0;j<8;j++){
        const angle=(j+.5)*tau/8;
        band([.795*cos(angle),.795*sin(angle),z],2,.097,.13,.097,-.13,3,shift,false,48);
      }
      turn(.58,side*.13,.565,side*.16,0);
      turn(.565,side*.16,.475,side*.44,0);
      turn(.475,side*.44,.475,side*.56,0);
      turn(.475,side*.56,.461,side*.575,0);
      face(.461,.428,z+side*.575,2);
      turn(.428,side*.13,.428,side*.575,3);
      turn(.63,-side*.13,.63,-side*.055,0);
      face(.63,.428,z-side*.055,2);
      turn(.428,-side*.13,.428,-side*.055,3);
    }
    if(!plant){
      flange(1);flange(-1);
      for(const r of [.43,.635]) band([0,0,0],2,r,-.02,r,.02,4,0,cut);
      for(const z of [-.02,.02])band([0,0,0],2,.635,z,.43,z,4,0,cut);
      if(cut){
        // Close the two exposed radial faces.
        for(const sign of [-1,1])for(const side of [-1,1]){
          const point=(r,z,k)=>[sign*r,0,side*z,0,1,0,k,side,0];
          for(const [a,b,c,d] of [[.075,1,.335,1],[.335,.58,.365,.565],[.365,.565,.645,.475],[.645,.475,.78,.475],[.02,.63,.075,.63]]){
            for(const [r,z] of [[.428,a],[b,a],[d,c],[.428,a],[d,c],[.428,c]])data.push(...point(r,z,2));
          }
        }
      }
    }else{
      const rod=(p,axis,r,len,k=0)=>{
        band(p,axis,r,0,r,len,k);
        band(p,axis,r,len,0,len,k);
        band(p,axis,0,0,r,0,k);
      };
      // Pipe racks and maintenance galleries give a sense of scale.
      const rack=(x,z,len)=>{
        for(let i=0;i<=len;i+=.75){
          for(const dz of [0,.5])rod([x+i,0,z+dz],1,.025,.72,4);
          rod([x+i,.68,z],2,.03,.5);
        }
        for(let i=0;i<4;i++)rod([x,.76,z+i*.14],0,.044,len,i===1?4:0);
      };
      const tower=(x,z,h,r)=>{
        const p=[x,0,z];
        rod(p,1,r,h);
        for(let i=0;i<6;i++){
          const a=i*tau/24,b=(i+1)*tau/24;
          band(p,1,r*cos(a),h+r*sin(a),r*cos(b),h+r*sin(b));
        }
        for(let y=.22;y<h;y+=.38)rod([x,y,z],1,r+.038,.045,4);
        for(let y=h-.32;y>.5;y-=1.04){
          rod([x,y,z],1,r+.12,.055);
          rod([x,y+.15,z],1,r+.12,.018,6);
          for(let i=0;i<4;i++){
            const lamp=[x+(r+.1)*cos(i*tau/4),y+.16,z+(r+.1)*sin(i*tau/4)];
            rod(lamp,1,.032,.046,7);
          }
          for(let i=0;i<8;i++)rod([x+(r+.1)*cos(i*tau/8),y,z+(r+.1)*sin(i*tau/8)],1,.011,.15);
        }
        rod([x+r+.085,0,z],1,.035,h+.12);
        rod([x,h+.12,z],0,.035,r+.12);
        rod([x,0,z],1,r+.075,.12,4);
        for(const dx of [-.055,.055])rod([x+dx,0,z+r+.075],1,.013,h+.05);
        for(let k=.12;k<h;k+=.11)rod([x-.055,k,z+r+.075],0,.013,.11);
        for(let k=.55;k<h;k+=.85){
          rod([x,k,z],0,.047,r+.17);
          rod([x+r+.13,k,z],0,.084,.04);
          rod([x+r+.17,.2,z],1,.041,k-.2);
        }
      };
      const sites=[[-3.7,1.25,1.22],[-2,-.55,2.55],[-.35,1.45,.85],[.48,-1.44,3.55],[1.4,1.2,2.1],[2.85,-1.08,3.12],[3.85,1.32,1.35]];
      sites.forEach(([x,z,h],i)=>{
        zone=i+1;
        points.push([x,h+.65,z]);
        if(i===2){
          for(const y of [.35,.94]){
            rod([x-.8,y,z],0,.26,1.6);
            for(const t of [-.72,-.42,.42,.72])rod([x+t,y,z],0,.29,.06,4);
          }
        }else{
          tower(x,z,h,i===1?.51:.31);
          if([0,1,5,6].includes(i))tower(x-.62,z+.48,h*.69,.21);
        }
        for(let j=0;j<3;j++)rod([x-.12+j*.12,.21+j*.07,0],2,.042,z,j===0&&[1,2,4].includes(i)?6:0);
      });
      zone=8;
      rack(-3.65,-2.1,6.75);
      rack(-3.15,2.05,6);
      for(const x of [-2.6,-1.5,1.75,3]){
        rod([x,0,-2.3],1,.05,1.35);
        rod([x,1.35,-2.3],2,.05,2.6);
        rod([x,.25,.3],1,.05,1.1);
      }
      for(let i=0;i<5;i++)rod([-4,.21+i*.07,i*.09],0,.045,8);
      for(let i=0;i<12;i++)rod([-4+i*.72,0,.17],1,.06,.48,4);
      for(let i=-5;i<=5;i++)rod([i,-.06,-2.6],2,.009,5.2,4);
      for(let i=-3;i<=3;i++)rod([-5,-.06,i],0,.009,10,4);
      rod([-2,.21,0],0,.05,3.4,6);
      for(const z of [-3,3]){
        rod([-5,-.12,z],0,.075,10,4);
        rod([-5,-.08,z],0,.018,10,6);
        for(let i=-4;i<5;i++)rod([i,-.06,z],1,.025,.04,7);
      }
      for(const x of [-5,5])rod([x,-.12,-3],2,.075,6,4);
    }
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    return data.length/9;
  }
  let cut=false,count=build(false);
  const draw=state=>{
    if (!!state.cut!==cut){cut=!!state.cut;count=build(cut);}
    const {yaw,pitch,scale}=state;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return [];
    const ratio=Math.min(2,devicePixelRatio,1350/w);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    const c=cos(yaw),s=sin(yaw),a=cos(pitch),b=sin(pitch);
    const m=[c,s*b,-s*a,0,a,b,s,-c*b,c*a];
    const project=([x,y,z])=>[c*x+s*z,s*b*x+a*y-c*b*z];
    const [cx,cy]=project(state.center||[0,0,0]);
    const fit=plant?Math.min(scale,0.203*w/h)*(state.zoom||1):scale;
    const sx=fit*Math.min(1,h/w),sy=fit*Math.min(1,w/h);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(u('rotation'),false,m);
    gl.uniform4f(u('lens'),cx,cy,sx,sy);
    for(const k of ['spread','tone','dye','focus','blueprint','hover','warmth','night','studio','xray'])gl.uniform1f(u(k),state[k]||0);
    if(plant&&!state.blueprint&&!state.xray){
      gl.uniform1f(u('shadow'),1);
      gl.drawArrays(gl.TRIANGLES,0,count);
      gl.uniform1f(u('shadow'),0);
    }
    gl.drawArrays(gl.TRIANGLES,0,count);
    return points.map(p=>{const [x,y]=project(p);return [(1+(x-cx)*sx)*50,(1-(y-cy)*sy)*50]});
  };
  draw.sites=points.map(([x,y,z])=>[x,(y-.65)*.55,z]);
  return draw;
};
