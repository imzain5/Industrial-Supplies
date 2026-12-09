/* Home page: "By the numbers" fibre background and the trusted-by logo strip. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = s => (window.tr ? window.tr(s) : s);

  /* ---- Glowing fibre background (WebGL), drawn only while on screen ---- */
  const canvas = document.querySelector('.nums-bg');
  if (canvas) {
    const gl = canvas.getContext('webgl', {premultipliedAlpha: false, antialias: false});
    gl && gl.getExtension('OES_standard_derivatives');
    if (gl) {
      const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
      const fs = `#extension GL_OES_standard_derivatives : enable
        precision highp float;uniform vec2 r;uniform float t;
        vec2 rot(vec2 v,float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c)*v;}
        float field(vec2 uv,float t){vec2 acc=vec2(0.),res=vec2(0.);float sc=2.2;
          for(int j=0;j<6;j++){uv=rot(uv,1.);acc=rot(acc,1.);vec2 l=uv*sc+float(j)+acc-t;acc+=sin(l)*.6;res+=(.5+.5*cos(l))/sc;sc*=1.35;}
          return res.x+res.y;}
        float iso(float v,float k){float x=v*k,d=abs(fract(x-.5)-.5)/max(fwidth(x),1e-4);return 1.-min(d,1.);}
        void main(){vec2 uv=(gl_FragCoord.xy-.5*r)/min(r.x,r.y);
          float f=field(uv,t);
          float thin=iso(f,9.),major=iso(f,9./4.);
          vec3 navy=vec3(.106,.165,.29),gold=vec3(.72,.56,.3);
          float a=max(thin*.16,major*.55);vec3 c=mix(navy,gold,step(thin*.16,major*.55-.001));
          gl_FragColor=vec4(c,a);}`;
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog);
      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        const uR = gl.getUniformLocation(prog, 'r'), uT = gl.getUniformLocation(prog, 't');
        let on = false, raf = 0, t0 = performance.now();
        const size = () => {
          const s = Math.min(devicePixelRatio || 1, 2), b = canvas.getBoundingClientRect();
          canvas.width = Math.max(1, Math.round(b.width * s)); canvas.height = Math.max(1, Math.round(b.height * s));
          gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(uR, canvas.width, canvas.height);
        };
        const draw = now => { gl.uniform1f(uT, 7 + (now - t0) / 1000 * .16); gl.drawArrays(gl.TRIANGLES, 0, 3); };
        const loop = now => { draw(now); raf = on ? requestAnimationFrame(loop) : 0; };
        size(); draw(t0); canvas.classList.add('on');
        addEventListener('resize', () => { size(); if (!on) draw(performance.now()); });
        if (!reduced && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => {
          on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(loop);
        }).observe(canvas);
      }
    }
  }

  /* ---- Trusted-by strip: hexagon logos from the partner wall, two endless rows ---- */
  const strip = document.querySelector('.ts');
  const wall = document.querySelectorAll('#client-network .pt-cell');
  if (!strip || !wall.length) return;
  const rows = [['client', 30], ['contractor', -24]].map(([role, speed]) => {
    const row = document.createElement('div'); row.className = 'ts-row';
    const track = document.createElement('ul'); track.className = 'ts-track';
    const cells = [...wall].filter(c => c.dataset.role === role);
    for (let copy = 0; copy < 2; copy++) cells.forEach(cell => {
      const tile = cell.querySelector('.pt-tile'), name = tile.dataset.name, badge = tile.querySelector('.pt-badge');
      const n = badge && !badge.hidden ? +badge.textContent : 0;
      const li = document.createElement('li');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ts-hex';
      if (copy) { b.tabIndex = -1; li.setAttribute('aria-hidden', 'true'); }
      const img = document.createElement('img'); img.src = tile.querySelector('img').getAttribute('src'); img.alt = copy ? '' : name; img.loading = 'lazy'; img.decoding = 'async';
      const tip = document.createElement('span'); tip.className = 'ts-tip';
      tip.textContent = name + ' · ' + (n ? T(n + (n === 1 ? ' project' : ' projects')) : T(role === 'client' ? 'Client' : 'EPC contractor'));
      b.append(img, tip); b.setAttribute('aria-label', tip.textContent);
      b.addEventListener('click', () => tile.click());
      li.append(b); track.append(li);
    });
    row.append(track); strip.append(row);
    return {row, track, speed, x: 0, hold: 0, f: 1};
  });
  if (reduced) { strip.classList.add('ts-still'); return; }
  let boost = 0, lastY = scrollY, lastT = performance.now(), visible = false, raf = 0;
  addEventListener('scroll', () => {
    const now = performance.now(), v = Math.abs(scrollY - lastY) / Math.max(now - lastT, 1);
    boost = Math.min(Math.max(boost, v * 2.4), 5); lastY = scrollY; lastT = now;
  }, {passive: true});
  rows.forEach(o => {
    o.row.addEventListener('pointerenter', () => o.hold = 1); o.row.addEventListener('pointerleave', () => o.hold = 0);
    o.row.addEventListener('focusin', () => o.hold = 1); o.row.addEventListener('focusout', () => o.hold = 0);
  });
  let prev = performance.now();
  const step = now => {
    const dt = Math.min((now - prev) / 1000, .05); prev = now;
    boost *= Math.pow(.04, dt);
    rows.forEach(o => {
      o.f += ((o.hold ? 0 : 1) - o.f) * Math.min(dt * 6, 1);
      const half = o.track.scrollWidth / 2;
      o.x += o.speed * (1 + boost) * o.f * dt;
      if (half) { o.x = ((o.x % half) + half) % half; o.track.style.transform = `translate3d(${-o.x}px,0,0)`; }
    });
    raf = visible ? requestAnimationFrame(step) : 0;
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { prev = performance.now(); raf = requestAnimationFrame(step); } }).observe(strip);
})();
