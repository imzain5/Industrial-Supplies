// Energy desk: delayed market prices for crude, products, energy shares and the dollar.
// Daily closes from Yahoo Finance's public chart endpoint; the CDN keeps each answer for five minutes,
// so visitors never call the source directly and one slow symbol never holds up the rest.
const SYMBOLS = [
  {k: 'brent', s: 'BZ=F', name: 'Brent crude', unit: 'USD / bbl', group: 'crude', long: true},
  {k: 'wti', s: 'CL=F', name: 'WTI crude', unit: 'USD / bbl', group: 'crude', long: true},
  {k: 'gas', s: 'NG=F', name: 'Natural gas (Henry Hub)', unit: 'USD / MMBtu', group: 'products'},
  {k: 'rbob', s: 'RB=F', name: 'Gasoline (RBOB)', unit: 'USD / gal', group: 'products'},
  {k: 'ho', s: 'HO=F', name: 'Heating oil / diesel', unit: 'USD / gal', group: 'products'},
  {k: 'aramco', s: '2222.SR', name: 'Saudi Aramco', unit: 'SAR', group: 'equity', ex: 'Tadawul', long: true},
  {k: 'adnocdrill', s: 'ADNOCDRILL.AE', name: 'ADNOC Drilling', unit: 'AED', group: 'equity', ex: 'ADX'},
  {k: 'adnocgas', s: 'ADNOCGAS.AE', name: 'ADNOC Gas', unit: 'AED', group: 'equity', ex: 'ADX'},
  {k: 'xom', s: 'XOM', name: 'ExxonMobil', unit: 'USD', group: 'equity', ex: 'NYSE'},
  {k: 'cvx', s: 'CVX', name: 'Chevron', unit: 'USD', group: 'equity', ex: 'NYSE'},
  {k: 'shel', s: 'SHEL', name: 'Shell', unit: 'USD', group: 'equity', ex: 'NYSE'},
  {k: 'bp', s: 'BP', name: 'BP', unit: 'USD', group: 'equity', ex: 'NYSE'},
  {k: 'tte', s: 'TTE', name: 'TotalEnergies', unit: 'USD', group: 'equity', ex: 'NYSE'},
  {k: 'xle', s: 'XLE', name: 'US energy sector (XLE)', unit: 'USD', group: 'index', ex: 'NYSE Arca'},
  {k: 'dxy', s: 'DX-Y.NYB', name: 'US dollar index', unit: 'index', group: 'index', ex: 'ICE'}
];
const r4 = n => Math.round(n * 1e4) / 1e4;

async function chart(sym) {
  let last;
  for (const host of ['query1', 'query2']) {
    try {
      const r = await fetch(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1y&interval=1d&includePrePost=false`, {
        signal: AbortSignal.timeout(6000), headers: {'User-Agent': 'Mozilla/5.0 (compatible; IndustrialSuppliesEnergyDesk/1.0)', Accept: 'application/json'}});
      if (!r.ok) { last = new Error('status ' + r.status); continue; }
      const j = await r.json(), res = j && j.chart && j.chart.result && j.chart.result[0];
      if (!res) { last = new Error('empty'); continue; }
      return res;
    } catch (e) { last = e; }
  }
  throw last || new Error('fetch');
}

async function one(def) {
  const res = await chart(def.s), m = res.meta || {};
  const t = res.timestamp || [], c = (res.indicators && res.indicators.quote && res.indicators.quote[0] && res.indicators.quote[0].close) || [];
  const pts = [];
  t.forEach((ts, i) => { if (c[i] != null && isFinite(c[i])) pts.push([ts * 1000, c[i]]); });
  if (!pts.length) throw new Error('no data');
  const price = isFinite(m.regularMarketPrice) ? m.regularMarketPrice : pts[pts.length - 1][1];
  const at = (m.regularMarketTime || pts[pts.length - 1][0] / 1000) * 1000;
  // The last daily bar is today's when the market has traded today; the previous close is then the bar before it.
  const day = ms => new Date(ms).toISOString().slice(0, 10);
  const lastBar = pts[pts.length - 1];
  const prev = day(lastBar[0]) === day(at) && pts.length > 1 ? pts[pts.length - 2][1] : lastBar[1];
  const closes = pts.map(p => p[1]);
  const year = closes.concat(price);
  return {
    k: def.k, symbol: def.s, name: def.name, unit: def.unit, group: def.group, ex: def.ex || m.exchangeName || '',
    currency: m.currency || '', price: r4(price), prev: r4(prev), change: r4(price - prev), pct: prev ? r4((price - prev) / prev * 100) : 0,
    high: r4(Math.max(...year)), low: r4(Math.min(...year)), at,
    // Three months of closes for sparklines; the long series (a year) only where a large chart uses it.
    spark: pts.slice(-66).map(p => r4(p[1])),
    series: def.long ? pts.map(p => [p[0], r4(p[1])]) : undefined,
    yearAgo: r4(closes[0])
  };
}

module.exports = async function markets(req, res) {
  if (req.method !== 'GET') return res.status(405).json({message: 'Use GET.'});
  const out = await Promise.allSettled(SYMBOLS.map(one));
  const quotes = out.map((o, i) => o.status === 'fulfilled' ? o.value : {k: SYMBOLS[i].k, name: SYMBOLS[i].name, unit: SYMBOLS[i].unit, group: SYMBOLS[i].group, ex: SYMBOLS[i].ex || '', error: true});
  const ok = quotes.some(q => !q.error);
  res.setHeader('Cache-Control', ok ? 'public, s-maxage=300, stale-while-revalidate=1800' : 'no-store');
  res.status(ok ? 200 : 502).json({updated: Date.now(), source: 'Yahoo Finance (delayed)', quotes});
};
