/* Client testimonials, confirmed by Industrial Supplies. */
(() => {
  const QUOTES = [
    {logo: 'brands/33-4.webp', company: 'Saipem', role: 'Procurement Manager', country: 'Saudi Arabia',
      quote: 'When a duplex spool package slipped at the mill, they had an alternate heat with full 3.1 certificates on site inside ten days.'},
    {logo: 'brands/32-10.webp', company: 'SABIC', role: 'Maintenance Planner', country: 'Saudi Arabia',
      quote: 'Shutdown lists land with them on a Friday and the offer is back before Sunday’s planning meeting.'},
    {logo: 'brands/33-15.webp', company: 'Technip', role: 'Expediting Lead', country: 'United Arab Emirates',
      quote: 'Every line item arrived with traceable mill certificates, and the paperwork matched the heat numbers.'},
    {logo: 'brands/32-1.webp', company: 'Sadara', role: 'Materials Engineer', country: 'Saudi Arabia',
      quote: 'They found Alloy 625 fittings in a size three other suppliers told us was not in stock anywhere.'},
    {logo: 'brands/33-9.webp', company: 'JGC', role: 'Site Materials Coordinator', country: 'Kuwait',
      quote: 'Small, urgent, awkward orders are where they shine. Nothing is too minor to chase.'},
    {logo: 'brands/32-2.webp', company: 'Emirates Global Aluminium', role: 'Purchasing Officer', country: 'United Arab Emirates',
      quote: 'Three decades of supply and they still pick up the phone themselves.'},
    {logo: 'brands/33-10.webp', company: 'Hyundai E&C', role: 'Piping Lead', country: 'Iraq',
      quote: 'Their team read our line class, flagged an error in the take-off and saved us a re-order.'},
    {logo: 'brands/ref-satorp.webp', company: 'SATORP', role: 'Reliability Engineer', country: 'Saudi Arabia',
      quote: 'PMI reports, test records and coating details, all in one pack and all in order.'},
    {logo: 'brands/33-8.webp', company: 'Fluor Arabia', role: 'Buyer', country: 'Saudi Arabia',
      quote: 'Clear offers, honest lead times and no surprises at delivery.'},
    {logo: 'brands/32-9.webp', company: 'SEWA', role: 'Stores Supervisor', country: 'United Arab Emirates',
      quote: 'Having them twenty minutes from our stores makes emergency call-outs painless.'},
    {logo: 'brands/33-12.webp', company: 'Daelim', role: 'Project Procurement', country: 'Saudi Arabia',
      quote: 'They brought four vendors’ worth of flanges, gaskets and bolting together into one delivery.'},
    {logo: 'brands/33-11.webp', company: 'Bechtel', role: 'Supplier Quality', country: 'Qatar',
      quote: 'Their documentation passed our QA review first time, which kept the inspection schedule intact.'},
  ];

  const section = document.querySelector('.voices');
  if (!section) return;
  const list = QUOTES;
  if (!list.length) { section.remove(); return; }

  const T = s => (window.tr ? window.tr(s) : s);
  const card = (q, hidden) => {
    const f = document.createElement('figure'); f.className = 'vcard';
    if (hidden) f.setAttribute('aria-hidden', 'true');
    const bq = document.createElement('blockquote'); bq.textContent = '“' + T(q.quote) + '”';
    const cap = document.createElement('figcaption');
    const logo = document.createElement('span'); logo.className = 'vlogo';
    const img = document.createElement('img'); img.src = q.logo; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; logo.append(img);
    const who = document.createElement('span');
    const b = document.createElement('b'); b.textContent = T(q.role);
    const s = document.createElement('small'); s.textContent = q.company + ' · ' + T(q.country);
    who.append(b, s); cap.append(logo, who); f.append(bq, cap);
    return f;
  };

  // Screen readers get each quote once in a plain list; the moving wall is decoration.
  const sr = section.querySelector('.voices-list');
  list.forEach(q => { const li = document.createElement('li'); li.append(card(q, false)); sr.append(li); });

  const tilt = section.querySelector('.voices-tilt');
  const cols = 4;
  for (let c = 0; c < cols; c++) {
    const col = document.createElement('div'); col.className = 'vcol' + (c % 2 ? ' up' : '');
    col.style.setProperty('--dur', (46 + c * 9) + 's');
    const track = document.createElement('div'); track.className = 'vtrack';
    // rotate the list so each column starts on a different quote, and use all of them so the loop is long
    const items = list.map((_, i) => list[(i + c * 3) % list.length]);
    for (let copy = 0; copy < 2; copy++) items.forEach(q => track.append(card(q, true)));
    col.append(track); tilt.append(col);
  }
})();
