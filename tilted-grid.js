/* Curved tilted grid. Vanilla port of the "Tilted Grid Hero" component (21st.dev).
   One row of images streams right to left round the inside of a cylinder: the centre faces you
   flat, the ends bend toward you and fade into the page. A CSS box can't bend, so each tile is cut
   into SLICES vertical strips, each a flat facet turned a few degrees round the cylinder's axis;
   the tile (preserve-3d) is what moves, one rotateY carrying it along the arc. Only a tile's delay
   differs. Transform-only, on the compositor. JS sizes the loop and hands a tile its next image
   each time it wraps, out of sight.
   Usage: TiltedGrid(hostElement, {images:[{src, alt}], speed, tileHeight, aspectRatio, gap, axis, curve, fade}) */
(() => {
  const SLICES = 16, CAMERA = 1.6, MAX_WIDTH = 55;
  const arc = bend => (CAMERA - 1 + Math.cos(bend)) / (2 * CAMERA * Math.sin(bend));
  function measure(width, height, tile, aspect, gap, bend) {
    const h = Math.min(tile / 100 * height, MAX_WIDTH / 100 * width / aspect);
    const radius = width * arc(bend);
    if (!(h > 0) || !(radius > 0)) return {columns: 2, sweep: 0, unit: 0, limit: 0};
    const deg = r => r * 180 / Math.PI, round = n => +n.toFixed(4);
    const unit = deg(h / radius), pitch = (aspect + gap / 100) * unit, limit = deg(bend) + aspect * unit / 2;
    const columns = Math.min(60, Math.max(2, Math.ceil(2 * limit / pitch)));
    const sweep = round(columns * pitch / 2);
    return {columns, sweep, unit: round(unit), limit: round(Math.min(sweep, limit))};
  }
  let uid = 0;

  window.TiltedGrid = function (host, o = {}) {
    const images = o.images || [], speed = o.speed ?? 4, tileHeight = o.tileHeight ?? 26, aspect = o.aspectRatio ?? 16 / 9;
    const gap = o.gap ?? 6, axis = o.axis ?? 56, fade = o.fade ?? 12;
    const bend = Math.min(85, Math.max(5, o.curve ?? 80)) * Math.PI / 180;
    const id = 'tg' + (++uid), orbit = id + '-o', tileCls = id + '-t';
    host.classList.add('tg-host');
    host.style.containerType = 'size';

    const style = document.createElement('style');
    const band = document.createElement('div');
    band.className = 'tg-band'; band.setAttribute('aria-hidden', 'true');
    const r = 100 * arc(bend), radius = +r.toFixed(3) + 'cqw';
    const mask = `linear-gradient(90deg,transparent,#000 ${fade}%,#000 ${100 - fade}%,transparent)`;
    Object.assign(band.style, {position: 'absolute', inset: '0', pointerEvents: 'none', opacity: '0', transition: 'opacity .6s',
      perspective: +(r * CAMERA).toFixed(3) + 'cqw', perspectiveOrigin: `50% ${axis}%`, maskImage: mask, webkitMaskImage: mask});
    host.prepend(style, band);
    images.forEach(i => { new Image().src = i.src; });

    const u = n => `calc(${+n.toFixed(4)} * min(${tileHeight}cqh, ${+(MAX_WIDTH / aspect).toFixed(4)}cqw))`;
    const turn = d => `translateZ(${radius}) rotateY(${+d.toFixed(4)}deg) translateZ(-${radius})`;
    const share = aspect / SLICES;
    let layout = null;

    function build(L) {
      const {columns, sweep, unit, limit} = L;
      const hide = +((sweep - limit) / (2 * sweep || 1) * 100).toFixed(4);
      style.textContent = `@keyframes ${orbit}{from{transform:${turn(-sweep)}}to{transform:${turn(sweep)}}` +
        `0%,${hide}%,${100 - hide}%,100%{visibility:hidden}${hide + .001}%,${100 - hide - .001}%{visibility:visible}}` +
        `@media(prefers-reduced-motion:reduce){.${tileCls}{animation-play-state:paused}}`;
      const duration = columns * speed, tiles = [];
      for (let t = 0; t < columns; t++) {
        const first = columns - 1 - t;
        const tile = document.createElement('div');
        tile.className = tileCls + ' tg-tile';
        Object.assign(tile.style, {position: 'absolute', left: `calc(50% - ${u(aspect / 2)})`, top: `calc(${axis}% - ${u(.5)})`,
          width: u(aspect), height: u(1), transformStyle: 'preserve-3d', animation: `${orbit} ${duration}s linear ${-t * speed}s infinite`});
        const imgs = [];
        for (let k = 0; k < SLICES; k++) {
          const s = document.createElement('div');
          s.className = 'tg-slice' + (k === 0 ? ' tg-l' : '') + (k === SLICES - 1 ? ' tg-r' : '');
          Object.assign(s.style, {position: 'absolute', top: '0', overflow: 'hidden', left: u((aspect - share) / 2),
            width: k === SLICES - 1 ? u(share) : `calc(${u(share)} + 1px)`, height: u(1), transform: turn((aspect / 2 - (k + .5) * share) * unit)});
          const img = document.createElement('img');
          img.alt = ''; img.draggable = false; img.decoding = 'async';
          Object.assign(img.style, {position: 'absolute', top: '0', maxWidth: 'none', objectFit: 'cover', left: u(-k * share), width: u(aspect), height: u(1)});
          s.append(img); tile.append(s); imgs.push(img);
        }
        const show = n => { const im = images[n % Math.max(images.length, 1)]; if (im) imgs.forEach(i => { if (i.getAttribute('src') !== im.src) i.src = im.src; }); };
        show(first);
        tile.addEventListener('animationiteration', e => { show(Math.round(e.elapsedTime / duration) * columns + first); });
        tiles.push(tile);
      }
      band.replaceChildren(...tiles);
      band.style.opacity = '1';
    }
    const ro = new ResizeObserver(([e]) => {
      const {width, height} = e.contentRect;
      const next = measure(width, height, tileHeight, aspect, gap, bend);
      if (layout && layout.columns === next.columns && layout.sweep === next.sweep && layout.unit === next.unit) return;
      layout = next; build(next);
    });
    ro.observe(host);
    return {destroy() { ro.disconnect(); style.remove(); band.remove(); }};
  };
})();
