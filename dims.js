/* Dimension finders, driven by dims-*.js:
   - Flanges (.dx-flange): type, class and size → to-scale face drawing, full dimensions,
     bolting, and B16.5 pressure-temperature ratings by material group.
   - Pipe (.dx-pipe): every NPS from ⅛″ to 36″, every schedule, weights, stainless S schedules.
   - Butt-weld fittings (.dx-fit): centre-to-end and length for ten fitting types. */
(() => {
  const D = window.DIMS; if (!D) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const T = s => (window.tr ? window.tr(s) : s);
  const AR = document.documentElement.lang === 'ar';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const iso = s => AR ? '⁦' + s + '⁩' : s;
  const FR = {'1/8': '⅛', '1/4': '¼', '3/8': '⅜', '1/2': '½', '3/4': '¾'};
  const nps = s => s.replace(/(\d+) (\d\/\d)/, (_, a, b) => a + (FR[b] || ' ' + b)).replace(/^(\d\/\d)$/, m => FR[m] || m) + '″';
  const f1 = n => n == null ? '–' : (Math.round(n * 10) / 10).toLocaleString('en-US', {maximumFractionDigits: 1});
  const f2 = n => n == null ? '–' : n.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const send = text => window.cxToEnquiry ? window.cxToEnquiry(text) : null;
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (vb, cls) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', vb); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls); return s; };
  const chipRow = (label, items, cur, pick, dis = () => false) => {
    const g = el('div', 'dx-pick'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', T(label));
    g.append(el('span', 'dx-pick-h', T(label)));
    const row = el('div', 'dx-chips');
    items.forEach(([v, text]) => {
      const b = el('button', null, text); b.type = 'button'; b.dataset.v = v;
      b.setAttribute('aria-pressed', String(v === cur)); b.disabled = dis(v);
      b.onclick = () => pick(v); row.append(b);
    });
    g.append(row); return g;
  };
  const swap = n => { if (reduced) return; n.classList.remove('dx-swap'); void n.offsetWidth; n.classList.add('dx-swap'); };

  /* ---------- Flanges ---------- */
  const FT = [['weld-neck', 'Weld neck'], ['slip-on', 'Slip-on'], ['blind', 'Blind'], ['socket-weld', 'Socket weld'], ['threaded', 'Threaded'], ['lap-joint', 'Lap joint'], ['large-a', 'B16.47 Series A']];
  const CL = ['150', '300', '400', '600', '900', '1500', '2500'];
  const GROUPS = [
    ['1.1', 'Carbon steel', 'A105 · A350 LF2 · A216 WCB'],
    ['1.2', 'Carbon steel, low temperature', 'A350 LF3 · A216 WCC · A352 LC2'],
    ['1.9', '1¼Cr–½Mo', 'A182 F11 Cl.2'],
    ['1.10', '2¼Cr–1Mo', 'A182 F22 Cl.3'],
    ['1.15', '9Cr–1Mo–V', 'A182 F91'],
    ['2.1', 'Stainless 304', 'A182 F304 · F304H'],
    ['2.2', 'Stainless 316', 'A182 F316 · F316H'],
    ['2.3', 'Stainless 304L / 316L', 'A182 F304L · F316L'],
  ];
  $$('.dx-flange').forEach(host => {
    const S = {type: 'weld-neck', cls: '300', size: '4', unit: 'mm', grp: '1.1'};
    const box = el('div', 'dx-box');
    const ctrl = el('div', 'dx-ctrl'), body = el('div', 'dx-body');
    const stage = el('div', 'dx-stage'), info = el('div', 'dx-info');
    body.append(stage, info);
    const ptBox = el('div', 'dx-pt');
    box.append(ctrl, body);
    host.append(box, ptBox);

    const table = () => D.flanges[S.type]?.[S.cls] || [];
    const row = () => table().find(r => r.s === S.size);
    const fix = () => {
      if (!D.flanges[S.type][S.cls]) S.cls = Object.keys(D.flanges[S.type]).sort((a, b) => a - b)[0];
      if (!row()) { const t = table(); const want = parseFloat(S.size); S.size = (t.find(r => parseFloat(r.s) >= want) || t[t.length - 1]).s; }
    };
    const render = () => {
      fix();
      ctrl.replaceChildren(
        chipRow('Type', FT.map(([v, t]) => [v, T(t)]), S.type, v => { S.type = v; render(); swap(box); }),
        chipRow('Class', CL.map(c => [c, c]), S.cls, v => { S.cls = v; render(); swap(box); }, c => !D.flanges[S.type][c]),
        chipRow('Size', table().map(r => [r.s, iso(nps(r.s))]), S.size, v => { S.size = v; render(); }),
      );
      const r = row();
      // Face view, to scale inside the frame (frame = this flange's OD).
      const R = r.od / 2, s = svgEl(`${-R * 1.12} ${-R * 1.12} ${R * 2.24} ${R * 2.24}`, 'dx-face');
      const pipeOd = r.f.find(f => D.labels[f[0]] === 'Pipe OD');
      const bore = S.type === 'blind' ? 0 : (pipeOd ? parseFloat(pipeOd[1]) / 2 : 0);
      let h = `<defs><radialGradient id="dxm" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#eef1f6"/><stop offset=".55" stop-color="#b9c2cf"/><stop offset="1" stop-color="#6b778a"/></radialGradient></defs>`;
      h += `<circle r="${R}" class="dx-body-c"/>`;
      if (r.rf) h += `<circle r="${r.rf / 2}" class="dx-rf"/>`;
      if (r.bc) h += `<circle r="${r.bc / 2}" class="dx-bc"/>`;
      const holeR = (r.hole || (r.n ? r.od * .03 : 0)) / 2;
      for (let i = 0; i < (r.n || 0); i++) { const a = Math.PI * 2 * i / r.n - Math.PI / 2 + Math.PI / r.n; h += `<circle cx="${Math.cos(a) * r.bc / 2}" cy="${Math.sin(a) * r.bc / 2}" r="${holeR}" class="dx-hole"/>`; }
      if (bore) h += `<circle r="${bore}" class="dx-bore"/>`;
      h += `<line x1="${-R}" y1="${R * 1.07}" x2="${R}" y2="${R * 1.07}" class="dx-dim"/><line x1="${-R}" y1="${R * 1.03}" x2="${-R}" y2="${R * 1.11}" class="dx-dim"/><line x1="${R}" y1="${R * 1.03}" x2="${R}" y2="${R * 1.11}" class="dx-dim"/>`;
      s.innerHTML = h;
      const read = el('div', 'dx-read'); read.append(el('b', null, iso('NPS ' + nps(r.s))), el('small', null, T(FT.find(t => t[0] === S.type)[1]) + ' · ' + T('Class') + ' ' + S.cls));
      const od = el('span', 'dx-od', iso('OD ' + (S.unit === 'mm' ? f1(r.od) + ' mm' : (r.f.find(f => D.labels[f[0]] === 'Flange OD')?.[2] || f1(r.od / 25.4)) + ' in')));
      stage.replaceChildren(s, read, od);

      // Values
      const units = el('div', 'dx-units');
      ['mm', 'in'].forEach(u => { const b = el('button', null, u); b.type = 'button'; b.setAttribute('aria-pressed', String(S.unit === u)); b.onclick = () => { S.unit = u; render(); }; units.append(b); });
      const dl = el('dl', 'dx-vals');
      r.f.forEach(([k, mm, inch]) => {
        const label = D.labels[k];
        const plain = !/^\d[\d.,]*$/.test(mm);
        const v = plain ? mm : S.unit === 'mm' ? mm + ' mm' : (inch ? inch + ' in' : mm + ' mm');
        const d = el('div', /bore$/.test(label) ? 'is-bore' : null); d.append(el('dt', null, T(label)), el('dd', null, iso(v))); dl.append(d);
      });
      const add = el('button', 'button dx-add'); add.type = 'button';
      add.textContent = T('Add this flange to my enquiry');
      add.onclick = () => send(T(FT.find(t => t[0] === S.type)[1]) + ' flange · NPS ' + r.s + ' · Class ' + S.cls + ' · ' + (S.type === 'large-a' ? 'ASME B16.47 Series A' : 'ASME B16.5') + ' · ' + T('grade and facing to confirm'));
      const head = el('div', 'dx-info-h'); head.append(el('h3', null, T('Dimensions')), units);
      info.replaceChildren(head, dl, add, el('p', 'dx-note', T('Nominal values to ASME B16.5 and B16.47. Final dimensions follow the approved drawing on your order.')));
      renderPT();
    };

    // Pressure-temperature ratings
    const renderPT = () => {
      const P = D.pt[S.grp]; if (!P) return;
      const g = GROUPS.find(x => x[0] === S.grp);
      const bar = v => v * 0.0689476, cdeg = f => Math.round((f - 32) / 1.8);
      const head = el('div', 'cx-head dx-pt-head');
      const hl = el('div'); hl.append(el('p', 'kicker', T('Pressure ratings')), el('h3', null, T('Class') + ' ' + S.cls + ' · ' + T(g[1])));
      head.append(hl, el('p', null, T('Maximum working pressure by temperature for each class, by material group. Choose your material to see where your design point sits.')));
      const pick = el('div', 'dx-grp');
      GROUPS.forEach(([k, name, mats]) => {
        const b = el('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(k === S.grp));
        b.append(el('small', null, T('Group') + ' ' + k), el('b', null, T(name)), el('span', null, iso(mats)));
        b.onclick = () => { S.grp = k; renderPT(); }; pick.append(b);
      });
      // Chart: every class faint, the selected class bright.
      const narrow = matchMedia('(max-width: 640px)').matches, W = narrow ? 360 : 640, H = narrow ? 280 : 300, L = narrow ? 38 : 46, B = 30, temps = P.f.map(cdeg), maxBar = Math.max(...Object.values(P.c).flat().filter(Boolean)) * 0.0689476;
      const step = [10, 20, 25, 50, 100, 200].find(v => maxBar / v <= 6) || 100, top = Math.ceil(maxBar / step) * step;
      const x = t => L + (t - temps[0]) / (temps[temps.length - 1] - temps[0]) * (W - L - 10), y = v => H - B - v / top * (H - B - 10);
      const c = svgEl(`0 0 ${W} ${H}`, 'dx-chart'); c.removeAttribute('aria-hidden'); c.setAttribute('role', 'img');
      c.setAttribute('aria-label', T('Pressure ratings') + ' · ' + T('Class') + ' ' + S.cls);
      let h = '';
      for (let v = 0; v <= top; v += step) h += `<line x1="${L}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" class="dx-grid"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${Math.round(v)}</text>`;
      temps.forEach((t, i) => { const last = temps.length - 1; if (i === last || (i % (narrow ? 3 : 2) === 0 && x(temps[last]) - x(t) > (narrow ? 34 : 40))) h += `<text x="${x(t)}" y="${H - 8}" text-anchor="${i === last ? 'end' : 'middle'}">${t}</text>`; });
      Object.entries(P.c).forEach(([cls, vals]) => {
        const pts = vals.map((v, i) => v == null ? null : `${x(temps[i])},${y(bar(v))}`).filter(Boolean).join(' ');
        h += `<polyline points="${pts}" class="${cls === S.cls ? 'dx-line is-on' : 'dx-line'}"/>`;
        const lastI = vals.reduce((a, v, i) => v != null ? i : a, 0);
        if (cls !== S.cls) h += `<text x="${x(temps[0]) + 4}" y="${y(bar(vals[0])) - 5}" class="dx-lbl">${cls}</text>`;
        else vals.forEach((v, i) => { if (v != null) h += `<circle cx="${x(temps[i])}" cy="${y(bar(v))}" r="3.2" class="dx-pt-dot"/>`; });
        void lastI;
      });
      h += `<text x="${L + 6}" y="16" class="dx-axis">bar</text><text x="${W - 12}" y="${H - B - 8}" text-anchor="end" class="dx-axis">°C</text>`;
      c.innerHTML = h;
      // Table for the selected class
      const vals = P.c[S.cls] || [];
      const tw = el('div', 'dx-pt-table'); tw.setAttribute('role', 'region'); tw.setAttribute('tabindex', '0'); tw.setAttribute('aria-label', T('Pressure ratings'));
      const t = el('table'); const tr1 = el('tr'), tr2 = el('tr'), tr3 = el('tr');
      tr1.append(el('th', null, '°C')); tr2.append(el('th', null, 'bar')); tr3.append(el('th', null, 'psig'));
      temps.forEach((tc, i) => { tr1.append(el('td', null, String(tc))); tr2.append(el('td', null, vals[i] == null ? '–' : f1(bar(vals[i])))); tr3.append(el('td', null, vals[i] == null ? '–' : String(vals[i]))); });
      t.append(tr1, tr2, tr3); tw.append(t);
      ptBox.replaceChildren(head, pick, c, tw, el('p', 'dx-note', T('Reference values to ASME B16.5. We confirm the rating for your material, class and design conditions on your quotation.')));
    };
    render();
  });

  /* ---------- Pipe schedules ---------- */
  $$('.dx-pipe').forEach(host => {
    const P = D.pipes, SS = Object.fromEntries((D.ss || []).map(r => [r[0], r.slice(1)]));
    const S = {i: P.findIndex(p => p.s === '6'), sch: '40'};
    const box = el('div', 'dx-box');
    const ctrl = el('div', 'dx-ctrl'), body = el('div', 'dx-body'), stage = el('div', 'dx-stage'), info = el('div', 'dx-info');
    body.append(stage, info); box.append(ctrl, body); host.append(box);
    const render = () => {
      const p = P[S.i];
      const rows = p.sch.filter((r, i, a) => a.findIndex(x => x[0] === r[0]) === i);
      const ss = SS[p.s] || [];
      const sRows = ['5S', '10S', '40S', '80S'].map((k, j) => ss[j] ? [k, ss[j], parseFloat(p.odIn) * 25.4 - 2 * ss[j], null, null, ''] : null).filter(Boolean);
      const all = [...rows, ...sRows];
      if (!all.find(r => r[0] === S.sch)) S.sch = (all.find(r => r[0] === '40') || all.find(r => r[0] === 'STD') || all[0])[0];
      const cur = all.find(r => r[0] === S.sch);
      ctrl.replaceChildren(chipRow('Size', P.map((x, i) => [i, iso(nps(x.s))]), S.i, v => { S.i = v; render(); swap(box); }));
      // Cross-section to scale (frame = this pipe's OD)
      const R = p.od / 2, w = cur[1];
      const s = svgEl(`${-R * 1.15} ${-R * 1.15} ${R * 2.3} ${R * 2.3}`, 'dx-face');
      s.innerHTML = `<defs><radialGradient id="dxp" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#eef1f6"/><stop offset=".55" stop-color="#b9c2cf"/><stop offset="1" stop-color="#6b778a"/></radialGradient></defs>`
        + `<circle r="${R - w / 2}" class="dx-wall" style="stroke-width:${w}"/>`
        + all.filter(r => r[0] !== S.sch).map(r => `<circle r="${R - r[1]}" class="dx-ghost"/>`).join('')
        + `<line x1="${-R}" y1="${R * 1.08}" x2="${R}" y2="${R * 1.08}" class="dx-dim"/><line x1="${-R}" y1="${R * 1.04}" x2="${-R}" y2="${R * 1.12}" class="dx-dim"/><line x1="${R}" y1="${R * 1.04}" x2="${R}" y2="${R * 1.12}" class="dx-dim"/>`;
      const read = el('div', 'dx-read'); read.append(el('b', null, iso('NPS ' + nps(p.s))), el('small', null, iso('DN ' + p.dn + ' · OD ' + f1(p.od) + ' mm (' + p.odIn + ' in)')));
      const od = el('span', 'dx-od', iso((/S$/.test(S.sch) ? 'Sch ' + S.sch : /^\d/.test(S.sch) ? 'Sch ' + S.sch : S.sch) + ' · ' + f2(w) + ' mm'));
      stage.replaceChildren(s, read, od);
      // Schedule table
      const tw = el('div', 'dx-sch'); tw.setAttribute('role', 'region'); tw.setAttribute('tabindex', '0'); tw.setAttribute('aria-label', T('Wall thickness and weight by schedule'));
      const t = el('table'); const th = el('tr');
      ['Schedule', 'Wall mm', 'Wall in', 'Bore mm', 'kg/m', 'kg/m water-filled'].forEach(k => th.append(el('th', null, T(k))));
      const tb = el('tbody');
      all.forEach(r => {
        const tr = el('tr', r[0] === S.sch ? 'is-on' : /S$/.test(r[0]) ? 'is-ss' : null);
        const b = el('button', null, r[0]); b.type = 'button'; b.onclick = () => { S.sch = r[0]; render(); };
        const td0 = el('td'); td0.append(b);
        const td1 = el('td', null, f2(r[1]));
        tr.append(td0, td1, el('td', null, r[5] || (r[1] / 25.4).toFixed(3)), el('td', null, f2(r[2])), el('td', null, r[3] == null ? '–' : f2(r[3])), el('td', null, r[4] == null ? '–' : f2(r[4])));
        tr.onclick = e => { if (e.target.tagName !== 'BUTTON') { S.sch = r[0]; render(); } };
        tb.append(tr);
      });
      const thead = el('thead'); thead.append(th); t.append(thead, tb); tw.append(t);
      const add = el('button', 'button dx-add'); add.type = 'button';
      add.textContent = T('Add this pipe to my enquiry');
      add.onclick = () => send('Pipe · NPS ' + p.s + ' (' + f1(p.od) + ' mm) · ' + (/^\d/.test(S.sch) ? 'Sch ' + S.sch : S.sch) + ' (' + f2(w) + ' mm) · ' + T('material and grade to confirm'));
      const head = el('div', 'dx-info-h'); head.append(el('h3', null, T('Every schedule')));
      info.replaceChildren(head, tw, add, el('p', 'dx-note', T('Carbon and alloy schedules to ASME B36.10M; stainless S schedules to B36.19M. Weights are for carbon steel; stainless is about 1.5% heavier.')));
    };
    render();
  });

  /* ---------- Butt-weld fittings ---------- */
  const FIT = [
    ['90-degree-elbow', '90° elbow, long radius', 'A', '<path d="M14 86V50a36 36 0 0 1 36-36h36"/>'],
    ['90-degree-elbow-short-radius', '90° elbow, short radius', 'A', '<path d="M14 86V62a24 24 0 0 1 24-24h48"/>'],
    ['45-degree-elbow', '45° elbow', 'B', '<path d="M14 86V60a30 30 0 0 1 9-21l26-26"/>'],
    ['180-degree-return-bend', '180° return', 'O', '<path d="M18 86V44a32 32 0 0 1 64 0v42"/>'],
    ['straight-tee', 'Equal tee', 'C · M', '<path d="M8 50h84M50 50v38"/>'],
    ['reducing-tee', 'Reducing tee', 'C', '<path d="M8 46h84M50 46v40" /><path d="M50 60v26" class="thin"/>'],
    ['straight-cross', 'Equal cross', 'C', '<path d="M8 50h84M50 12v76"/>'],
    ['concentric-reducer', 'Concentric reducer', 'H', '<path d="M10 30h24l32 10h24M10 70h24l32-10h24"/>'],
    ['eccentric-reducer', 'Eccentric reducer', 'H', '<path d="M10 26h24l32 18h24M10 74h80"/>'],
    ['cap', 'Cap', 'E', '<path d="M20 86V44a30 24 0 0 1 60 0v42"/>'],
  ];
  $$('.dx-fit').forEach(host => {
    const S = {k: '90-degree-elbow', size: '4'};
    const box = el('div', 'dx-fitbox');
    const types = el('div', 'dx-ftypes'); types.setAttribute('role', 'group'); types.setAttribute('aria-label', T('Fitting'));
    const panel = el('div', 'dx-fpanel');
    box.append(types, panel); host.append(box);
    FIT.forEach(([k, name, letter, art]) => {
      const b = el('button', 'dx-ft'); b.type = 'button'; b.dataset.k = k;
      b.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${art}</svg>`;
      b.append(el('b', null, T(name)), el('small', null, letter));
      b.onclick = () => { S.k = k; render(); swap(panel); };
      types.append(b);
    });
    const render = () => {
      const F = D.fittings[S.k]; if (!F) return;
      $$('.dx-ft', types).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === S.k)));
      if (!F.rows.find(r => r[0] === S.size)) S.size = F.rows[Math.min(8, F.rows.length - 1)][0];
      const r = F.rows.find(x => x[0] === S.size);
      const meta = FIT.find(x => x[0] === S.k);
      const big = el('div', 'dx-fbig');
      big.append(el('small', null, T(meta[1]) + ' · ' + iso('NPS ' + nps(r[0]))));
      F.cols.forEach((c, i) => { const d = el('div'); d.append(el('b', null, iso(f1(r[i + 1]) + ' mm')), el('span', null, T(c) + ' · ' + iso(f2(r[i + 1] / 25.4) + ' in'))); big.append(d); });
      const sizes = chipRow('Size', F.rows.map(x => [x[0], iso(nps(x[0]))]), S.size, v => { S.size = v; render(); });
      // Whole range as a bar strip: each size's main dimension, selected highlighted.
      const max = Math.max(...F.rows.map(x => x[1] || 0));
      const strip = el('div', 'dx-strip'); strip.setAttribute('aria-hidden', 'true');
      F.rows.forEach(x => { const i = el('i', x[0] === S.size ? 'is-on' : null); i.style.setProperty('--h', ((x[1] || 0) / max * 100).toFixed(1) + '%'); i.onclick = () => { S.size = x[0]; render(); }; strip.append(i); });
      const add = el('button', 'button dx-add'); add.type = 'button'; add.textContent = T('Add this fitting to my enquiry');
      add.onclick = () => send(meta[1] + ' · NPS ' + r[0] + ' · ASME B16.9 · ' + T('schedule and material to confirm'));
      panel.replaceChildren(big, strip, sizes, add, el('p', 'dx-note', T('Nominal dimensions to ASME B16.9. Final dimensions follow the approved drawing on your order.')));
    };
    render();
  });
})();
