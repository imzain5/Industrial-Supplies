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
  const send = (text, family) => window.cxToEnquiry ? window.cxToEnquiry(text, family) : null;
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
    const studio=window.flangeStudio?.(stage);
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
      const reference = Object.values(D.flanges['weld-neck']).flat().find(v => v.s === r.s);
      const pipeOd = r.f.find(f => D.labels[f[0]] === 'STD bore') || reference?.f.find(f => D.labels[f[0]] === 'Pipe OD');
      const bore = S.type === 'blind' ? 0 : (pipeOd ? parseFloat(pipeOd[1]) / 2 : 0);
      let h = `<defs><radialGradient id="dxm" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#eef1f6"/><stop offset=".55" stop-color="#b9c2cf"/><stop offset="1" stop-color="#6b778a"/></radialGradient></defs>`;
      h += `<circle r="${R}" class="dx-body-c"/>`;
      if (r.rf) h += `<circle r="${r.rf / 2}" class="dx-rf"/>`;
      if (r.bc) h += `<circle r="${r.bc / 2}" class="dx-bc"/>`;
      const holeR = (r.hole || 0) / 2;
      for (let i = 0; i < (r.n || 0); i++) { const a = Math.PI * 2 * i / r.n - Math.PI / 2 + Math.PI / r.n; h += `<circle cx="${Math.cos(a) * r.bc / 2}" cy="${Math.sin(a) * r.bc / 2}" r="${holeR || R*.008}" class="dx-hole"/>`; }
      if (bore) h += `<circle r="${bore}" class="dx-bore"/>`;
      h += `<line x1="${-R}" y1="${R * 1.07}" x2="${R}" y2="${R * 1.07}" class="dx-dim"/><line x1="${-R}" y1="${R * 1.03}" x2="${-R}" y2="${R * 1.11}" class="dx-dim"/><line x1="${R}" y1="${R * 1.03}" x2="${R}" y2="${R * 1.11}" class="dx-dim"/>`;
      s.innerHTML = h;
      const read = el('div', 'dx-read'); read.append(el('b', null, iso('NPS ' + nps(r.s))), el('small', null, T(FT.find(t => t[0] === S.type)[1]) + ' · ' + T('Class') + ' ' + S.cls));
      const od = el('span', 'dx-od', iso('OD ' + (S.unit === 'mm' ? f1(r.od) + ' mm' : (r.f.find(f => D.labels[f[0]] === 'Flange OD')?.[2] || f1(r.od / 25.4)) + ' in')));
      stage.replaceChildren(s, read, od);
      studio?.update(r,S);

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
      add.onclick = () => {
        const family=FT.find(t=>t[0]===S.type)[1];
        send([family+' flange','NPS '+r.s,'Class '+S.cls,S.type==='large-a'?'ASME B16.47 Series A':'ASME B16.5',studio?.spec() || T('grade and facing to confirm')].join(' · '), ['large-a','lap-joint'].includes(S.type)?'Special':family);
      };
      const head = el('div', 'dx-info-h'); head.append(el('h3', null, T('Dimensions')), units);
      info.replaceChildren(head, dl, ...(studio?[studio.fields]:[]), add, el('p', 'dx-note', T('Nominal values to ASME B16.5 and B16.47. Final dimensions follow the approved drawing on your order.')));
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
  /* ---------- Shared helpers for the finders below ---------- */
  const units = (S, render) => {
    const u = el('div', 'dx-units');
    ['mm', 'in'].forEach(k => { const b = el('button', null, k); b.type = 'button'; b.setAttribute('aria-pressed', String(S.unit === k)); b.onclick = () => { S.unit = k; render(); }; u.append(b); });
    return u;
  };
  // Length from mm (inch optional: the source's own inch value).
  const len = (S, mm, inch) => mm == null ? '–' : S.unit === 'mm' ? f1(mm) + ' mm' : (inch != null ? String(inch) : (mm / 25.4).toFixed(2)) + ' in';
  const vals = list => { const dl = el('dl', 'dx-vals'); list.forEach(([k, v]) => { if (v == null) return; const d = el('div'); d.append(el('dt', null, T(k)), el('dd', null, iso(v))); dl.append(d); }); return dl; };
  const shell = host => {
    const box = el('div', 'dx-box'), ctrl = el('div', 'dx-ctrl'), body = el('div', 'dx-body'), stage = el('div', 'dx-stage'), info = el('div', 'dx-info');
    body.append(stage, info); box.append(ctrl, body); host.append(box);
    return {box, ctrl, stage, info};
  };
  const addBtn = (label, text, family) => { const b = el('button', 'button dx-add', T(label)); b.type = 'button'; b.onclick = () => send(text, family); return b; };
  const head = (title, S, render) => { const h = el('div', 'dx-info-h'); h.append(el('h3', null, T(title))); if (S) h.append(units(S, render)); return h; };
  const npsNum = t => t.split(' ').reduce((a, p) => a + (p.includes('/') ? p.split('/')[0] / p.split('/')[1] : +p), 0);
  const pickSize = (rows, want) => (rows.find(r => r[0] === want) || rows.find(r => npsNum(r[0]) >= npsNum(want)) || rows[rows.length - 1])[0];
  const dimLine = (x1, x2, y, label, fs) => `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" class="dx-dim"/><line x1="${x1}" y1="${y - fs * .5}" x2="${x1}" y2="${y + fs * .5}" class="dx-dim"/><line x1="${x2}" y1="${y - fs * .5}" x2="${x2}" y2="${y + fs * .5}" class="dx-dim"/>` + (label ? `<text x="${(x1 + x2) / 2}" y="${y - fs * .6}" text-anchor="middle" class="dx-svgt" style="font-size:${fs}px">${label}</text>` : '');

  // Whole range behind the selection: point to preview a size, click to pick it.
  const rangePick = (sv, keys, dist, read, label, pick) => {
    const [rb, rs] = [read.querySelector('b'), read.querySelector('small')], keep = [rb.textContent, rs.textContent];
    const at = e => { const m = sv.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); let best = null, bd = Infinity; keys.forEach(k => { const d = Math.abs(dist(k, p.x, p.y)); if (d < bd) { bd = d; best = k; } }); return best; };
    const show = k => {
      sv.querySelectorAll('[data-s]').forEach(n => n.classList.toggle('is-hover', n.dataset.s === k));
      const t = k == null ? keep : label(k); rb.textContent = t[0]; rs.textContent = t[1];
    };
    sv.classList.add('dx-pickable');
    sv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') show(at(e)); });
    sv.addEventListener('pointerleave', () => show(null));
    sv.addEventListener('click', e => { const k = at(e); if (k != null) pick(k); });
  };
  const scaleNote = text => el('span', 'dx-scale', text);

  /* ---------- Valves: face-to-face (ASME B16.10) and butterfly (API 609) ---------- */
  const VT = [
    ['Gate', 'Gate'], ['Globe / lift check (shared source column)', 'Globe / lift check'], ['Swing check', 'Swing check'],
    ['Ball short pattern', 'Ball, short pattern'], ['Ball long pattern', 'Ball, long pattern'],
    ['Plug short pattern', 'Plug, short pattern'], ['Plug regular pattern', 'Plug, regular pattern'], ['butterfly', 'Butterfly']];
  const BF = [['A', 'Category A'], ['B150', 'Category B · 150'], ['B300', 'Category B · 300']];
  $$('.dx-valve').forEach(host => {
    const V = D.valves, B = D.butterfly; if (!V) return;
    const initial=$('#type')?.value;
    const S = {type: VT.find(([key,label])=>label.startsWith(initial==='Check'?'Swing':initial))?.[0] || 'Gate', cls: '150', size: '4', unit: 'mm'};
    const {box, ctrl, stage, info} = shell(host);
    const model=window.engineeringViewer?.(stage,'valve');
    const isBf = () => S.type === 'butterfly';
    const rowsOf = (t, c) => t === 'butterfly' ? (B[c] || []).map(r => [r[0], r[1], r[2] * 25.4, r[2]]) : (V[t] && V[t][c]) || [];
    const render = () => {
      const classes = isBf() ? BF.map(b => b[0]) : ['150', '300', '600', '900', '1500'];
      if (!rowsOf(S.type, S.cls).length) S.cls = classes.find(c => rowsOf(S.type, c).length);
      const rows = rowsOf(S.type, S.cls);
      S.size = pickSize(rows, S.size);
      const r = rows.find(x => x[0] === S.size);
      const name = VT.find(v => v[0] === S.type)[1];
      ctrl.replaceChildren(
        chipRow('Type', VT.map(([v, t]) => [v, T(t)]), S.type, v => { S.type = v; render(); swap(box); }),
        chipRow(isBf() ? 'Category' : 'Class', isBf() ? BF.map(([v, t]) => [v, T(t)]) : classes.map(c => [c, c]), S.cls, v => { S.cls = v; render(); swap(box); }, c => !rowsOf(S.type, c).length),
        chipRow('Size', rows.map(x => [x[0], iso(nps(x[0]))]), S.size, v => { S.size = v; render(); }));
      // Side view: length to scale against the longest valve of this type and class.
      const maxL = Math.max(...rows.map(x => x[2])), sz = parseFloat(r[1]) / Math.max(...rows.map(x => x[1]));
      const W = 400, Lp = 70 + 250 * r[2] / maxL, x0 = (W - Lp) / 2, x1 = x0 + Lp, yc = 205, Hf = 64 + 70 * Math.sqrt(sz), ft = Math.min(12, Lp * .08);
      const sv = svgEl('0 0 400 320', 'dx-face dx-side');
      let h = `<defs><linearGradient id="dxv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f6"/><stop offset=".5" stop-color="#a9b3c2"/><stop offset="1" stop-color="#5d6a7e"/></linearGradient></defs>`;
      h += `<line x1="0" y1="${yc}" x2="${W}" y2="${yc}" class="dx-cl"/>`;
      const env = x => { const L2 = 70 + 250 * x[2] / maxL, H2 = 64 + 70 * Math.sqrt(parseFloat(x[1]) / Math.max(...rows.map(y => y[1]))); return [L2, H2]; };
      rows.forEach(x => { const [L2, H2] = env(x); h += `<rect data-s="${x[0]}" x="${(W - L2) / 2}" y="${yc - H2 / 2}" width="${L2}" height="${H2}" rx="3" class="dx-rng${x[0] === S.size ? ' is-on' : ''}"/>`; });
      if (isBf()) {
        h += `<rect x="${x0 - 30}" y="${yc - Hf / 2}" width="30" height="${Hf}" class="dx-ghostr"/><rect x="${x1}" y="${yc - Hf / 2}" width="30" height="${Hf}" class="dx-ghostr"/>`;
        h += `<rect x="${x0}" y="${yc - Hf * .46}" width="${Lp}" height="${Hf * .92}" rx="4" class="dx-metal"/><line x1="${(x0 + x1) / 2}" y1="${yc - Hf * .4}" x2="${(x0 + x1) / 2}" y2="${yc + Hf * .4}" class="dx-disc"/>`;
        h += `<rect x="${(x0 + x1) / 2 - 6}" y="${yc - Hf * .46 - 46}" width="12" height="46" class="dx-metal"/><rect x="${(x0 + x1) / 2 - 22}" y="${yc - Hf * .46 - 64}" width="70" height="18" rx="6" class="dx-metal"/>`;
      } else {
        const bx0 = x0 + ft, bx1 = x1 - ft, bh = Hf * .62, mid = (x0 + x1) / 2, t = S.type;
        h += `<rect x="${x0}" y="${yc - Hf / 2}" width="${ft}" height="${Hf}" rx="2" class="dx-metal"/><rect x="${x1 - ft}" y="${yc - Hf / 2}" width="${ft}" height="${Hf}" rx="2" class="dx-metal"/>`;
        if (/^Ball/.test(t)) h += `<rect x="${bx0}" y="${yc - bh * .42}" width="${bx1 - bx0}" height="${bh * .84}" class="dx-metal"/><circle cx="${mid}" cy="${yc}" r="${Math.min(bh * .62, (bx1 - bx0) * .45)}" class="dx-metal"/><rect x="${mid - 5}" y="${yc - bh * .62 - 30}" width="10" height="30" class="dx-metal"/><rect x="${mid - 8}" y="${yc - bh * .62 - 40}" width="${Math.min(150, Lp)}" height="10" rx="5" class="dx-acc"/>`;
        else if (/^Plug/.test(t)) h += `<rect x="${bx0}" y="${yc - bh * .42}" width="${bx1 - bx0}" height="${bh * .84}" class="dx-metal"/><path d="M${mid - bh * .55},${yc - bh * .7}h${bh * 1.1}l${-bh * .18},${bh * 1.35}h${-bh * .74}z" class="dx-metal"/><rect x="${mid - 6}" y="${yc - bh * .7 - 24}" width="12" height="24" class="dx-metal"/><rect x="${mid - 8}" y="${yc - bh * .7 - 34}" width="${Math.min(140, Lp)}" height="10" rx="5" class="dx-acc"/>`;
        else if (t === 'Swing check') h += `<path d="M${bx0},${yc - bh * .42}h${(bx1 - bx0) * .2}q${(bx1 - bx0) * .3},${-bh * .75} ${(bx1 - bx0) * .6},0h${(bx1 - bx0) * .2}v${bh * .84}h${-(bx1 - bx0)}z" class="dx-metal"/><rect x="${mid - (bx1 - bx0) * .22}" y="${yc - bh * .86}" width="${(bx1 - bx0) * .44}" height="10" rx="3" class="dx-acc"/>`;
        else {
          const globe = /^Globe/.test(t), stemH = Hf * (globe ? .9 : 1.15);
          h += globe ? `<path d="M${bx0},${yc - bh * .4}h${(bx1 - bx0) * .15}q${(bx1 - bx0) * .35},${-bh * .9} ${(bx1 - bx0) * .7},0h${(bx1 - bx0) * .15}v${bh * .8}h${-(bx1 - bx0) * .15}q${-(bx1 - bx0) * .35},${bh * .9} ${-(bx1 - bx0) * .7},0h${-(bx1 - bx0) * .15}z" class="dx-metal"/>`
            : `<rect x="${bx0}" y="${yc - bh * .42}" width="${bx1 - bx0}" height="${bh * .84}" class="dx-metal"/><rect x="${mid - bh * .5}" y="${yc - bh * .62}" width="${bh}" height="${bh * 1.24}" rx="${bh * .2}" class="dx-metal"/>`;
          h += `<path d="M${mid - bh * .32},${yc - bh * .6}l${bh * .08},${-stemH * .55}h${bh * .48}l${bh * .08},${stemH * .55}z" class="dx-metal"/><rect x="${mid - 3}" y="${yc - bh * .6 - stemH * .55 - 26}" width="6" height="26" class="dx-metal"/><ellipse cx="${mid}" cy="${yc - bh * .6 - stemH * .55 - 28}" rx="${bh * .7}" ry="7" class="dx-acc"/>`;
        }
      }
      h += dimLine(x0, x1, yc + Hf / 2 + 30, '', 10);
      sv.innerHTML = h;
      const read = el('div', 'dx-read'); read.append(el('b', null, iso('NPS ' + nps(r[0]))), el('small', null, T(name) + ' · ' + (isBf() ? T(BF.find(b => b[0] === S.cls)[1]) : T('Class') + ' ' + S.cls)));
      stage.replaceChildren(sv, read, el('span', 'dx-od', iso(len(S, r[2], r[3]))), scaleNote(T('Lengths to scale') + ' · ' + iso(rows.length + ' ' + T('sizes'))));
      const code=[1,2,3,4,4,5,5,6][VT.findIndex(t=>t[0]===S.type)];
      const ref=code===2&&S.cls==='150'?window.studioReference?.globe[r[0]]:null;
      const match=ref&&Math.abs(ref[0]*25.4-r[2])<1;
      const ratio=Math.min(.49,r[1]/r[2]);
      const body=code===6 ? .50 : .24+ratio*.32;
      const half=code===6 ? .12 : (match ? .51 : Math.min(.90,.29/ratio));
      const height=match?ref[2]/ref[0]*2*half:code<3?1.46:body*1.18+.38;
      const norm=Math.min(1,1.72/(height+body*1.29));
      model?.update({od:r[1],code,half:half*norm,body:body*norm,height:height*norm,wheel:(match?ref[1]/ref[0]*half:.42)*norm,measure:iso(len(S,r[2],r[3]))},{type:S.type});
      rangePick(sv, rows.map(x => x[0]), (k, px, py) => { const [L2, H2] = env(rows.find(x => x[0] === k)); return Math.max(Math.abs(px - W / 2) - L2 / 2, Math.abs(py - yc) - H2 / 2); },
        read, k => { const x = rows.find(y => y[0] === k); return [iso('NPS ' + nps(k)), iso(len(S, x[2], x[3]))]; }, k => { S.size = k; render(); });
      // Same size and class, every type: the replacement check.
      const cmp = el('div', 'dx-cmp'); cmp.append(el('p', 'dx-cmp-h', T(isBf() ? 'Same size, every category' : 'Same size and class, every valve')));
      const list = isBf() ? BF.map(([c, t]) => [c, T(t), rowsOf('butterfly', c).find(x => x[0] === S.size)]) : VT.filter(v => v[0] !== 'butterfly').map(([k, t]) => [k, T(t), rowsOf(k, S.cls).find(x => x[0] === S.size)]);
      const mx = Math.max(...list.map(x => x[2] ? x[2][2] : 0));
      list.forEach(([k, t, row]) => {
        const b = el('button', 'dx-cmp-row'); b.type = 'button'; b.disabled = !row;
        b.setAttribute('aria-pressed', String(isBf() ? k === S.cls : k === S.type));
        const bar = el('i'); bar.style.setProperty('--w', row ? (row[2] / mx * 100).toFixed(1) + '%' : '0');
        b.append(el('span', null, t), bar, el('b', null, row ? iso(len(S, row[2], row[3])) : '–'));
        b.onclick = () => { if (isBf()) S.cls = k; else S.type = k; render(); swap(box); };
        cmp.append(b);
      });
      const big = el('div', 'dx-big'); big.append(el('b', null, iso(len(S, r[2], r[3]))), el('span', null, T(isBf() ? 'Face-to-face, API 609' : 'Face-to-face, raised face, ASME B16.10')));
      const reference=el('p','dx-note');
      if(match){
        const value=i=>iso(len(S,ref[i]*25.4,ref[i]));
        reference.textContent=T('Bonney Forge reference')+' · '+T('Wheel diameter')+' '+value(1)+' · '+T('Open height')+' '+value(2);
      }
      info.replaceChildren(head('Face-to-face', S, render), big, ...(match?[reference]:[]),cmp,
        addBtn('Add this valve to my enquiry', (isBf() ? 'Butterfly valve · ' + BF.find(b => b[0] === S.cls)[1] + ' · API 609' : name + ' valve · Class ' + S.cls + ' · RF flanged') + ' · NPS ' + r[0] + ' · face-to-face ' + f1(r[2]) + ' mm · ' + T('material and trim to confirm'), isBf()?'Butterfly':name.startsWith('Swing')?'Check':name.split(/[ ,]/)[0]),
        el('p', 'dx-note', T(isBf() ? 'Reference widths to API 609 for lug and wafer valves. Confirmed against the valve drawing on your quotation.' : 'Reference lengths to ASME B16.10 for raised-face flanged ends. Confirmed against the valve drawing on your quotation.')));
    };
    render();
  });

  /* ---------- Spiral wound gaskets (ASME B16.20) ---------- */
  $$('.dx-gasket').forEach(host => {
    const G = D.gaskets; if (!G) return;
    const S = {cls: '300', size: '4', unit: 'mm'};
    const {box, ctrl, stage, info} = shell(host);
    const CLS = ['150', '300', '400', '600', '900', '1500', '2500'];
    const render = () => {
      const rows = G[S.cls]; S.size = pickSize(rows, S.size);
      const r = rows.find(x => x[0] === S.size), [, , d1, d2, d3, d4] = r;
      ctrl.replaceChildren(chipRow('Class', CLS.filter(c => G[c]).map(c => [c, c]), S.cls, v => { S.cls = v; render(); swap(box); }),
        chipRow('Size', rows.map(x => [x[0], iso(nps(x[0]))]), S.size, v => { S.size = v; render(); }));
      const R = d4 / 2, FR = Math.max(...rows.map(x => x[5])) / 2, sv = svgEl(`${-FR * 1.06} ${-FR * 1.06} ${FR * 2.12} ${FR * 2.12}`, 'dx-face');
      let h = rows.map(x => `<circle data-s="${x[0]}" r="${x[5] / 2}" class="dx-rng${x[0] === S.size ? ' is-on' : ''}"/>`).join('') + `<defs><radialGradient id="dxg" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#eef1f6"/><stop offset=".55" stop-color="#b9c2cf"/><stop offset="1" stop-color="#6b778a"/></radialGradient></defs>`;
      h += `<circle r="${R}" class="dx-body-c" style="fill:url(#dxg)"/>`;
      const n = 16; for (let i = 0; i <= n; i++) { const rr = d2 / 2 + (d3 - d2) / 2 * i / n; h += `<circle r="${rr}" class="${i % 2 ? 'dx-wind' : 'dx-fill'}"/>`; }
      if (d1) h += `<circle r="${d2 / 2}" class="dx-inner" style="stroke-width:${(d2 - d1) / 2}px" transform="scale(1)"/>`;
      h += `<circle r="${(d1 || d2) / 2}" class="dx-bore"/>`;
      sv.innerHTML = h;
      // inner ring drawn as a thick stroke centred between d1 and d2
      if (d1) sv.querySelector('.dx-inner').setAttribute('r', (d1 + d2) / 4);
      const read = el('div', 'dx-read'); read.append(el('b', null, iso('NPS ' + nps(r[0]))), el('small', null, T('Class') + ' ' + S.cls + ' · ' + T('Spiral wound')));
      stage.replaceChildren(sv, read, el('span', 'dx-od', iso('d4 ' + len(S, d4))), scaleNote(T('Drawn to scale') + ' · ' + T('frame') + ' ' + iso(f1(FR * 2) + ' mm')));
      rangePick(sv, rows.map(x => x[0]), (k, px, py) => Math.hypot(px, py) - rows.find(x => x[0] === k)[5] / 2,
        read, k => [iso('NPS ' + nps(k)), iso('d4 ' + len(S, rows.find(x => x[0] === k)[5]))], k => { S.size = k; render(); });
      const legend = el('div', 'dx-legend');
      [['dx-k-c', 'Centering ring'], ['dx-k-w', 'Winding and filler'], ['dx-k-i', 'Inner ring']].forEach(([k, t]) => { if (k === 'dx-k-i' && !d1) return; const s2 = el('span'); s2.append(el('i', k), document.createTextNode(T(t))); legend.append(s2); });
      info.replaceChildren(head('Dimensions', S, render), vals([['Inner ring ID d1', d1 ? len(S, d1) : null], ['Winding ID d2', len(S, d2)], ['Winding OD d3', len(S, d3)], ['Centering ring OD d4', len(S, d4)]]), legend,
        addBtn('Add this gasket to my enquiry', 'Spiral wound gasket · NPS ' + r[0] + ' · Class ' + S.cls + ' · ASME B16.20 for B16.5 RF flanges · ' + T('winding, filler and ring materials to confirm')),
        el('p', 'dx-note', T('Spiral wound gaskets to ASME B16.20 for ASME B16.5 raised-face flanges. Winding, filler and ring materials are confirmed on your quotation.')));
    };
    render();
  });

  /* ---------- Line blinds (ASME B16.48) ---------- */
  const PARTS = [['fig8', 'Figure-8'], ['paddle', 'Paddle blank'], ['spacer', 'Paddle spacer']];
  $$('.dx-blind').forEach(host => {
    const BL = D.blinds; if (!BL) return;
    const S = {face: 'rf', cls: '150', size: '4', part: 'fig8', unit: 'mm'};
    const {box, ctrl, stage, info} = shell(host);
    const CLS = ['150', '300', '600', '900', '1500', '2500'];
    const render = () => {
      const T2 = BL[S.face];
      if (!T2[S.cls]) S.cls = CLS.find(c => T2[c]);
      const rows = T2[S.cls]; S.size = pickSize(rows, S.size);
      const r = rows.find(x => x[0] === S.size), rtj = S.face === 'rtj';
      // Normalise: A, B, C, t, web, handle reach from centre, handle width, ring, P, hole
      const nv = r => rtj ? {ring: r[2], P: r[3], A: r[4], B: r[5], t: r[6], C: r[7], reach: r[4] / 2 + r[8], L: r[8], hw: r[9], web: r[10], hole: r[11]}
        : {A: r[2], B: r[3], C: r[4], t: r[5], web: r[6], reach: r[7], hw: r[8]};
      const v = nv(r), all = rows.map(x => [x[0], nv(x)]);
      ctrl.replaceChildren(
        chipRow('Facing', [['rf', T('Raised face')], ['rtj', T('Ring joint')]], S.face, x => { S.face = x; render(); swap(box); }),
        chipRow('Part', PARTS.map(([k, t]) => [k, T(t)]), S.part, x => { S.part = x; render(); swap(box); }),
        chipRow('Class', CLS.map(c => [c, c]), S.cls, x => { S.cls = x; render(); swap(box); }, c => !T2[c]),
        chipRow('Size', rows.map(x => [x[0], iso(nps(x[0]))]), S.size, x => { S.size = x; render(); }));
      // Fixed frame: the largest part of this facing, class and type; every size outlined behind.
      const mA = Math.max(...all.map(x => x[1].A)) / 2, fs = mA * 2 * .07, a = v.A / 2;
      let vb, h = `<defs><radialGradient id="dxb" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#eef1f6"/><stop offset=".55" stop-color="#b9c2cf"/><stop offset="1" stop-color="#6b778a"/></radialGradient></defs>`;
      const disc = (cx, open) => `<circle cx="${cx}" r="${a}" class="dx-body-c" style="fill:url(#dxb)"/>` + (rtj ? `<circle cx="${cx}" r="${v.P / 2}" class="dx-groove"/>` : '') + (open ? `<circle cx="${cx}" r="${v.B / 2}" class="dx-bore"/>` : '');
      let dist;
      if (S.part === 'fig8') {
        const mC = Math.max(...all.map(x => x[1].C)) / 2, c = v.C / 2, m = mA * .25;
        vb = [-mC - mA - m, -mA - m - fs * 2, 2 * (mC + mA + m), 2 * mA + 2 * m + fs * 4];
        h += all.map(([k, x]) => `<g data-s="${k}" class="dx-rng${k === S.size ? ' is-on' : ''}"><circle cx="${-x.C / 2}" r="${x.A / 2}"/><circle cx="${x.C / 2}" r="${x.A / 2}"/></g>`).join('');
        h += `<rect x="${-c}" y="${-v.web / 2}" width="${v.C}" height="${v.web}" class="dx-body-c" style="fill:url(#dxb)"/>` + disc(-c, false) + disc(c, true);
        if (v.hole) h += `<circle r="${v.hole / 2}" class="dx-hole"/>`;
        h += dimLine(-c, c, a + fs * 2, 'C', fs);
        dist = (k, px, py) => { const x = all.find(y => y[0] === k)[1]; return Math.hypot(Math.abs(px) - x.C / 2, py) - x.A / 2; };
      } else {
        const mR = Math.max(...all.map(x => x[1].reach)), m = mA * .25;
        vb = [-mA - m, -mR - m, 2 * (mA + m), mR + mA + 2 * m + fs * 3];
        h += all.map(([k, x]) => `<circle data-s="${k}" r="${x.A / 2}" class="dx-rng${k === S.size ? ' is-on' : ''}"/>`).join('');
        h += `<rect x="${-v.hw / 2}" y="${-v.reach}" width="${v.hw}" height="${v.reach}" rx="${v.hw * .2}" class="dx-body-c" style="fill:url(#dxb)"/>` + disc(0, S.part === 'spacer');
        h += `<circle cy="${-v.reach + v.hw * .5}" r="${v.hw * .22}" class="dx-hole"/>`;
        h += dimLine(-a, a, a + fs * 2, 'A', fs);
        dist = (k, px, py) => Math.hypot(px, py) - all.find(y => y[0] === k)[1].A / 2;
      }
      const sv = svgEl(vb.join(' '), 'dx-face'); sv.innerHTML = h;
      const partName = T(PARTS.find(p => p[0] === S.part)[1]);
      const read = el('div', 'dx-read'); read.append(el('b', null, iso('NPS ' + nps(r[0]))), el('small', null, partName + ' · ' + T('Class') + ' ' + S.cls + (rtj ? ' · ' + v.ring : '')));
      stage.replaceChildren(sv, read, el('span', 'dx-od', iso('t ' + len(S, v.t))), scaleNote(T('Drawn to scale') + ' · ' + T('frame') + ' ' + iso(f1(vb[2]) + ' mm')));
      rangePick(sv, all.map(x => x[0]), dist, read, k => { const x = all.find(y => y[0] === k)[1]; return [iso('NPS ' + nps(k)), iso('A ' + len(S, x.A) + ' · t ' + len(S, x.t))]; }, k => { S.size = k; render(); });
      const L = x => len(S, x), list = [['Outside diameter A', L(v.A)]];
      if (S.part !== 'paddle') list.push(['Bore B', L(v.B)]);
      list.push(['Thickness t', L(v.t)]);
      if (S.part === 'fig8') list.push(['Centre-to-centre C', L(v.C)], ['Web width', L(v.web)]);
      else list.push([rtj ? 'Handle length beyond OD' : 'Centre to handle end', L(rtj ? v.L : v.reach)], ['Handle width', L(v.hw)]);
      if (rtj) { list.unshift(['Ring number', v.ring]); list.push(['Groove pitch diameter P', L(v.P)]); if (S.part === 'fig8' && v.hole) list.push(['Bolt hole dia.', L(v.hole)]); }
      info.replaceChildren(head('Dimensions', S, render), vals(list),
        addBtn('Add this blind to my enquiry', PARTS.find(p => p[0] === S.part)[1] + ' · NPS ' + r[0] + ' · Class ' + S.cls + ' · ' + (rtj ? 'RTJ ' + v.ring : 'Raised face') + ' · ASME B16.48 · t ' + f1(v.t) + ' mm · ' + T('material to confirm')),
        el('p', 'dx-note', T(rtj ? 'Ring-joint values for female (grooved) faces to ASME B16.48. We confirm them against your drawing on quotation.' : 'Nominal dimensions to ASME B16.48. Final dimensions follow the approved drawing on your order.')));
    };
    render();
  });

  /* ---------- Socket weld fittings (ASME B16.11) and NPT threads (ASME B1.20.1) ---------- */
  $$('.dx-sw').forEach(host => {
    const SW = D.sw; if (!SW) return;
    const S = {cls: '3000', size: '1', unit: 'mm'};
    const {box, ctrl, stage, info} = shell(host);
    const IN = (S2, inch) => S2.unit === 'mm' ? f2(inch * 25.4) + ' mm' : String(inch) + ' in';
    const render = () => {
      const rows = SW[S.cls]; S.size = pickSize(rows, S.size);
      const r = rows.find(x => x[0] === S.size), [, , bmin, bmax, J, A, C] = r;
      const t = (D.npt || []).find(x => x[0] === S.size);
      ctrl.replaceChildren(chipRow('Class', Object.keys(SW).map(c => [c, c]), S.cls, v => { S.cls = v; render(); swap(box); }),
        chipRow('Size', rows.map(x => [x[0], iso(nps(x[0]))]), S.size, v => { S.size = v; render(); }));
      // 90° elbow in section: a labelled diagram (fixed proportions), values on the right.
      const Dd = 1, o = .78, d = .62, Aq = 1.3, Jq = .6, end = Aq + Jq, fs = .13;
      const sv = svgEl(`${-o - end * .35} ${-o - end * .35} ${end + o + end * .7} ${end + o + end * .7}`, 'dx-face');
      sv.innerHTML = `<defs><linearGradient id="dxs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef1f6"/><stop offset=".55" stop-color="#b9c2cf"/><stop offset="1" stop-color="#6b778a"/></linearGradient></defs>`
        + `<path d="M${-o},${-o}H${end}V${o}H${o}V${end}H${-o}Z" class="dx-body-c" style="fill:url(#dxs)"/>`
        + `<path d="M${-d / 2},${-d / 2}H${Aq}V${d / 2}H${d / 2}V${Aq}H${-d / 2}Z" class="dx-bore"/>`
        + `<rect x="${Aq}" y="${-Dd / 2}" width="${Jq}" height="${Dd}" class="dx-sock"/><rect x="${-Dd / 2}" y="${Aq}" width="${Dd}" height="${Jq}" class="dx-sock"/>`
        + `<line x1="${-o - end * .2}" y1="0" x2="${end + end * .15}" y2="0" class="dx-cl"/><line x1="0" y1="${-o - end * .2}" x2="0" y2="${end + end * .15}" class="dx-cl"/>`
        + dimLine(0, Aq, -o - fs * 1.6, 'A', fs) + dimLine(Aq, end, -o - fs * 1.6, 'J', fs) + `<rect x="${Aq + .07}" y="${-Dd * .47}" width="${Jq - .07 + end * .3}" height="${Dd * .94}" class="dx-pipe-in"/>`;
      const read = el('div', 'dx-read'); read.append(el('b', null, iso('NPS ' + nps(r[0]))), el('small', null, T('Class') + ' ' + S.cls + ' · ' + T('90° elbow, schematic')));
      stage.replaceChildren(sv, read, el('span', 'dx-od', iso('A ' + IN(S, A))));
      const blocks = [head('Socket weld', S, render), vals([['Socket bore', S.unit === 'mm' ? f2(bmin * 25.4) + '–' + f2(bmax * 25.4) + ' mm' : bmin + '–' + bmax + ' in'], ['Socket depth J, min.', IN(S, J)], ['90° elbow, tee, cross A', IN(S, A)], ['45° elbow C', IN(S, C)]])];
      if (t) { const h2 = el('div', 'dx-info-h'); h2.append(el('h3', null, T('Threaded (NPT)'))); blocks.push(h2, vals([['Threads per inch', String(t[2])], ['Hand-tight engagement L1', IN(S, t[3])], ['Effective thread length L2', IN(S, t[4])]])); }
      info.replaceChildren(...blocks,
        addBtn('Add this fitting to my enquiry', 'Forged fitting · NPS ' + r[0] + ' · Class ' + S.cls + ' · ASME B16.11 socket weld' + (t ? ' or NPT' : '') + ' · ' + T('fitting type and material to confirm')),
        el('p', 'dx-note', T('Nominal dimensions to ASME B16.11 and ASME B1.20.1. Final dimensions follow the approved drawing on your order.')));
    };
    render();
  });
})();
