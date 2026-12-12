/* Catalogue experience, driven by catalogue-data.js:
   - Size gauge (#sizes): every diameter or thickness for a grade, drawn to scale.
   - Grade finder (.cx-find): resolves any name a grade goes by (UNS, EN, ASTM F, trade).
   - Documents and tests on the enquiry form, added to the specification line.
   - Flange types, plate grades, plate services and exchanger tube types. */
(() => {
  const C = window.CATALOGUE; if (!C) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const T = s => (window.tr ? window.tr(s) : s);
  const AR = document.documentElement.lang === 'ar';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const iso = s => AR ? '⁦' + s + '⁩' : s;
  const num = n => String(n);
  const norm = s => String(s).toLowerCase().replace(/^(uns|astm|en|alloy|inconel|incoloy|aisi|wn|w\.?nr\.?)\s*/g, '').replace(/[\s.\-–_/®]/g, '');
  const byId = id => C.grades.find(g => g.id === id);
  const config = $('.config');
  const params = new URLSearchParams(location.search);

  /* Every name a grade goes by, longest first so "S32760" beats "S3". */
  const names = C.grades.flatMap(g => [g.uns, g.en, g.din, g.astm, g.name, ...g.alias].filter(Boolean)
    .flatMap(n => n.split(' / ')).map(n => [norm(n), g])).filter(([n]) => n).sort((a, b) => b[0].length - a[0].length);
  const resolve = q => {
    const k = norm(q); if (!k) return null;
    return (names.find(([n]) => n === k) || names.find(([n]) => n.startsWith(k) && k.length >= 3) || names.find(([n]) => k.length >= 4 && n.includes(k)) || [])[1] || null;
  };
  const passport = g => [['UNS', g.uns], ['EN', g.en], ['DIN', g.din], ['ASTM', g.astm]].filter(([, v]) => v);

  /* Put a line into the enquiry form and take the reader there. */
  const toEnquiry = (text, family) => {
    if (!config) return;
    const type = config.querySelector('#type');
    if (type && family && Array.from(type.options).some(o => o.value === family)) {
      type.value = family;
      config.dataset.fromFinder = family; config.elements.note.dataset.lastType=family;
    }
    config.elements.note.value = text;
    syncReq();
    config.scrollIntoView({block: 'center', behavior: reduced ? 'auto' : 'smooth'});
    config.elements.quantity.focus({preventScroll: true});
    config.classList.remove('cx-flash'); void config.offsetWidth; config.classList.add('cx-flash');
  };
  config?.querySelector('#type')?.addEventListener('change', e => {
    if (!config.dataset.fromFinder || config.dataset.fromFinder === e.target.value) return;
    delete config.dataset.fromFinder;
    const field=config.elements.note;
    const previous=field.value;
    field.value=''; syncReq();
    const message=config.querySelector('.added-message');
    if (message) {
      message.replaceChildren(document.createTextNode(T('Type changed. Please check the specification.')+' '));
      const undo=el('button','textlink',T('Restore selection'));
      undo.type='button';
      const prior=field.dataset.lastType;
      undo.onclick=()=>{e.target.value=prior;config.dataset.fromFinder=prior;field.value=previous;syncReq();message.replaceChildren();};
      message.append(undo);
    }
  });
  window.cxToEnquiry = toEnquiry;

  /* ---------- Size gauge ---------- */
  const host = $('#sizes');
  if (host) {
    const form = host.dataset.form === 'plates' ? 'plates' : 'bars';
    const bars = form === 'bars';
    const list = C.grades.filter(g => bars ? (g.bars.length || g.id === 'n09925') : g.plates.length);
    const bands = bars ? [[0, 50], [50, 100], [100, 200], [200, 300], [300, 1e9]] : [[0, 10], [10, 25], [25, 50], [50, 1e9]];
    // A grade in the link (?grade=) or a grade the reader searched for (?match=) opens first.
    const asked = byId(params.get('grade')) || (params.get('match') || '').split(/[\s,]+/).map(resolve).find(Boolean);
    let grade = asked && list.includes(asked) ? asked : list[0];
    let size = null, hover = null;

    const shell = el('div', 'cx-gauge');
    // Grade finder + rail
    const top = el('div', 'cx-top');
    const find = el('label', 'cx-search');
    find.append(el('span', null, T('Find a grade')));
    const input = el('input'); input.type = 'search'; input.autocomplete = 'off'; input.spellcheck = false;
    input.placeholder = T(bars ? 'S32760, 1.4501, F55, 625…' : 'S31803, 1.4462, 904L…');
    find.append(input);
    const said = el('p', 'cx-said'); said.setAttribute('role', 'status');
    const rail = el('div', 'cx-rail'); rail.setAttribute('role', 'group'); rail.setAttribute('aria-label', T('Grades'));
    list.forEach(g => {
      const b = el('button', 'cx-g'); b.type = 'button'; b.dataset.id = g.id;
      b.append(el('small', null, T(g.family)), el('b', null, iso(g.uns.split(' / ')[0])), el('span', null, T(g.name)));
      b.onclick = () => setGrade(g, true);
      rail.append(b);
    });
    top.append(find, said, rail);

    // Drawing
    const stage = el('div', 'cx-stage');
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', bars ? '-320 -320 640 640' : '-6 -4 112 112');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<defs><radialGradient id="cxm" cx="38%" cy="34%" r="75%"><stop offset="0" stop-color="#f4f1ea"/><stop offset=".45" stop-color="#b9c2cf"/><stop offset="1" stop-color="#5c6779"/></radialGradient>'
      + '<linearGradient id="cxp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7ebf1"/><stop offset="1" stop-color="#8d98aa"/></linearGradient></defs>';
    const ghosts = document.createElementNS(NS, 'g'); ghosts.setAttribute('class', 'cx-ghosts');
    const pick = document.createElementNS(NS, 'g'); pick.setAttribute('class', 'cx-pick');
    const ruler = document.createElementNS(NS, 'g'); ruler.setAttribute('class', 'cx-ruler');
    svg.append(ruler, ghosts, pick);
    if (bars) {
      let r = '';
      for (let mm = 0; mm <= 600; mm += 50) { const x = mm - 300; r += `<line x1="${x}" y1="306" x2="${x}" y2="${mm % 100 ? 311 : 316}"/>`; }
      r += '<line x1="-300" y1="306" x2="300" y2="306"/><line x1="0" y1="-300" x2="0" y2="300" class="cx-axis"/><line x1="-300" y1="0" x2="300" y2="0" class="cx-axis"/>';
      ruler.innerHTML = r;
    } else {
      let r = '';
      for (let mm = 0; mm <= 100; mm += 10) r += `<line x1="-4" y1="${100 - mm}" x2="${mm % 50 ? -2 : -5}" y2="${100 - mm}"/>`;
      ruler.innerHTML = r + '<line x1="-2" y1="0" x2="-2" y2="100"/><line x1="0" y1="100" x2="100" y2="100"/>';
    }
    const readout = el('div', 'cx-read');
    const big = el('b'), sub = el('small');
    readout.append(big, sub);
    const scale = el('span', 'cx-scale', bars ? T('Drawn to scale · frame 600 mm') : T('Drawn to scale · frame 100 mm'));
    stage.append(svg, readout, scale);
    const model=bars&&window.engineeringViewer?engineeringViewer(stage,'bar'):null;
    const length=el('input');
    length.type='number';length.min='1';length.step='1';length.placeholder='mm';
    const cut=el('label','eng-cut',T('Cut length (mm)'));
    const volume=el('small');
    cut.append(length,volume);

    // Card + chips
    const side = el('div', 'cx-side');
    const card = el('div', 'cx-card');
    const chips = el('div', 'cx-chips');
    const use = el('button', 'button cx-use'); use.type = 'button';
    const note = el('p', 'cx-note');
    side.append(card, chips, use, note);
    if(model)side.insertBefore(cut,use);
    length.oninput=()=>draw();

    const body = el('div', 'cx-body'); body.append(stage, side);
    shell.append(top, body);
    host.querySelector('.cx-mount').append(shell);

    const sizes = () => grade[form];
    const label = n => bars ? 'Ø ' + num(n) + ' mm' : num(n) + ' mm';
    const line = () => {
      const tag = 'UNS ' + grade.uns.split(' / ')[0] + (grade.astm && /^F\d/.test(grade.astm) ? ' (' + grade.astm.split(' / ')[0] + ')' : '') + (grade.en ? ' · ' + grade.en : '');
      return size == null ? (bars ? 'Round bar · ' : 'Plate · ') + tag + ' · ' + T(bars ? 'diameter to confirm' : 'thickness to confirm')
        : (bars ? 'Round bar Ø ' + num(size) + ' mm · ' : 'Plate ' + num(size) + ' mm thick · ') + tag;
    };

    const draw = () => {
      const s = sizes();
      if (bars) {
        ghosts.innerHTML = s.map(d => `<circle r="${d / 2}" class="${d === hover ? 'is-hover' : ''}"/>`).join('');
        if (size != null) {
          const r = size / 2;
          pick.innerHTML = `<circle r="${r}" class="cx-face"/><circle r="${Math.max(r - 1.5, .5)}" class="cx-rim"/>`
            + `<line x1="${-r}" y1="${-r - 14}" x2="${r}" y2="${-r - 14}" class="cx-dim"/><line x1="${-r}" y1="${-r - 20}" x2="${-r}" y2="${-r - 8}" class="cx-dim"/><line x1="${r}" y1="${-r - 20}" x2="${r}" y2="${-r - 8}" class="cx-dim"/>`;
        } else pick.innerHTML = '';
      } else {
        const w = 100 / Math.max(s.length, 1);
        ghosts.innerHTML = s.map((t, i) => `<rect x="${i * w + w * .08}" y="${100 - t}" width="${w * .84}" height="${t}" class="${t === hover ? 'is-hover' : ''}${t === size ? ' is-on' : ''}"/>`).join('');
        pick.innerHTML = size != null ? (() => { const i = s.indexOf(size); return `<line x1="0" y1="${100 - size}" x2="100" y2="${100 - size}" class="cx-dim"/><rect x="${i * w + w * .08}" y="${100 - size}" width="${w * .84}" height="${size}" class="cx-face"/>`; })() : '';
      }
      const show = hover ?? size;
      if(model){
        const mm=length.valueAsNumber,valid=length.value&&length.validity.valid;
        const ratio=valid&&show?Math.min(6,mm/show):3;
        const radius=.98/Math.sqrt(1+ratio*ratio);
        model.update({od:show,inner:0,radius,half:radius*ratio,measure:show?'Ø '+show+' mm':''},{type:'bar'});
        volume.textContent=valid&&show?T('Volume')+' · '+(Math.PI*show*show*mm/4000).toLocaleString('en-US',{maximumFractionDigits:1})+' cm³':'';
      }
      big.textContent = show != null ? iso(label(show)) : (s.length ? iso((bars ? 'Ø ' : '') + num(s[0]) + '–' + num(s[s.length - 1]) + ' mm') : T('On enquiry'));
      sub.textContent = show != null ? T(grade.name) : (s.length ? s.length + ' ' + T(bars ? 'diameters' : 'thicknesses') : T(bars ? 'Diameters on enquiry' : 'Thicknesses on enquiry'));
    };

    const renderCard = () => {
      card.replaceChildren();
      const h = el('div', 'cx-card-h');
      h.append(el('small', null, T(grade.family)), el('h3', null, T(grade.name)));
      const dl = el('dl', 'cx-pass');
      passport(grade).forEach(([k, v]) => { const d = el('div'); d.append(el('dt', null, k), el('dd', null, iso(v))); dl.append(d); });
      card.append(h, dl, el('p', 'cx-use-for', T(grade.use)));
      const other = bars ? grade.plates : grade.bars;
      if (other.length) {
        const a = el('a', 'cx-cross'); a.href = (bars ? 'steel.html' : 'bars.html') + '?grade=' + grade.id + (AR ? '&lang=ar' : '') + '#sizes';
        a.textContent = T(bars ? 'Also as plate' : 'Also as round bar') + ' · ' + iso((bars ? '' : 'Ø ') + num(other[0]) + '–' + num(other[other.length - 1]) + ' mm');
        card.append(a);
      }
    };

    const renderChips = () => {
      chips.replaceChildren();
      const s = sizes();
      if (!s.length) { chips.append(el('p', 'cx-empty', T(bars ? 'Tell us the diameter and length you need. We quote every size to order.' : 'Tell us the thickness and plate size you need.'))); return; }
      bands.forEach(([a, b]) => {
        const inBand = s.filter(x => x >= a && x < b); if (!inBand.length) return;
        const g = el('div', 'cx-band');
        g.append(el('span', 'cx-band-h', iso((bars ? 'Ø ' : '') + (b > 1e8 ? num(a) + '+' : num(a) + '–' + num(b)) + ' mm')));
        const row = el('div', 'cx-row');
        inBand.forEach(x => {
          const c = el('button', 'cx-s', num(x)); c.type = 'button'; c.dataset.v = x;
          c.setAttribute('aria-label', label(x)); c.setAttribute('aria-pressed', String(x === size));
          c.onclick = () => setSize(x === size ? null : x);
          c.onpointerenter = () => { hover = x; draw(); };
          c.onpointerleave = () => { hover = null; draw(); };
          c.onfocus = c.onpointerenter; c.onblur = c.onpointerleave;
          row.append(c);
        });
        g.append(row); chips.append(g);
      });
    };

    const renderUse = () => {
      use.textContent = size != null ? T('Add') + ' ' + iso(label(size)) + ' ' + T('to my enquiry') : T('Add this grade to my enquiry');
      note.textContent = T('Lengths, cut pieces and tolerances are confirmed on your quotation.');
    };

    const setSize = v => {
      size = v;
      $$('.cx-s', chips).forEach(c => c.setAttribute('aria-pressed', String(Number(c.dataset.v) === size)));
      draw(); renderUse(); url();
    };
    const setGrade = (g, user) => {
      if (grade !== g) size = null;
      if(model&&size==null&&g.bars.length)size=g.bars[Math.floor(g.bars.length/2)];
      grade = g;
      $$('.cx-g', rail).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === g.id)));
      if (user) $(`.cx-g[data-id="${g.id}"]`, rail)?.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: reduced ? 'auto' : 'smooth'});
      renderCard(); renderChips(); draw(); renderUse(); url();
      if (!reduced) { shell.classList.remove('cx-swap'); void shell.offsetWidth; shell.classList.add('cx-swap'); }
    };
    const url = () => {
      const u = new URL(location.href); u.searchParams.set('grade', grade.id);
      size != null ? u.searchParams.set('size', size) : u.searchParams.delete('size');
      history.replaceState(null, '', u);
    };

    use.onclick = () => {
      if(model&&!length.reportValidity())return;
      toEnquiry(line()+(model&&length.value?' · L '+length.value+' mm':''));
    };
    input.addEventListener('input', () => {
      const v = input.value.trim(); if (!v) { said.textContent = ''; return; }
      const g = resolve(v);
      if (g && list.includes(g)) { said.textContent = iso(v) + ' → ' + T(g.name) + ' · UNS ' + g.uns; setGrade(g, true); }
      else if (g) { said.textContent = iso(v) + ' → ' + T(g.name) + '. ' + T(bars ? 'Sizes for this grade are on the plates page.' : 'Sizes for this grade are on the round bars page.'); }
      else said.textContent = T('No grade matches yet. Send it in your enquiry and we will confirm.');
    });

    // Pick by pointing at the drawing: nearest ring (bars) or step (plates).
    const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
    const nearest = e => {
      const s = sizes(); if (!s.length) return null;
      const p = pt(e);
      if (bars) { const d = Math.hypot(p.x, p.y) * 2; return s.reduce((a, b) => Math.abs(b - d) < Math.abs(a - d) ? b : a); }
      const i = Math.floor(p.x / (100 / s.length)); return s[Math.min(Math.max(i, 0), s.length - 1)];
    };
    svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { hover = nearest(e); draw(); } });
    svg.addEventListener('pointerleave', () => { hover = null; draw(); });
    svg.addEventListener('click', e => { const v = nearest(e); if (v != null) setSize(v); });

    setGrade(grade);
    const want = Number(params.get('size'));
    if (want && sizes().includes(want)) setSize(want);
  }

  /* ---------- Grade finder (product pages without a gauge) ---------- */
  $$('.cx-find').forEach(box => {
    const input = el('input'); input.type = 'search'; input.autocomplete = 'off'; input.spellcheck = false;
    input.placeholder = T('Try S31803, 1.4462, F51 or 2205');
    input.setAttribute('aria-label', T('Grade name or number'));
    const out = el('div', 'cx-out'); out.setAttribute('aria-live', 'polite');
    const quick = el('div', 'cx-quick');
    C.grades.forEach(g => { const b = el('button', null, iso(g.uns.split(' / ')[0])); b.type = 'button'; b.onclick = () => { input.value = g.uns.split(' / ')[0]; show(g); }; quick.append(b); });
    const show = g => {
      out.replaceChildren();
      $$('button', quick).forEach(b => b.setAttribute('aria-pressed', String(!!g && b.textContent.replace(/[⁦⁩]/g, '') === g.uns.split(' / ')[0])));
      if (!g) { if (input.value.trim()) out.append(el('p', 'cx-miss', T('No grade matches yet. Send it in your enquiry and we will confirm.'))); return; }
      const c = el('article', 'cx-result');
      const h = el('div', 'cx-card-h'); h.append(el('small', null, T(g.family)), el('h3', null, T(g.name)));
      const dl = el('dl', 'cx-pass');
      passport(g).forEach(([k, v]) => { const d = el('div'); d.append(el('dt', null, k), el('dd', null, iso(v))); dl.append(d); });
      const forms = el('div', 'cx-forms');
      const link = (href, text) => { const a = el('a', null, text); a.href = href + (href.includes('?') ? '&' : '?') + 'grade=' + g.id + (AR ? '&lang=ar' : '') + '#sizes'; forms.append(a); };
      if (g.bars.length) link('bars.html', T('Round bar') + ' · ' + iso('Ø ' + g.bars[0] + '–' + g.bars[g.bars.length - 1] + ' mm') + ' · ' + g.bars.length + ' ' + T('diameters'));
      if (g.plates.length) link('steel.html', T('Plate') + ' · ' + iso(g.plates[0] + '–' + g.plates[g.plates.length - 1] + ' mm') + ' · ' + g.plates.length + ' ' + T('thicknesses'));
      if (!g.bars.length && !g.plates.length) link('bars.html', T('Round bar') + ' · ' + T('sizes on enquiry'));
      const add = el('button', 'cx-add', T('Add this grade to my enquiry')); add.type = 'button';
      add.onclick = () => toEnquiry('UNS ' + g.uns + (g.en ? ' · ' + g.en : '') + ' · ' + T('size to confirm'));
      c.append(h, dl, el('p', 'cx-use-for', T(g.use)), forms);
      if (config) c.append(add);
      out.append(c);
    };
    input.addEventListener('input', () => show(resolve(input.value)));
    const field = el('label', 'cx-search'); field.append(el('span', null, T('Grade name or number')), input);
    box.append(field, quick, out);
  });

  /* ---------- Documents and tests on the enquiry ---------- */
  const REQ = T('Requires');
  let syncReq = () => {};
  if (config && document.body.dataset.req !== 'off' && $('#sizes, .cx-find, .cx-types, .cx-tubes')) {
    const box = el('fieldset', 'cx-req');
    box.append(el('legend', null, T('Documents and tests')));
    const make = (items, cls) => { const r = el('div', 'cx-req-row ' + cls); items.forEach(x => { const b = el('button', null, T(x)); b.type = 'button'; b.dataset.v = x; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); syncReq(); }; r.append(b); }); return r; };
    box.append(make(C.docs, 'is-docs'), make(C.tests, 'is-tests'));
    config.elements.note.closest('label').after(box);
    const strip = new RegExp('\\s*\\|\\s*(Requires|' + REQ.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '):.*$');
    syncReq = () => {
      const on = $$('button[aria-pressed="true"]', box).map(b => T(b.dataset.v));
      const base = config.elements.note.value.replace(strip, '');
      config.elements.note.value = base + (on.length ? ' | ' + REQ + ': ' + on.join(', ') : '');
    };
  }

  /* ---------- Flange types ---------- */
  $$('.cx-types').forEach(box => {
    const grid = el('div', 'cx-tgrid');
    C.flangeTypes.forEach(([name, std], i) => {
      const b = el('button', 'cx-t'); b.type = 'button';
      b.append(el('span', 'cx-t-n', String(i + 1).padStart(2, '0')), el('b', null, T(name)), el('small', null, iso(std.split(' · ').map(T).join(' · '))));
      b.onclick = () => toEnquiry(name + ' flange · ' + std.split(' · ')[0] + ' · ' + T('size, class and grade to confirm'), Array.from(config.querySelector('#type').options).find(o=>o.value.toLowerCase()===name.toLowerCase())?.value || 'Special');
      grid.append(b);
    });
    const std = el('p', 'cx-stds');
    std.append(el('span', null, T('Standards')));
    C.flangeStandards.forEach(s => std.append(el('i', null, s)));
    box.append(grid, std);
  });

  /* ---------- Plate grades and services ---------- */
  $$('.cx-plate-grades').forEach(box => {
    const t = el('div', 'cx-pg');
    C.plateGrades.forEach(([fam, base, more]) => {
      const r = el('div'); r.append(el('small', null, T(fam)), el('b', null, base), el('span', null, more));
      const b = el('button', 'cx-pg-add', T('Select')); b.type = 'button'; b.onclick = () => toEnquiry('Plate · ' + fam + ' · ' + base + ' / ' + more + ' · ' + T('grade and thickness to confirm'));
      r.append(b); t.append(r);
    });
    box.append(t);
  });
  $$('.cx-services').forEach(box => {
    const g = el('div', 'cx-sv');
    C.services.forEach(([h, p], i) => { const c = el('div'); c.append(el('span', null, String(i + 1).padStart(2, '0')), el('h3', null, T(h)), el('p', null, T(p))); g.append(c); });
    box.append(g);
  });

  /* ---------- Exchanger tube types ---------- */
  const tubeArt = {
    u: '<path d="M8 18h70a14 14 0 0 1 0 28H8" /><path d="M8 26h70a6 6 0 0 1 0 12H8" class="t2"/>',
    high: '<rect x="6" y="28" width="88" height="8" rx="2"/>' + Array.from({length: 15}, (_, i) => `<line x1="${10 + i * 5.6}" y1="12" x2="${10 + i * 5.6}" y2="52"/>`).join(''),
    low: '<rect x="6" y="26" width="88" height="12" rx="2"/>' + Array.from({length: 28}, (_, i) => `<line x1="${8 + i * 3.1}" y1="21" x2="${8 + i * 3.1}" y2="43"/>`).join(''),
  };
  $$('.cx-tubes').forEach(box => {
    const g = el('div', 'cx-tb');
    C.tubeTypes.forEach(([h, p, k]) => {
      const b = el('button', 'cx-tube'); b.type = 'button';
      b.innerHTML = `<svg viewBox="0 0 100 64" aria-hidden="true">${tubeArt[k]}</svg>`;
      b.append(el('b', null, T(h)), el('span', null, T(p)));
      b.onclick = () => toEnquiry(h + ' · ' + T('OD, wall, length and material to confirm'));
      g.append(b);
    });
    box.append(g);
  });
})();
