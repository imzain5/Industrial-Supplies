// Energy desk: latest headlines on oil markets, OPEC+, the Gulf producers and energy policy.
// Collected from Google News search feeds and OilPrice.com's public RSS feed. Only the headline,
// publisher, time and link are passed on; every story opens on the publisher's own site.
// ?lang=ar returns Arabic-language headlines. The CDN keeps the answer for five minutes.
const gn = (q, ar) => 'https://news.google.com/rss/search?q=' + encodeURIComponent(q + ' when:7d') +
  (ar ? '&hl=ar&gl=AE&ceid=AE:ar' : '&hl=en-US&gl=US&ceid=US:en');
const FEEDS = {
  en: [
    {topic: 'markets', url: gn('crude oil prices Brent WTI')},
    {topic: 'markets', url: 'https://oilprice.com/rss/main', source: 'OilPrice.com'},
    {topic: 'opec', url: gn('OPEC+ oil output')},
    {topic: 'gulf', url: gn('Saudi Aramco')},
    {topic: 'gulf', url: gn('UAE oil gas energy')},
    {topic: 'adnoc', url: gn('ADNOC -league -marathon')},
    {topic: 'policy', url: gn('oil sanctions OR "price cap" OR "energy policy" OR "oil tariffs"')},
    {topic: 'shipping', url: gn('Strait of Hormuz tanker oil shipping')}
  ],
  // Arabic-language newsrooms, for the Arabic version of the page.
  ar: [
    {topic: 'markets', url: gn('أسعار النفط برنت', 1)},
    {topic: 'markets', url: gn('سوق النفط الخام', 1)},
    {topic: 'opec', url: gn('أوبك+ إنتاج النفط', 1)},
    {topic: 'gulf', url: gn('أرامكو السعودية', 1)},
    {topic: 'gulf', url: gn('الإمارات النفط والغاز', 1)},
    {topic: 'adnoc', url: gn('أدنوك -دوري -ماراثون -أبطال', 1)},
    {topic: 'policy', url: gn('عقوبات النفط', 1)},
    {topic: 'shipping', url: gn('مضيق هرمز ناقلات النفط', 1)}
  ]
};
// Stories that match the search words but are not about energy (sponsorships, sport, fact checks).
const OFF = /\b(stadium|football|soccer|asian cup|world cup|league|fact.?check|partly false|britannica|quiz|marathon|pro league)\b|ملعب|كرة القدم|دوري|كأس العالم|ماراثون|أبطال آسيا|الجولة|حركة السعر|التحليل الأساسي/i;
const cleanSource = s => s.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '').replace(/^.*\|\s*/, '').trim();
const ENT = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' '};
const decode = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e.toLowerCase()] ?? m))
  .replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const tag = (xml, name) => { const m = xml.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>', 'i')); return m ? decode(m[1]) : ''; };

async function read(feed) {
  const r = await fetch(feed.url, {signal: AbortSignal.timeout(7000), headers: {'User-Agent': 'Mozilla/5.0 (compatible; IndustrialSuppliesEnergyDesk/1.0)', Accept: 'application/rss+xml, application/xml, text/xml'}});
  if (!r.ok) throw new Error('status ' + r.status);
  const xml = await r.text();
  return (xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || []).slice(0, 30).map(it => {
    let title = tag(it, 'title'), source = feed.source || tag(it, 'source');
    // Google News appends " - Publisher" to every title.
    if (source && title.endsWith(' - ' + source)) title = title.slice(0, -(source.length + 3));
    source = cleanSource(source);
    // Some publishers repeat their name after a bar or dash at the end of the headline.
    title = title.replace(/\s+[|–-]\s+[^|–-]{2,40}$/, m => /\b(news|times|capitalist|post|journal|gulf|energy|wire|daily)\b/i.test(m) || (source && m.toLowerCase().includes(source.toLowerCase())) ? '' : m);
    title = title.replace(/\s+-\s+Energy News, Top Headlines.*$/i, '');
    const link = tag(it, 'link'), at = Date.parse(tag(it, 'pubDate')) || 0;
    return {topic: feed.topic, title, source, link, at};
  }).filter(n => n.title && /^https:\/\//.test(n.link) && n.at && !OFF.test(n.title + ' ' + n.source));
}

module.exports = async function news(req, res) {
  if (req.method !== 'GET') return res.status(405).json({message: 'Use GET.'});
  const lang = req.query && req.query.lang === 'ar' ? 'ar' : 'en';
  const out = await Promise.allSettled(FEEDS[lang].map(read));
  const seen = new Set(), items = [];
  const key = t => t.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').split(' ').filter(w => w.length > 3).slice(0, 8).join(' ');
  out.flatMap(o => o.status === 'fulfilled' ? o.value : []).sort((a, b) => b.at - a.at).forEach(n => {
    const k = key(n.title); if (!k || seen.has(k)) return; seen.add(k);
    if (n.at > Date.now() + 36e5) return;
    items.push(n);
  });
  const byTopic = {};
  const list = items.filter(n => (byTopic[n.topic] = (byTopic[n.topic] || 0) + 1) <= 18);
  res.setHeader('Cache-Control', list.length ? 'public, s-maxage=300, stale-while-revalidate=1800' : 'no-store');
  res.status(list.length ? 200 : 502).json({updated: Date.now(), lang, items: list});
};
