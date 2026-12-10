/* Sample enquiries for the enquiry desk. They show how the desk looks once enquiries arrive.
   Built in the browser each visit, never sent to the server; companies and people are fictional
   and the email addresses use the reserved .example domain. */
window.adminSamples = () => {
  const now = Date.now(), H = 36e5, D = 864e5;
  const L = (key, name, type, qty, unit, note = '') => ({key, name, type, qty, unit, note});
  const raw = [
    {ago: 0.4 * H, status: 'new', unread: true, name: 'Rashid Al Mansoori', company: 'Falcon Ridge Process Engineering', email: 'r.almansoori@falconridge.example', phone: '+971 50 123 4567',
      topic: 'Material quotation', lines: [L('pipes', 'Seamless pipe', 'ASTM A106 Gr. B', 120, 'm', '6" Sch 40, 6 m random lengths'), L('flanges', 'Weld neck flange', 'ASTM A105', 40, 'pcs', '6" Class 300 RF'), L('gaskets', 'Spiral wound gasket', 'SS316 / graphite', 40, 'pcs', '6" Class 300'), L('fasteners', 'Stud bolt with 2 nuts', 'A193 B7 / A194 2H', 320, 'pcs', '3/4" x 4-1/2"')],
      message: 'Need EN 10204 3.1 certificates for all items. Please confirm stock and lead time.', date: 21, location: 'Ruwais, Abu Dhabi', files: [{name: 'Line-list-rev2.pdf', size: 412000}]},
    {ago: 1.6 * H, status: 'new', unread: true, name: 'Faisal Al Ketbi', company: 'Liwa Poultry Farms', email: 'faisal@liwapoultry.example', phone: '+971 50 555 0191',
      topic: 'Material quotation', lines: [L('cooling', 'Munters cooling pad', 'CELdek 7090-15', 96, 'pcs', '150 x 600 x 1800 mm'), L('cooling', 'Munters cooling pad', 'CELdek 7060-15', 40, 'pcs', '100 x 600 x 1500 mm')],
      message: 'Replacing pads in six poultry houses before summer. Please quote with delivery to Liwa.', date: 20, location: 'Liwa, Abu Dhabi', files: [{name: 'House-layout.jpg', size: 2140000}]},
    {ago: 3 * H, status: 'new', unread: true, name: 'Priya Nair', company: 'Gulfline MEP Contracting', email: 'priya.nair@gulfline.example', phone: '+971 55 987 1203',
      topic: 'Project supply', lines: [L('valves', 'Gate valve', 'Cast steel WCB', 12, 'pcs', '4" Class 150 flanged'), L('strainers', 'Y-strainer', 'WCB, SS304 screen', 6, 'pcs', '4" Class 150')],
      message: 'Chilled water plant room upgrade. Can you supply with test certificates and deliver to site?', date: 30, location: 'Dubai South', files: []},
    {ago: 20 * H, status: 'quoting', name: 'Omar Haddad', company: 'Sandstone Utilities', email: 'omar.haddad@sandstone.example', phone: '+971 2 555 0192', via: 'Phone', source: 'manual',
      topic: 'Material quotation', lines: [L('butt-weld', 'Long radius elbow 90°', 'ASTM A234 WPB', 60, 'pcs', '8" Sch 40'), L('butt-weld', 'Concentric reducer', 'ASTM A234 WPB', 18, 'pcs', '8" x 6" Sch 40'), L('pipes', 'Seamless pipe', 'API 5L Gr. B', 240, 'm', '8" Sch 40')],
      message: 'Called in. Wants a price by Thursday, delivery in two batches.', date: 14, location: 'Al Ain', files: [], value: 0,
      notes: [{at: -18 * H, text: 'Checked stock: elbows available ex-Jebel Ali, reducers 2 weeks.'}]},
    {ago: 2 * D, status: 'quoted', name: 'Elena Petrova', company: 'Northwind Marine Services', email: 'e.petrova@northwind.example', phone: '+971 4 555 0147',
      topic: 'Material quotation', lines: [L('steel', 'Steel plate', 'ASTM A516 Gr. 70', 18, 'pcs', '12 mm, 2500 x 6000'), L('bars', 'Round bar', 'AISI 4140', 30, 'pcs', 'Ø80 x 6 m')],
      message: 'For a ballast tank repair. Plates must be ultrasonically tested.', date: 18, location: 'Dubai Maritime City', files: [{name: 'Plate-schedule.xlsx', size: 88000}], value: 96400,
      notes: [{at: -1.5 * D, text: 'Quote QT-2291 sent with UT certificate option.'}]},
    {ago: 3 * D, status: 'won', name: 'Yusuf Karim', company: 'Al Qasr Fabrication', email: 'yusuf@alqasrfab.example', phone: '+971 6 555 0110', via: 'WhatsApp', source: 'manual',
      topic: 'Project supply', lines: [L('forged', 'Socket weld tee', 'ASTM A105', 150, 'pcs', '1" Class 3000'), L('forged', 'Threaded half coupling', 'ASTM A105', 200, 'pcs', '3/4" Class 3000')],
      message: 'Repeat order, same as last quarter.', date: 7, location: 'Sharjah Industrial Area 13', files: [], value: 18750,
      notes: [{at: -2 * D, text: 'PO received. Dispatch Sunday.'}]},
    {ago: 4 * D, status: 'quoted', name: 'Ahmed Rafiq', company: 'Emirates Cold Chain Logistics', email: 'ahmed.rafiq@ecclogistics.example', phone: '+971 4 555 0138', via: 'WhatsApp', source: 'manual',
      topic: 'Project supply', lines: [L('cooling', 'Munters cooling pad', 'CELdek 7090-15', 220, 'pcs', '150 x 600 x 2000 mm'), L('exchanger', 'Finned tube for air cooler', 'SA-179, aluminium fins', 640, 'm', '25.4 mm OD, 10 fins per inch')],
      message: 'Warehouse air handling units and two air coolers. Sent photos of the old pads on WhatsApp.', date: 28, location: 'Dubai Industrial City', files: [{name: 'Old-pads-photo.jpg', size: 1870000}, {name: 'AHU-schedule.pdf', size: 356000}], value: 118600,
      notes: [{at: -3 * D, text: 'Quote QT-2304 sent. Pads ex-stock, finned tubes 3 weeks.'}]},
    {ago: 5 * D, status: 'quoting', name: 'Fatima Al Zaabi', company: 'Oasis Desalination Works', email: 'f.alzaabi@oasisdesal.example', phone: '+971 2 555 0175',
      topic: 'Project supply', lines: [L('pipes', 'Duplex pipe', 'UNS S31803', 96, 'm', '4" Sch 40S'), L('flanges', 'Slip-on flange', 'UNS S31803', 24, 'pcs', '4" Class 150'), L('fasteners', 'Stud bolt', 'B8M Class 2', 192, 'pcs', '5/8" x 3-1/2"')],
      message: 'Seawater service. Please include PMI reports.', date: 40, location: 'Taweelah', files: [{name: 'Datasheet-SWRO.pdf', size: 1240000}, {name: 'Isometric-04.dwg', size: 642000}]},
    {ago: 9 * D, status: 'lost', name: 'Daniel Okoro', company: 'Meridian Pipeline Services', email: 'd.okoro@meridianpipe.example', phone: '+971 50 555 0133',
      topic: 'Material quotation', lines: [L('insulation', 'Rock wool pipe section', '100 kg/m³', 300, 'm', '50 mm thick, 6" pipe'), L('mesh', 'Galvanised wire mesh', '25 x 25 mm', 40, 'pcs', '1 x 30 m rolls')],
      message: 'Hot oil line insulation, budget price first.', date: 0, location: 'Fujairah', files: [], value: 22300,
      notes: [{at: -6 * D, text: 'Went with a local stockist on price.'}]},
    {ago: 12 * D, status: 'won', name: 'Arjun Mehta', company: 'Crescent Steel Structures', email: 'arjun@crescentsteel.example', phone: '+971 4 555 0168',
      topic: 'Material quotation', lines: [L('steel', 'Universal beam', 'S355JR', 42, 'pcs', 'UB 406 x 178 x 60, 12 m'), L('steel', 'Equal angle', 'S275JR', 120, 'pcs', '75 x 75 x 8, 6 m')],
      message: 'Warehouse extension, mill certificates needed.', date: 10, location: 'Jebel Ali', files: [], value: 131800},
    {ago: 21 * D, status: 'quoted', name: 'Layla Hassan', company: 'Dune Energy Services', email: 'l.hassan@duneenergy.example', phone: '+971 2 555 0189',
      topic: 'Project supply', lines: [L('valves', 'Ball valve', 'A105, full bore', 20, 'pcs', '2" Class 600 RTJ'), L('gaskets', 'Ring joint gasket', 'Soft iron R23', 40, 'pcs', '')],
      message: '', date: 25, location: 'Habshan', files: [], value: 54200},
    {ago: 27 * D, status: 'won', name: 'Mariam Al Shamsi', company: 'Green Acre Greenhouses', email: 'mariam@greenacre.example', phone: '+971 55 555 0164',
      topic: 'Material quotation', lines: [L('cooling', 'Munters cooling pad', 'CELdek 7090-15', 150, 'pcs', '150 x 600 x 1500 mm')], message: 'For the pad-and-fan walls in greenhouses 3 and 4.', date: 0, location: 'Al Dhaid, Sharjah', files: [], value: 46500,
      notes: [{at: -25 * D, text: 'Delivered and signed for.'}]},
    {ago: 34 * D, status: 'won', name: 'Marco Bellini', company: 'Atlas Valve Repair', email: 'm.bellini@atlasvalve.example', phone: '+971 6 555 0121', via: 'Email', source: 'manual',
      topic: 'Material quotation', lines: [L('bars', 'Hex bar', 'SS316', 24, 'pcs', '41 mm AF x 3 m')], message: 'For valve stems.', date: 0, location: 'Ajman', files: [], value: 9600},
    {ago: 48 * D, status: 'lost', name: 'Khalid Nasser', company: 'Ras Al Khor Workshop', email: 'khalid@rakworkshop.example', phone: '+971 4 555 0102', via: 'Walk-in', source: 'manual',
      topic: 'Material quotation', lines: [L('blinds', 'Spectacle blind', 'ASTM A516 Gr. 70', 8, 'pcs', '6" Class 300')], message: '', date: 0, location: 'Ras Al Khor', files: [], value: 7200},
    {ago: 63 * D, status: 'won', name: 'Sara Lindqvist', company: 'Polar Cooling Systems', email: 's.lindqvist@polarcooling.example', phone: '+971 50 555 0144',
      topic: 'Project supply', lines: [L('exchanger', 'Plate heat exchanger gasket set', 'EPDM', 4, 'sets', ''), L('valves', 'Butterfly valve', 'Ductile iron, lug', 16, 'pcs', '8" PN16')], message: 'District cooling plant shutdown.', date: 0, location: 'Business Bay', files: [], value: 38900},
    {ago: 96 * D, status: 'won', name: 'Hamad Al Suwaidi', company: 'Al Suwaidi Trading', email: 'hamad@alsuwaidi.example', phone: '+971 50 555 0166',
      topic: 'Supplier partnership', lines: [], message: 'We would like to discuss a framework agreement for carbon steel fittings across our three yards.', date: 0, location: 'Abu Dhabi', files: [], value: 210000},
    {ago: 140 * D, status: 'won', name: 'Chen Wei', company: 'Harbour Gate Shipyard', email: 'chen.wei@harbourgate.example', phone: '+971 4 555 0177',
      topic: 'Material quotation', lines: [L('pipes', 'Seamless pipe', 'ASTM A333 Gr. 6', 60, 'm', '3" Sch 80'), L('butt-weld', 'Equal tee', 'ASTM A420 WPL6', 12, 'pcs', '3" Sch 80')], message: '', date: 0, location: 'Mina Rashid', files: [], value: 27400},
    {ago: 190 * D, status: 'lost', name: 'Noura Al Hammadi', company: 'Sahra Facilities', email: 'noura@sahrafm.example', phone: '+971 2 555 0155',
      topic: 'Material quotation', lines: [L('fire', 'Fire hose reel', 'EN 671-1', 30, 'pcs', '')], message: '', date: 0, location: 'Mussafah', files: [], value: 14100},
    {ago: 250 * D, status: 'won', name: 'Ibrahim Saleh', company: 'Gulf Crest Contracting', email: 'i.saleh@gulfcrest.example', phone: '+971 6 555 0188', via: 'Phone', source: 'manual',
      topic: 'Project supply', lines: [L('pipes', 'ERW pipe', 'API 5L Gr. B', 600, 'm', '10" Sch 20'), L('flanges', 'Blind flange', 'ASTM A105', 20, 'pcs', '10" Class 150')], message: '', date: 0, location: 'Hamriyah', files: [], value: 88300},
    {ago: 310 * D, status: 'won', name: 'Grace Mwangi', company: 'Lakeside Water Treatment', email: 'grace@lakesidewater.example', phone: '+971 55 555 0129',
      topic: 'Material quotation', lines: [L('valves', 'Check valve', 'Ductile iron, swing', 10, 'pcs', '6" PN16')], message: '', date: 0, location: 'Hatta', files: [], value: 12650}
  ];
  const trail = s => ({new: ['new'], quoting: ['new', 'quoting'], quoted: ['new', 'quoting', 'quoted'], won: ['new', 'quoting', 'quoted', 'won'], lost: ['new', 'quoting', 'quoted', 'lost']})[s];
  return raw.map((r, i) => {
    // Older samples arrive in working hours (Dubai, UTC+4) so the heat map reads like a real week.
    let at = now - r.ago;
    if (r.ago > D) { const d = new Date(at + 4 * H); d.setUTCHours([9, 10, 14, 11, 8, 15, 10, 13, 9, 16, 11, 14, 10, 12, 17, 9, 11, 15, 10, 13][i % 20], (i * 13) % 60); at = d.getTime() - 4 * H; }
    const steps = trail(r.status);
    const d = new Date(at + 4 * H); const ymd = d.getUTCFullYear().toString().slice(2) + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
    return {
      id: 'IS-' + ymd + '-' + (0xA10 + i * 37).toString(16).toUpperCase().padStart(4, '0'), demo: true, at, source: r.source || 'website', via: r.via || '', topic: r.topic,
      name: r.name, email: r.email, company: r.company, phone: r.phone, message: r.message, lines: r.lines,
      date: r.date ? new Date(now + r.date * D).toISOString().slice(0, 10) : '', location: r.location, files: r.files,
      status: r.status, unread: !!r.unread, value: r.value || 0,
      notes: (r.notes || []).map(n => ({at: now + n.at, text: n.text})),
      history: steps.map((s, k) => ({at: at + k * Math.min(r.ago / (steps.length + 1), 2 * D), status: s}))
    };
  });
};
