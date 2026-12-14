/* Edge blur marquee. Vanilla port of the "Edge Blur Marquee Hero" component by Cycloto (21st.dev).
   Up to three endless rows of photos drift sideways, each its own way. The middle stays crisp; toward
   the sides the rows curve into a tunnel and melt: cards flare taller, smear outward, blur and split
   into colour streaks. Drawn with WebGL in one pass (one texture atlas holds every photo). Without
   WebGL, or if a photo host refuses cross-origin use, a flat CSS marquee is shown instead.
   Rows can be dragged or flicked; Left and Right arrows push them while the host has focus.
   Reduced motion: the rows hold still.
   Usage: EdgeMarquee(hostElement, {images:[{src, alt}], ...options}) — see DEFAULTS. */
(() => {
  const DEFAULTS = {
    rows: 3, directions: ['ltr', 'rtl', 'ltr'], speed: 36, draggable: true,
    cardWidth: 360, cardHeight: 270, phoneCardWidth: 170, phoneCardHeight: 130,
    cardGap: 28, rowGap: 28, radius: 22,
    sharp: 52, curve: 90, depth: 70, blur: 18, stretch: 140, smear: 55, rainbow: 75, wobble: 20,
    sideFade: 4, edgeFade: 6, dragIgnore: 'a,button,input,textarea,select'
  };
  const mod = (n, m) => ((n % m) + m) % m;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const rotate = (list, by) => list.length ? list.slice(mod(by, list.length)).concat(list.slice(0, mod(by, list.length))) : list;

  const VERT = 'attribute vec2 aPos; void main() { gl_Position = vec4(aPos, 0.0, 1.0); }';
  // For every pixel: undo the warp to find where it sits on flat rows, find that row and card,
  // and read the card from the atlas. Near the sides, 12 samples with a slightly different warp per
  // colour give the smear, blur and colour streaks.
  const FRAG = `
precision highp float;
uniform vec2 uRes; uniform vec2 uCard; uniform vec2 uGrid;
uniform vec4 uPos; uniform vec4 uCnt; uniform vec4 uOff;
uniform float uRows; uniform float uPitch; uniform float uStep; uniform float uRadius;
uniform float uBlur; uniform float uStretch; uniform float uSmear; uniform float uRainbow;
uniform float uFade; uniform float uFadeY; uniform float uTime; uniform float uWobble;
uniform float uEdge; uniform float uStart; uniform float uDepth; uniform float uCurve;
uniform sampler2D uTex;
float pick(vec4 v, float r) { return r < 0.5 ? v.x : (r < 1.5 ? v.y : (r < 2.5 ? v.z : v.w)); }
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
vec4 card(vec2 q) {
  vec2 c = uRes * 0.5;
  float dy = q.y - c.y;
  float rr = floor(dy / uPitch + uRows * 0.5);
  if (rr < 0.0 || rr > uRows - 1.0) return vec4(0.0);
  float rc = (rr - (uRows - 1.0) * 0.5) * uPitch;
  float r = rr;
  float f = (q.x - c.x) / uStep + pick(uPos, r);
  float s = floor(f + 0.5);
  vec2 l = vec2((f - s) * uStep, dy - rc);
  float a = clamp(0.5 - box(l, uCard * 0.5, uRadius), 0.0, 1.0);
  if (a <= 0.0) return vec4(0.0);
  float cnt = max(pick(uCnt, r), 1.0);
  float idx = floor(mod(s + 0.5, cnt)) + pick(uOff, r);
  float col = floor(mod(idx + 0.5, uGrid.x));
  float row = floor((idx + 0.5) / uGrid.x);
  vec2 uv = clamp(l / uCard + 0.5, 0.002, 0.998);
  vec3 rgb = texture2D(uTex, (vec2(col, row) + uv) / uGrid).rgb;
  return vec4(rgb * a, a);
}
vec2 warp(vec2 d, float k, float e) {
  float e2 = e * e;
  float ny = min(abs(d.y) / max(1.0, uRes.y * 0.5), 1.2);
  float z = 1.0 + uDepth * e2 * k;
  float sy = d.y / (z * (1.0 + uStretch * e2 * k * (0.55 + 0.45 * ny)));
  float sx = d.x * (1.0 - uSmear * e2 * k * 0.35) / z;
  sx += uWobble * e * uCard.x * 0.05 * sin(d.y * 6.0 / uCard.y + uTime * 1.3);
  sy += uWobble * e * uCard.y * 0.03 * sin(d.x * 4.0 / uCard.x - uTime * 1.1);
  return uRes * 0.5 + vec2(sx, sy);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 d0 = p - uRes * 0.5;
  float xn = d0.x / uEdge;
  vec2 d = vec2(d0.x, d0.y / (1.0 + uCurve * xn * xn));
  float e = smoothstep(uStart, 1.1, abs(d.x) / uEdge);
  vec4 col;
  if (e < 0.003) {
    col = card(uRes * 0.5 + d);
  } else {
    vec3 acc = vec3(0.0); vec3 ws = vec3(0.0); float aSum = 0.0;
    float dir = d.x < 0.0 ? -1.0 : 1.0;
    for (int i = 0; i < 12; i++) {
      float t = float(i) / 11.0;
      float k = 1.0 + (t - 0.5) * uRainbow * 0.9;
      vec2 j = vec2((t - 0.5) * uBlur * e * 2.0 * dir, (fract(t * 7.13) - 0.5) * uBlur * e * 0.7);
      vec4 sm = card(warp(d + j, k, e));
      vec3 w = vec3(1.0 - smoothstep(0.0, 0.55, t), 1.0 - abs(t - 0.5) * 1.8, smoothstep(0.45, 1.0, t));
      w = mix(vec3(1.0), max(w, 0.0), clamp(uRainbow, 0.0, 1.0));
      acc += sm.rgb * w; ws += w; aSum += sm.a;
    }
    col = vec4(acc / max(ws, vec3(0.0001)), aSum / 12.0);
  }
  float fx = p.x / uRes.x, fy = p.y / uRes.y;
  float fd = max(uFade, 0.0001), fe = max(uFadeY, 0.0001);
  col *= smoothstep(0.0, fd, fx) * smoothstep(0.0, fd, 1.0 - fx);
  col *= smoothstep(0.0, fe, fy) * smoothstep(0.0, fe, 1.0 - fy);
  gl_FragColor = col;
}`;
  const UNIFORMS = ['uRes', 'uCard', 'uGrid', 'uPos', 'uCnt', 'uOff', 'uRows', 'uPitch', 'uStep', 'uRadius', 'uBlur', 'uStretch',
    'uSmear', 'uRainbow', 'uFade', 'uFadeY', 'uTime', 'uWobble', 'uEdge', 'uStart', 'uDepth', 'uCurve', 'uTex'];

  function initGL(canvas) {
    let gl;
    try { gl = canvas.getContext('webgl', {premultipliedAlpha: true, antialias: false, alpha: true}); } catch { gl = null; }
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    const buf = gl.createBuffer(), tex = gl.createTexture();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
      .forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    const u = {};
    UNIFORMS.forEach(n => (u[n] = gl.getUniformLocation(prog, n)));
    return {gl, tex, u, maxTex: Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048)};
  }

  const loadImage = src => new Promise(res => {
    const img = new Image();
    if (/^https?:/.test(src) && !src.startsWith(location.origin)) img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => res(img); img.onerror = () => res(null);
    img.src = src;
  });

  // Every photo, cropped like object-fit: cover to the card shape, packed into one canvas.
  async function buildAtlas(srcs, ratio, maxTex, fallbacks) {
    const n = Math.max(1, srcs.length), cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols);
    let cw = Math.min(720, Math.floor(maxTex / cols)), ch = Math.round(cw / ratio);
    if (ch * rows > maxTex) { ch = Math.floor(maxTex / rows); cw = Math.round(ch * ratio); }
    const canvas = document.createElement('canvas');
    canvas.width = cols * cw; canvas.height = rows * ch;
    const ctx = canvas.getContext('2d');
    const imgs = await Promise.all(srcs.map(async (s, i) => (await loadImage(s)) || (fallbacks.length ? loadImage(fallbacks[i % fallbacks.length]) : null)));
    imgs.forEach((img, i) => {
      const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
      if (!img || !img.naturalWidth) { ctx.fillStyle = '#13203d'; ctx.fillRect(x, y, cw, ch); return; }
      const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, ch); ctx.clip();
      ctx.drawImage(img, x + (cw - w) / 2, y + (ch - h) / 2, w, h);
      ctx.restore();
    });
    return {canvas, cols, rows};
  }

  window.EdgeMarquee = function (host, options) {
    const o = Object.assign({}, DEFAULTS, options);
    const rowCount = clamp(Math.round(o.rows), 1, 3);
    const list = (o.images || []).filter(p => p && p.src);
    if (!list.length) return;
    const rowLists = Array.from({length: rowCount}, (_, r) => rotate(list, Math.ceil(list.length * r / rowCount)));
    const counts = rowLists.map(l => l.length), offsets = [];
    let total = 0; rowLists.forEach(l => { offsets.push(total); total += l.length; });
    const allSrcs = rowLists.flatMap(l => l.map(p => p.src));
    const fallbacks = o.fallbacks || [];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');

    const canvas = document.createElement('canvas');
    canvas.className = 'em-canvas'; canvas.setAttribute('aria-hidden', 'true');
    host.append(canvas);
    const dragHost = o.dragHost || host;

    let size = {w: 1, h: 1}, geo = {};
    const measure = () => {
      const r = host.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) size = {w: r.width, h: r.height};
      const small = size.w < 810;
      const cardW = Math.max(24, small ? o.phoneCardWidth : o.cardWidth), cardH = Math.max(24, small ? o.phoneCardHeight : o.cardHeight);
      const gapX = small ? Math.round(o.cardGap * .6) : o.cardGap, gapY = small ? Math.round(o.rowGap * .6) : o.rowGap;
      geo = {cardW, cardH, step: cardW + gapX, pitch: cardH + gapY, edge: Math.max(size.w / 2, 300), ratio: Math.round(clamp(cardW / cardH, .2, 5) * 50) / 50};
    };
    measure();

    const pos = [0.15, 0.55, 0.35, 0], vel = [0, 0, 0, 0];
    const drag = {active: false, rows: [], x: 0, starts: [], lastX: 0, lastT: 0, v: 0};
    let gl = initGL(canvas), atlas = null, flat = null, dirty = true, inView = true, raf = 0, last = 0, ratioBuilt = 0;

    // Flat fallback: plain rows of <img> slid with transforms.
    function goFlat() {
      gl = null; canvas.remove();
      if (flat) return;
      flat = document.createElement('div');
      flat.className = 'em-flat'; flat.setAttribute('aria-hidden', 'true');
      host.append(flat);
      layoutFlat();
    }
    function layoutFlat() {
      if (!flat) return;
      flat.textContent = '';
      flat.rows = rowLists.map((l, r) => {
        const n = l.length, c0 = Math.ceil(size.w / (2 * n * geo.step)) + 1, row = document.createElement('div');
        row.className = 'em-row';
        row.style.cssText = `top:${size.h / 2 + (r - (rowCount - 1) / 2) * geo.pitch - geo.cardH / 2}px;height:${geo.cardH}px`;
        for (let c = 0; c < c0 * 2 + 1; c++) l.forEach((p, i) => {
          const img = document.createElement('img');
          img.src = p.src; img.alt = ''; img.draggable = false; img.decoding = 'async';
          img.style.cssText = `left:${(c * n + i) * geo.step}px;width:${geo.cardW}px;height:${geo.cardH}px;border-radius:${o.radius}px`;
          if (fallbacks.length) img.onerror = () => { img.onerror = null; img.src = fallbacks[i % fallbacks.length]; };
          row.append(img);
        });
        flat.append(row);
        return {row, n, c0};
      });
      dirty = true;
    }

    function upload() {
      if (!gl) return;
      ratioBuilt = geo.ratio;
      buildAtlas(allSrcs, geo.ratio, gl.maxTex, fallbacks).then(a => {
        if (!gl) return;
        const g = gl.gl;
        g.bindTexture(g.TEXTURE_2D, gl.tex);
        g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        try { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, a.canvas); }
        catch { goFlat(); return; } // a photo host without CORS taints the canvas
        atlas = a; dirty = true; host.classList.add('em-ready');
      });
    }
    if (gl) {
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); goFlat(); });
      upload();
    } else goFlat();
    if (flat) host.classList.add('em-ready');

    const dpr = () => Math.min(devicePixelRatio || 1, 1.5);
    function draw(time) {
      if (flat) {
        flat.rows.forEach(({row, n, c0}, r) => {
          const t = size.w / 2 - geo.cardW / 2 - (mod(pos[r], n) + c0 * n) * geo.step;
          row.style.transform = `translateX(${t.toFixed(2)}px)`;
        });
        return true;
      }
      if (!gl || !atlas) return false;
      const k = dpr(), W = Math.max(1, Math.round(size.w * k)), H = Math.max(1, Math.round(size.h * k));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      const {gl: g, u} = gl;
      g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
      g.uniform2f(u.uRes, W, H);
      g.uniform2f(u.uCard, geo.cardW * k, geo.cardH * k);
      g.uniform2f(u.uGrid, atlas.cols, atlas.rows);
      g.uniform4f(u.uPos, pos[0], pos[1], pos[2], pos[3]);
      g.uniform4f(u.uCnt, counts[0] || 1, counts[1] || 1, counts[2] || 1, 1);
      g.uniform4f(u.uOff, offsets[0] || 0, offsets[1] || 0, offsets[2] || 0, 0);
      g.uniform1f(u.uRows, rowCount);
      g.uniform1f(u.uPitch, geo.pitch * k);
      g.uniform1f(u.uStep, geo.step * k);
      g.uniform1f(u.uRadius, Math.min(o.radius, geo.cardW / 2, geo.cardH / 2) * k);
      g.uniform1f(u.uBlur, o.blur * k);
      g.uniform1f(u.uStretch, o.stretch / 100);
      g.uniform1f(u.uDepth, o.depth / 100);
      g.uniform1f(u.uCurve, o.curve / 100);
      g.uniform1f(u.uSmear, o.smear / 100);
      g.uniform1f(u.uRainbow, o.rainbow / 100);
      g.uniform1f(u.uFade, o.sideFade / 100);
      g.uniform1f(u.uFadeY, o.edgeFade / 100);
      g.uniform1f(u.uTime, time / 1000);
      g.uniform1f(u.uWobble, reduce.matches ? 0 : o.wobble / 100);
      g.uniform1f(u.uEdge, geo.edge * k);
      g.uniform1f(u.uStart, clamp(o.sharp / 100, 0, .95));
      g.uniform1i(u.uTex, 0);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      return true;
    }
    function advance(time) {
      const dt = last ? Math.min(.05, (time - last) / 1000) : 0;
      last = time;
      const ease = 1 - Math.exp(-dt * 2.5), speed = reduce.matches ? 0 : o.speed;
      let moved = false;
      for (let r = 0; r < rowCount; r++) {
        if (drag.active && drag.rows.includes(r)) continue;
        const target = (o.directions[r] === 'rtl' ? 1 : -1) * speed / Math.max(1, geo.step);
        vel[r] += (target - vel[r]) * ease;
        if (Math.abs(vel[r]) > 1e-5) { pos[r] += vel[r] * dt; moved = true; }
      }
      return moved || drag.active;
    }
    function loop(time) {
      raf = 0;
      if (!inView) { last = 0; return; }
      const moved = advance(time);
      if ((moved || dirty || (!flat && !reduce.matches && o.wobble > 0)) && draw(time)) dirty = false;
      raf = requestAnimationFrame(loop);
    }
    const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
    start();
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) start(); }, {threshold: 0}).observe(host);
    if ('ResizeObserver' in window) new ResizeObserver(() => {
      const w = size.w, h = size.h;
      measure();
      if (gl && geo.ratio !== ratioBuilt) upload();
      if (flat && (w !== size.w || h !== size.h)) layoutFlat();
      dirty = true; start();
    }).observe(host);

    // Drag / flick a row (vertical scrolling on phones still works: touch-action pan-y).
    if (o.draggable) {
      dragHost.style.touchAction = 'pan-y';
      dragHost.classList.add('em-drag');
      const rowAt = y => { const r = host.getBoundingClientRect(); return clamp(Math.floor((y - r.top - r.height / 2) / geo.pitch + rowCount / 2), 0, rowCount - 1); };
      dragHost.addEventListener('pointerdown', e => {
        if (e.button !== 0 || e.target.closest(o.dragIgnore)) return;
        Object.assign(drag, {active: true, rows: [rowAt(e.clientY)], x: e.clientX, starts: pos.slice(), lastX: e.clientX, lastT: performance.now(), v: 0});
        dragHost.classList.add('em-grabbing');
        dragHost.setPointerCapture(e.pointerId);
        start();
      });
      dragHost.addEventListener('pointermove', e => {
        if (!drag.active) return;
        const now = performance.now();
        drag.v = drag.v * .4 + (e.clientX - drag.lastX) / Math.max(1, now - drag.lastT) * .6;
        drag.lastX = e.clientX; drag.lastT = now;
        drag.rows.forEach(r => (pos[r] = drag.starts[r] - (e.clientX - drag.x) / geo.step));
        dirty = true;
      });
      const up = () => {
        if (!drag.active) return;
        const fling = clamp(-drag.v * 1000 / geo.step, -25, 25), stale = performance.now() - drag.lastT > 80;
        drag.rows.forEach(r => (vel[r] = stale ? 0 : fling));
        drag.active = false;
        dragHost.classList.remove('em-grabbing');
      };
      dragHost.addEventListener('pointerup', up);
      dragHost.addEventListener('pointercancel', up);
    }
    // Arrow keys push the rows while the host (or something in it) has focus.
    dragHost.addEventListener('keydown', e => {
      if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.target.closest('input,textarea,select')) return;
      if (e.target !== dragHost) return;
      e.preventDefault();
      for (let r = 0; r < rowCount; r++) vel[r] += e.key === 'ArrowRight' ? 4 : -4;
      start();
    });
  };
})();
