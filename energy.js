/* Energy desk. Live prices (/api/markets) and headlines (/api/news), drawn as charts, a range gauge,
   sparklines and a news wire; a weekly report calendar in Dubai time; barrel converters; source folders.
   Reuses the site's motion: the edge blur marquee hero (edge-marquee.js), the scroll word reveal
   (words.js), the magnifying dock and critically damped springs from the enquiry desk, and the glass
   folders (admin-folder.js). Everything degrades to plain text when a feed is down. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const svgEl = (tag, attrs = {}) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AED = 3.6725, LITRES = 158.987;
  let Q = {}, NEWS = [];
  // Arabic page: fixed labels go through the site dictionary (translations.js); sentences built
  // here pick their Arabic form directly, and headlines come from Arabic-language newsrooms.
  const isAr = document.documentElement.lang === 'ar', T = (en, ar) => isAr ? ar : en;
  const LOC = isAr ? 'ar-AE-u-nu-latn' : 'en-GB';

  /* ── springs (same as the enquiry desk) ─────────────────── */
  function spring(apply, {omega = 7, from = 0} = {}) {
    let x = from, v = 0, to = from, raf = 0, last = 0;
    const step = now => {
      const dt = Math.min(.04, (now - (last || now)) / 1000) || .016; last = now;
      const d = x - to, e = Math.exp(-omega * dt);
      const nx = to + (d + (v + omega * d) * dt) * e;
      v = (v - omega * (v + omega * d) * dt) * e; x = nx;
      if (Math.abs(x - to) < .0005 && Math.abs(v) < .0005) { x = to; v = 0; apply(x); raf = 0; last = 0; return; }
      apply(x); raf = requestAnimationFrame(step);
    };
    return (target, jump) => { to = target; if (jump || reduced()) { x = to; v = 0; cancelAnimationFrame(raf); raf = 0; apply(x); return; } if (!raf) raf = requestAnimationFrame(step); };
  }
  const onSee = (node, fn) => { if (!('IntersectionObserver' in window)) return fn(); const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, {threshold: .25}); io.observe(node); };

  /* ── formatting ─────────────────────────────────────────── */
  const dp = q => q.price < 10 ? 3 : 2;
  const num = (n, d = 2) => n.toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d});
  const sign = (n, d = 2) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n), d);
  const pctTxt = p => sign(p) + '%';
  const tone = n => n > 0 ? 'up' : n < 0 ? 'down' : 'flat';
  const ago = t => { const m = Math.round((Date.now() - t) / 6e4); if (m < 1) return T('just now', 'الآن'); if (m < 60) return T(m + ' min ago', 'قبل ' + m + ' دقيقة'); const h = Math.round(m / 60); if (h < 24) return T(h + ' h ago', 'قبل ' + h + ' ساعة'); const d = Math.round(h / 24); return d === 1 ? T('yesterday', 'أمس') : T(d + ' days ago', 'قبل ' + d + ' أيام'); };
  const dubai = (t, o) => new Date(t).toLocaleString(LOC, Object.assign({timeZone: 'Asia/Dubai'}, o));

  /* ── hero: clock + curved band ──────────────────────────── */
  const clock = () => { const c = $('.en-clock'); if (c) c.textContent = dubai(Date.now(), {weekday: 'short', hour: '2-digit', minute: '2-digit'}) + T(' Dubai', ' بتوقيت دبي'); };
  clock(); setInterval(clock, 20000);
  const band = $('.en-band');
  if (band && window.EdgeMarquee) {
    // Three rows of Unsplash photographs mixed with the site's own project photos, melting at the
    // sides (edge-marquee.js). A photo that fails to load is swapped for one of ours.
    const U = id => `https://images.unsplash.com/photo-${id}?w=900&q=70&auto=format&fit=crop`;
    const pics = [U('1516937941344-00b4e0337589'), 'media/project-raslaffan.jpg', U('1512453979798-5ea266f8880c'), 'media/roots/tanker.webp',
      U('1513828583688-c52646db42da'), 'media/project-habshan.jpg', U('1611273426858-450d8e3c9fce'), 'media/about-refinery.webp',
      U('1612892483236-52d32a0e0ac1'), 'media/project-shaybah.jpg', U('1605745341112-85968b19335b'), 'media/sector-oil-gas.jpg',
      U('1473341304170-971dccb5ac1e'), 'media/project-borouge.jpg', U('1621905252507-b35492cc74b4'), 'media/project-sadara.jpg'];
    const ours = pics.filter(p => p.startsWith('media/'));
    EdgeMarquee(band, {images: pics.map(src => ({src})), fallbacks: ours, dragHost: $('.en-hero'), dragIgnore: 'a,button,input,.en-hero-copy,.en-heads',
      cardWidth: 300, cardHeight: 212, phoneCardWidth: 150, phoneCardHeight: 106, cardGap: 24, rowGap: 24, radius: 18, speed: 30, edgeFade: 4});
  }

  /* ── small charts ───────────────────────────────────────── */
  function spark(values, w = 120, h = 36) {
    const s = svgEl('svg', {viewBox: `0 0 ${w} ${h}`, class: 'en-spark', 'aria-hidden': 'true', preserveAspectRatio: 'none'});
    if (!values || values.length < 2) return s;
    const lo = Math.min(...values), hi = Math.max(...values), k = (hi - lo) || 1;
    const pts = values.map((v, i) => [i / (values.length - 1) * w, h - 3 - (v - lo) / k * (h - 6)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
    s.dataset.tone = tone(values[values.length - 1] - values[0]);
    s.append(svgEl('path', {d: d + `L${w} ${h}L0 ${h}Z`, class: 'en-spark-fill'}), svgEl('path', {d, class: 'en-spark-line', pathLength: '1'}));
    return s;
  }
  function range(q) {
    const r = el('div', 'en-range'), p = Math.max(0, Math.min(1, (q.price - q.low) / ((q.high - q.low) || 1)));
    r.style.setProperty('--p', p.toFixed(3));
    r.append(el('i'), el('span', null, num(q.low, dp(q))), el('span', null, num(q.high, dp(q))));
    r.title = '52-week range';
    return r;
  }

  /* ── big line chart with crosshair ──────────────────────── */
  function lineChart(host, sets, opts = {}) {
    // sets: [{key, label, cls, points:[[t,v]], unit}]
    const W = 760, H = opts.h || 300, P = {l: 8, r: 54, t: 14, b: 26};
    host.replaceChildren();
    const live = sets.filter(s => s.points && s.points.length > 1);
    if (!live.length) { host.append(el('p', 'en-wait', 'Prices are unavailable right now.')); return; }
    const all = live.flatMap(s => s.points), t0 = Math.min(...all.map(p => p[0])), t1 = Math.max(...all.map(p => p[0]));
    let lo = Math.min(...all.map(p => p[1])), hi = Math.max(...all.map(p => p[1])); const pad = (hi - lo) * .08 || 1; lo -= pad; hi += pad;
    const X = t => P.l + (t - t0) / ((t1 - t0) || 1) * (W - P.l - P.r), Y = v => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
    const svg = svgEl('svg', {viewBox: `0 0 ${W} ${H}`, class: 'en-line', role: 'img', 'aria-label': opts.label || 'Price chart'});
    const defs = svgEl('defs');
    live.forEach(s => { const g = svgEl('linearGradient', {id: 'g-' + s.key, x1: 0, y1: 0, x2: 0, y2: 1}); g.append(svgEl('stop', {offset: 0, class: 'en-stop-a ' + s.cls}), svgEl('stop', {offset: 1, class: 'en-stop-b ' + s.cls})); defs.append(g); });
    svg.append(defs);
    // grid + axis labels
    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
      const v = lo + (hi - lo) * i / ticks, y = Y(v);
      svg.append(svgEl('line', {x1: P.l, x2: W - P.r, y1: y, y2: y, class: 'en-gridl'}));
      const tx = svgEl('text', {x: W - P.r + 8, y: y + 4, class: 'en-axis'}); tx.textContent = num(v, v < 10 ? 2 : 0); svg.append(tx);
    }
    const months = []; const d0 = new Date(t0); d0.setUTCDate(1); d0.setUTCHours(0, 0, 0, 0);
    for (let d = new Date(d0); d.getTime() <= t1; d.setUTCMonth(d.getUTCMonth() + 1)) if (d.getTime() >= t0) months.push(d.getTime());
    const step = Math.ceil(months.length / 6) || 1;
    months.forEach((m, i) => { if (i % step) return; const tx = svgEl('text', {x: X(m), y: H - 6, class: 'en-axis en-axis-x'}); tx.textContent = new Date(m).toLocaleDateString(LOC, {month: 'short', timeZone: 'UTC'}) + (new Date(m).getUTCMonth() === 0 ? ' ' + String(new Date(m).getUTCFullYear()).slice(2) : ''); svg.append(tx); });
    live.forEach(s => {
      const d = s.points.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
      svg.append(svgEl('path', {d: d + `L${X(s.points[s.points.length - 1][0]).toFixed(1)} ${H - P.b}L${X(s.points[0][0]).toFixed(1)} ${H - P.b}Z`, fill: `url(#g-${s.key})`, class: 'en-area ' + s.cls}));
      svg.append(svgEl('path', {d, class: 'en-path ' + s.cls, pathLength: '1'}));
      const last = s.points[s.points.length - 1];
      svg.append(svgEl('circle', {cx: X(last[0]), cy: Y(last[1]), r: 3.5, class: 'en-end ' + s.cls}));
    });
    const cross = svgEl('line', {y1: P.t, y2: H - P.b, class: 'en-cross'}); svg.append(cross);
    const dots = live.map(s => { const c = svgEl('circle', {r: 4.5, class: 'en-dot ' + s.cls}); svg.append(c); return c; });
    const tip = el('div', 'en-tip'); tip.setAttribute('aria-hidden', 'true');
    host.append(svg, tip);
    const near = (pts, t) => { let lo2 = 0, hi2 = pts.length - 1; while (hi2 - lo2 > 1) { const m = (lo2 + hi2) >> 1; if (pts[m][0] < t) lo2 = m; else hi2 = m; } return Math.abs(pts[lo2][0] - t) < Math.abs(pts[hi2][0] - t) ? pts[lo2] : pts[hi2]; };
    const move = e => {
      const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W;
      const t = t0 + Math.max(0, Math.min(1, (x - P.l) / (W - P.l - P.r))) * (t1 - t0);
      const hits = live.map(s => near(s.points, t));
      const tx = X(hits[0][0]);
      cross.setAttribute('x1', tx); cross.setAttribute('x2', tx);
      hits.forEach((p, i) => { dots[i].setAttribute('cx', X(p[0])); dots[i].setAttribute('cy', Y(p[1])); });
      tip.replaceChildren(el('b', null, new Date(hits[0][0]).toLocaleDateString(LOC, {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'})),
        ...live.map((s, i) => { const row = el('span', 'en-tiprow ' + s.cls); row.append(el('i'), el('em', null, s.label), el('strong', null, num(hits[i][1], hits[i][1] < 10 ? 3 : 2))); return row; }));
      const px = tx / W * r.width;
      tip.style.left = Math.max(70, Math.min(r.width - 70, px)) + 'px';
      host.classList.add('on');
    };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', () => host.classList.remove('on'));
    if (!host.dataset.seen) { host.dataset.seen = 1; host.classList.add('draw'); onSee(host, () => host.classList.add('drawn')); }
    else host.classList.add('drawn');
  }

  /* ── gauge (enquiry desk win-rate gauge, retuned) ──────── */
  function gauge(host, q) {
    const R = 92, C = Math.PI * R, p = Math.max(0, Math.min(1, (q.price - q.low) / ((q.high - q.low) || 1)));
    host.innerHTML = `<svg viewBox="0 0 240 140" aria-hidden="true"><path class="en-g-track" d="M28 124a92 92 0 0 1 184 0"/><path class="en-g-arc" d="M28 124a92 92 0 0 1 184 0" pathLength="1"/>${
      Array.from({length: 21}, (_, i) => { const a = Math.PI * (1 - i / 20), r1 = i % 5 ? 104 : 100, x1 = 120 + Math.cos(a) * r1, y1 = 124 - Math.sin(a) * r1, x2 = 120 + Math.cos(a) * 110, y2 = 124 - Math.sin(a) * 110; return `<line class="en-g-tick" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`; }).join('')
    }<circle class="en-g-knob" r="7"/></svg><p class="en-g-val"><b>${num(q.price, 2)}</b><span>USD</span></p><p class="en-g-ends"><span>${num(q.low, 2)}<em>52-wk low</em></span><span>${num(q.high, 2)}<em>52-wk high</em></span></p>`;
    const arc = $('.en-g-arc', host), knob = $('.en-g-knob', host);
    const go = spring(v => {
      arc.style.strokeDasharray = `${v} 2`; arc.style.opacity = v > .003 ? 1 : 0;
      const a = Math.PI * (1 - v); knob.setAttribute('cx', (120 + Math.cos(a) * R).toFixed(2)); knob.setAttribute('cy', (124 - Math.sin(a) * R).toFixed(2));
    }, {omega: 4.5, from: 0});
    go(0, true); onSee(host, () => go(p));
    const up = num((q.price - q.low) / q.low * 100, 0), dn = num((q.high - q.price) / q.high * 100, 0);
    const pos = p < .2 ? 0 : p > .8 ? 4 : p < .45 ? 1 : p > .55 ? 3 : 2;
    $('.en-gauge-note').textContent = isAr
      ? `برنت ${['قرب أدنى', 'في النصف الأدنى من', 'في منتصف', 'في النصف الأعلى من', 'قرب أعلى'][pos]} نطاقه خلال العام الماضي، أعلى من القاع بنسبة ${up}% وأدنى من القمة بنسبة ${dn}%.`
      : `Brent is ${['near the bottom of', 'in the lower half of', 'in the middle of', 'in the upper half of', 'near the top of'][pos]} its range for the past year, ${up}% above the low and ${dn}% below the high.`;
  }
  function countUp(node, to, fmt, delay = 0) {
    const go = spring(v => { node.textContent = fmt(v); }, {omega: 5, from: to * .6});
    if (reduced()) return go(to, true);
    onSee(node, () => setTimeout(() => go(to), delay));
  }

  /* ── markets ────────────────────────────────────────────── */
  let crudeRange = 66;
  const visible = {brent: true, wti: true};
  function drawCrude() {
    const host = $('[data-chart="crude"]'), cut = s => crudeRange ? s.slice(-crudeRange) : s;
    lineChart(host, [{key: 'brent', label: 'Brent', cls: 'k-brent', points: visible.brent && Q.brent && Q.brent.series && cut(Q.brent.series)},
      {key: 'wti', label: 'WTI', cls: 'k-wti', points: visible.wti && Q.wti && Q.wti.series && cut(Q.wti.series)}], {label: 'Brent and WTI daily closes, US dollars a barrel'});
  }
  function quoteCard(q) {
    const c = el('article', 'en-card en-q');
    if (q.error) { c.append(el('h3', null, q.name), el('p', 'en-note', 'Unavailable right now.')); return c; }
    const top = el('div', 'en-q-top'); top.append(el('h3', null, q.name), el('span', 'en-unit', q.unit));
    const mid = el('div', 'en-q-mid'); const big = el('b', 'en-q-px', num(q.price, dp(q)));
    const ch = el('span', 'en-chg ' + tone(q.change), pctTxt(q.pct)); mid.append(big, ch);
    c.append(top, mid, spark(q.spark, 240, 54), range(q));
    return c;
  }
  function renderMarkets() {
    // headline strip
    const set = (k, val, sub, t) => { const d = $(`.en-heads [data-k="${k}"]`); if (!d) return; $('b', d).textContent = val; const s = $('span', d); s.textContent = sub; s.className = t ? 'en-chg ' + t : ''; };
    ['brent', 'wti'].forEach(k => { const q = Q[k]; if (q && !q.error) set(k, '$' + num(q.price), pctTxt(q.pct), tone(q.change)); });
    if (Q.brent && Q.wti && !Q.brent.error && !Q.wti.error) set('spread', '$' + num(Q.brent.price - Q.wti.price), 'spread, USD');
    if (Q.aramco && !Q.aramco.error) set('aramco', 'SAR ' + num(Q.aramco.price), pctTxt(Q.aramco.pct), tone(Q.aramco.change));
    // ticker tape
    const run = $('.en-tape-run'), items = Object.values(Q).filter(q => !q.error);
    const tape = () => items.map(q => { const s = el('span', 'en-tick'); s.append(el('em', null, q.name), el('b', null, num(q.price, dp(q))), el('i', 'en-chg ' + tone(q.change), pctTxt(q.pct))); return s; });
    run.replaceChildren(...tape(), ...tape().map(n => { n.setAttribute('aria-hidden', 'true'); return n; }));
    run.style.setProperty('--dur', Math.max(30, items.length * 5) + 's');
    // crude chart, gauge, kpis
    drawCrude();
    const b = Q.brent;
    if (b && !b.error) {
      gauge($('.en-gauge'), b);
      const yoy = (b.price - b.yearAgo) / b.yearAgo * 100;
      const yk = $('[data-kpi="yoy"]'); countUp(yk, b.yearAgo, v => '$' + num(v));
      $('[data-kpi="yoy-note"]').textContent = T(`Brent is ${yoy >= 0 ? 'up' : 'down'} ${num(Math.abs(yoy), 1)}% on the year.`, `برنت ${yoy >= 0 ? 'مرتفع' : 'منخفض'} بنسبة ${num(Math.abs(yoy), 1)}% عن العام الماضي.`);
      countUp($('[data-kpi="aed"]'), b.price * AED, v => 'AED ' + num(v), 120);
    }
    // products and indices
    $('[data-group="products"]').replaceChildren(...['gas', 'rbob', 'ho', 'dxy'].map(k => Q[k]).filter(Boolean).map(quoteCard));
    // equities table
    const t = $('.en-table');
    const head = el('div', 'en-tr en-th'); head.setAttribute('role', 'row');
    ['Company', 'Price', 'Day', '3 months', '52-week range'].forEach(h => { const c = el('span', null, h); c.setAttribute('role', 'columnheader'); head.append(c); });
    const rows = ['aramco', 'xom', 'cvx', 'shel', 'bp', 'tte', 'xle'].map(k => Q[k]).filter(Boolean).map((q, i) => {
      const r = el('div', 'en-tr' + (q.k === 'aramco' ? ' en-star' : '')); r.setAttribute('role', 'row'); r.style.setProperty('--i', i);
      const name = el('span', 'en-co'); name.append(el('b', null, q.name), el('em', null, (q.ex || '') + (q.currency ? ' · ' + q.currency : '')));
      if (q.error) { r.append(name, el('span', 'en-dim', 'Unavailable')); return r; }
      const cells = [name, el('span', 'en-num', num(q.price, 2)), el('span', 'en-chg ' + tone(q.change), pctTxt(q.pct)), (() => { const s = el('span', 'en-sp'); s.append(spark(q.spark, 160, 34)); return s; })(), range(q)];
      cells.forEach(c => { c.setAttribute('role', 'cell'); r.append(c); });
      return r;
    });
    t.replaceChildren(head, ...rows);
    onSee(t, () => t.classList.add('in'));
    // Aramco
    const a = Q.aramco;
    if (a && !a.error && a.series) {
      lineChart($('[data-chart="aramco"]'), [{key: 'aramco', label: 'Aramco', cls: 'k-brent', points: a.series}], {h: 240, label: 'Saudi Aramco share price, one year, riyals'});
      const y = (a.price - a.yearAgo) / a.yearAgo * 100, n = $('[data-kpi="aramco-yoy"]');
      n.textContent = pctTxt(y); n.className = 'en-chg ' + tone(y);
    } else $('[data-chart="aramco"]').replaceChildren(el('p', 'en-wait', 'Share price unavailable right now.'));
  }
  function bindChartControls() {
    $$('.en-seg button').forEach(b => b.onclick = () => { crudeRange = +b.dataset.r; $$('.en-seg button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); drawCrude(); });
    $$('.en-key').forEach(b => b.onclick = () => { const k = b.dataset.series; const on = !visible[k]; if (!on && Object.values(visible).filter(Boolean).length === 1) return; visible[k] = on; b.setAttribute('aria-pressed', String(on)); drawCrude(); });
  }

  /* ── news ───────────────────────────────────────────────── */
  const TOPICS = [['all', 'All'], ['markets', 'Markets'], ['opec', 'OPEC+'], ['gulf', 'Gulf'], ['adnoc', 'ADNOC'], ['shipping', 'Shipping & Hormuz'], ['policy', 'Policy & sanctions']];
  const TOPIC = Object.fromEntries(TOPICS);
  let topic = 'all', shown = 13;
  function story(n, lead) {
    const a = el('a', 'en-story' + (lead ? ' en-lead' : '')); a.href = n.link; a.target = '_blank'; a.rel = 'noopener';
    const meta = el('span', 'en-meta'); meta.append(el('i', 'en-tag t-' + n.topic, TOPIC[n.topic] || n.topic), el('span', null, n.source), el('time', null, ago(n.at)));
    meta.lastChild.dateTime = new Date(n.at).toISOString();
    a.append(meta, el(lead ? 'h3' : 'strong', null, n.title));
    if (lead) a.append(el('span', 'en-read', n.source ? T('Read on ', 'اقرأ على ') + n.source : T('Read on the publisher\'s site', 'اقرأ على موقع الناشر')));
    return a;
  }
  function renderNews() {
    const list = NEWS.filter(n => topic === 'all' || n.topic === topic), box = $('.en-news');
    if (!list.length) { box.replaceChildren(el('p', 'en-wait', NEWS.length ? 'No headlines on this topic in the past week.' : 'Headlines are unavailable right now.')); $('.en-more').hidden = true; return; }
    const lead = story(list[0], true), rest = el('div', 'en-list');
    list.slice(1, shown).forEach((n, i) => { const s = story(n); s.style.setProperty('--i', Math.min(i, 10)); rest.append(s); });
    box.replaceChildren(lead, rest);
    $('.en-more').hidden = list.length <= shown;
  }
  function buildChips() {
    const nav = $('.en-chips');
    nav.replaceChildren(...TOPICS.map(([k, l]) => {
      const b = el('button', 'en-chip', l); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', String(k === topic));
      const n = k === 'all' ? NEWS.length : NEWS.filter(x => x.topic === k).length; b.append(el('b', null, n));
      b.onclick = () => { topic = k; shown = 13; $$('.en-chip').forEach(c => c.setAttribute('aria-pressed', String(c === b))); renderNews(); };
      return b;
    }));
    $('.en-more').onclick = () => { shown += 12; renderNews(); };
  }
  function renderMini() {
    $$('.en-mini').forEach(box => {
      const k = box.dataset.topic, list = NEWS.filter(n => n.topic === k).slice(0, 6), ol = $('ol', box);
      ol.replaceChildren(...(list.length ? list.map(n => { const li = el('li'); li.append(story(n)); return li; }) : [el('li', 'en-wait', 'No headlines right now.')]));
    });
  }

  /* ── calendar: weekly releases, shown in Dubai time ─────── */
  const EVENTS = [
    {name: 'API weekly crude inventories', who: 'American Petroleum Institute', dow: 2, h: 16, m: 30},
    {name: 'EIA Weekly Petroleum Status Report', who: 'US Energy Information Administration', dow: 3, h: 10, m: 30, link: 'https://www.eia.gov/petroleum/supply/weekly/'},
    {name: 'EIA natural gas storage', who: 'US Energy Information Administration', dow: 4, h: 10, m: 30, link: 'https://ir.eia.gov/ngs/ngs.html'},
    {name: 'Baker Hughes rig count', who: 'Baker Hughes', dow: 5, h: 13, m: 0, link: 'https://rigcount.bakerhughes.com/'},
    {name: 'CFTC Commitments of Traders', who: 'US Commodity Futures Trading Commission', dow: 5, h: 15, m: 30, link: 'https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm'}
  ];
  // The UTC instant of a wall-clock time in New York, whatever daylight saving is doing.
  function nyInstant(y, mo, d, h, m) {
    const guess = Date.UTC(y, mo, d, h, m);
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric'}).formatToParts(guess).map(p => [p.type, p.value]));
    const asNY = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
    return guess - (asNY - guess);
  }
  function nextOf(ev) {
    const now = Date.now();
    for (let i = 0; i < 9; i++) {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short'}).formatToParts(now + i * 864e5).map(x => [x.type, x.value]));
      const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
      if (dow !== ev.dow) continue;
      const t = nyInstant(+p.year, +p.month - 1, +p.day, ev.h, ev.m);
      if (t > now) return t;
    }
    return 0;
  }
  function renderCal() {
    const now = Date.now();
    const list = EVENTS.map(e => Object.assign({}, e, {at: nextOf(e)})).filter(e => e.at).sort((a, b) => a.at - b.at);
    $('.en-cal').replaceChildren(...list.map((e, i) => {
      const li = el('li', 'en-ev' + (i === 0 ? ' en-next' : '')), left = e.at - now;
      const d = Math.floor(left / 864e5), h = Math.floor(left % 864e5 / 36e5), m = Math.floor(left % 36e5 / 6e4);
      const when = el('div', 'en-when'); when.append(el('b', null, dubai(e.at, {weekday: 'short'})), el('span', null, dubai(e.at, {day: 'numeric', month: 'short'})), el('time', null, dubai(e.at, {hour: '2-digit', minute: '2-digit'})));
      const what = el('div', 'en-what'); const title = e.link ? Object.assign(el('a', null, e.name), {href: e.link, target: '_blank', rel: 'noopener'}) : el('strong', null, e.name);
      what.append(title, el('span', null, e.who));
      li.append(when, what, el('span', 'en-count', isAr ? 'بعد ' + (d ? d + ' ي ' : '') + (d || h ? h + ' س ' : '') + m + ' د' : 'in ' + (d ? d + 'd ' : '') + (d || h ? h + 'h ' : '') + m + 'm'));
      return li;
    }), (() => { const li = el('li', 'en-ev en-monthly'); li.append(el('div', 'en-when', 'Monthly'), (() => { const w = el('div', 'en-what'); w.append(el('strong', null, 'OPEC, IEA and EIA monthly oil market outlooks'), el('span', null, 'Usually published in the second week of each month')); return w; })(), el('span', 'en-count', '')); return li; })());
  }

  /* ── barrel maths ───────────────────────────────────────── */
  function tools() {
    const per = {bbl: 1, l: 1 / LITRES, gal: 1 / 42, m3: 1000 / LITRES, t: 7.33};
    const conv = $('.en-conv'), inputs = $$('input', conv);
    const parse = v => +String(v).replace(/[, ]/g, '');
    const fmt = n => !isFinite(n) ? '' : n >= 100 ? Math.round(n).toLocaleString('en-US') : +n.toPrecision(5) + '';
    const from = src => { const bbl = parse(src.value) * per[src.dataset.u]; inputs.forEach(i => { if (i !== src) i.value = fmt(bbl / per[i.dataset.u]); }); };
    inputs.forEach(i => i.addEventListener('input', () => from(i)));
    from(inputs[0]);
    const val = $('.en-value'), bi = $('input', val);
    const calc = () => {
      const b = Q.brent && !Q.brent.error ? Q.brent.price : 0, n = parse(bi.value) || 0;
      $('[data-out="usd"]', val).textContent = b ? '$' + Math.round(n * b).toLocaleString('en-US') : '—';
      $('[data-out="aed"]', val).textContent = b ? 'AED ' + Math.round(n * b * AED).toLocaleString('en-US') : '—';
      $('[data-out="lit"]', val).textContent = b ? num(b * AED / LITRES, 3) : '—';
    };
    bi.addEventListener('input', calc); tools.calc = calc; calc();
    $$('form.en-card').forEach(f => f.addEventListener('submit', e => e.preventDefault()));
  }

  /* ── source folders ─────────────────────────────────────── */
  function folders() {
    const box = $('.en-folders'); if (!box || !window.GlassFolder) return;
    const open = u => () => window.open(u, '_blank', 'noopener');
    const sets = [
      {label: 'Market reports', seed: 11, files: [
        {name: 'EIA energy outlook', meta: 'Monthly · eia.gov', url: 'https://www.eia.gov/outlooks/steo/'},
        {name: 'EIA weekly petroleum', meta: 'Weekly · eia.gov', url: 'https://www.eia.gov/petroleum/supply/weekly/'},
        {name: 'OPEC', meta: 'Monthly · opec.org', url: 'https://www.opec.org/'},
        {name: 'IEA oil market', meta: 'Monthly · iea.org', url: 'https://www.iea.org/'}]},
      {label: 'Gulf producers', seed: 37, files: [
        {name: 'Aramco investors', meta: 'aramco.com', url: 'https://www.aramco.com/en/investors'},
        {name: 'ADNOC', meta: 'adnoc.ae', url: 'https://www.adnoc.ae/'},
        {name: 'UAE energy ministry', meta: 'moei.gov.ae', url: 'https://www.moei.gov.ae/'},
        {name: 'Saudi Exchange', meta: 'saudiexchange.sa', url: 'https://www.saudiexchange.sa/'}]},
      {label: 'Rules and trade', seed: 63, files: [
        {name: 'OFAC recent actions', meta: 'US Treasury', url: 'https://ofac.treasury.gov/recent-actions'},
        {name: 'EU sanctions map', meta: 'sanctionsmap.eu', url: 'https://www.sanctionsmap.eu/'},
        {name: 'Rig count', meta: 'Weekly · Baker Hughes', url: 'https://rigcount.bakerhughes.com/'},
        {name: 'CFTC positions', meta: 'Weekly · cftc.gov', url: 'https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm'}]}
    ];
    const w = innerWidth < 600 ? 280 : 300;
    box.replaceChildren(...sets.map(s => { const cell = el('div', 'en-folder'); cell.append(GlassFolder({label: s.label, meta: T(s.files.length + ' sources', s.files.length + ' مصادر'), seed: s.seed, width: w,
      files: s.files.map(f => ({name: f.name, meta: f.meta, onSelect: open(f.url)})), menu: s.files.map(f => ({label: T('Open ', 'افتح ') + f.name, onSelect: open(f.url)}))})); return cell; }));
  }

  /* ── dock (enquiry desk magnifier) ──────────────────────── */
  function dock() {
    const nav = $('.en-dock'), bar = $('.en-dock-bar'), btns = $$('.en-di', bar);
    const BASE = 42, MAX = 64, DIST = 140;
    const st = btns.map(b => {
      const tip = el('span', 'en-dtip', b.getAttribute('aria-label')); tip.setAttribute('aria-hidden', 'true'); b.append(tip);
      return {b, go: spring(w => { b.style.width = b.style.height = w + 'px'; b.style.setProperty('--k', ((w - BASE) / (MAX - BASE)).toFixed(3)); }, {omega: 14, from: BASE}), c: 0};
    });
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    const measure = () => { let x = bar.getBoundingClientRect().left + 9; st.forEach(s => { if (s.b.previousElementSibling?.classList.contains('en-dock-sep')) x += 15; s.c = x + BASE / 2; x += BASE + 6; }); };
    bar.addEventListener('pointerenter', measure);
    bar.addEventListener('pointermove', e => { if (!fine.matches || reduced()) return; st.forEach(s => { const d = Math.abs(e.clientX - s.c); s.go(d >= DIST ? BASE : BASE + (MAX - BASE) * (Math.cos(d / DIST * Math.PI) + 1) / 2); }); });
    bar.addEventListener('pointerleave', () => st.forEach(s => s.go(BASE)));
    // Shown once the hero is passed; the dot marks the section on screen.
    const hero = $('.en-hero'), secs = btns.map(b => $(b.getAttribute('href'))).filter(Boolean);
    const onScroll = () => {
      nav.classList.toggle('on', hero.getBoundingClientRect().bottom < innerHeight * .4);
      const foot = $('footer'); nav.classList.toggle('away', !!foot && foot.getBoundingClientRect().top < innerHeight - 40);
      let cur = null; secs.forEach(s => { if (s.id !== 'main' && s.getBoundingClientRect().top < innerHeight * .45) cur = s.id; });
      btns.forEach(b => b.toggleAttribute('data-on', b.getAttribute('href') === '#' + cur));
    };
    addEventListener('scroll', onScroll, {passive: true}); onScroll();
  }

  /* ── load ───────────────────────────────────────────────── */
  let lastMarkets = 0, lastNews = 0;
  async function loadMarkets() {
    try {
      const r = await fetch('/api/markets'); if (!r.ok) throw new Error(r.status); const j = await r.json();
      Q = Object.fromEntries((j.quotes || []).map(q => [q.k, q]));
      renderMarkets(); tools.calc && tools.calc();
      lastMarkets = Date.now();
      $('.en-updated').textContent = T('Prices checked ', 'آخر تحديث للأسعار ') + dubai(j.updated, {hour: '2-digit', minute: '2-digit'}) + T(' Dubai time.', ' بتوقيت دبي.');
    } catch {
      if (!Object.keys(Q).length) $$('.en-chart').forEach(c => c.replaceChildren(el('p', 'en-wait', 'Prices are unavailable right now. Try again in a few minutes.')));
    }
  }
  async function loadNews() {
    try { const r = await fetch('/api/news' + (isAr ? '?lang=ar' : '')); const j = await r.json(); if (j.items && j.items.length) NEWS = j.items; lastNews = Date.now(); }
    catch { /* keep the headlines already on screen */ }
    buildChips(); renderNews(); renderMini();
  }
  bindChartControls(); tools(); renderCal(); folders(); dock();
  loadMarkets(); loadNews();
  setInterval(renderCal, 60000);
  // Prices every two minutes and headlines every five while the page is open, and straight away
  // when someone comes back to a tab that has gone stale. The server caches for the same spans.
  setInterval(() => { if (!document.hidden) loadMarkets(); }, 2 * 60000);
  setInterval(() => { if (!document.hidden) loadNews(); }, 5 * 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (Date.now() - lastMarkets > 2 * 60000) loadMarkets();
    if (Date.now() - lastNews > 5 * 60000) loadNews();
  });
})();
