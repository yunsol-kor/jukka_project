import { publicStockBars, searchPublicStocks } from '../server/publicStockPrices.js';

const markets = { XKRX: 'KOSPI', XKOS: 'KOSDAQ', XKON: 'KONEX' };
let catalog;
let catalogExpiry = 0;

async function request(path, fields) {
  const query = new URLSearchParams(fields);
  const result = await fetch('https://api.twelvedata.com/' + path + '?' + query, {
    headers: { Authorization: 'apikey ' + process.env.TWELVE_DATA_KEY },
    signal: AbortSignal.timeout(6000)
  });
  const json = await result.json();
  if (!result.ok || json.status === 'error') throw new Error('Market data unavailable');
  return json;
}

async function getCatalog() {
  if (catalog && Date.now() < catalogExpiry) return catalog;
  const { data } = await request('stocks', { country: 'South Korea' });
  if (!Array.isArray(data)) throw new Error('Stock catalog unavailable');
  catalog = data.filter(row => Object.hasOwn(markets, row.mic_code) && /^[0-9][0-9A-Z]{5}$/.test(row.symbol) && row.name)
    .map(row => ({code: row.symbol, name: row.name, mic: row.mic_code, market: markets[row.mic_code]}));
  catalogExpiry = Date.now() + 86400000;
  return catalog;
}

export default function handler(req, res) {
  return handleStocks(req, res);
}

export async function handleStocks(req, res, publicDataKey) {
  if (req.method !== 'GET') return res.status(405).end();
  if (!publicDataKey && !process.env.TWELVE_DATA_KEY) return res.status(503).json({ error: '시세 연동을 설정해야 해요.' });

  const { q, code, mic = 'XKRX' } = req.query;
  try {
    if (typeof q === 'string' && (q.trim().length >= 2 || /[가-힣]/.test(q)) && q.length <= 45) {
      if (publicDataKey) {
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({ rows: await searchPublicStocks(publicDataKey, q), source: 'data-go-kr' });
      }
      const normalize = text => text.replace(/\s+/g, '').toLowerCase();
      const query = normalize(q);
      const matches = (await getCatalog()).filter(row => normalize(row.name).includes(query) || row.code.includes(query.toUpperCase()));
      matches.sort((a, b) => Number(b.code === query.toUpperCase()) - Number(a.code === query.toUpperCase()));
      res.setHeader('Cache-Control', 'public, s-maxage=3600');
      return res.json({ rows: matches.slice(0, 8) });
    }
    if (typeof code !== 'string' || !/^[0-9][0-9A-Z]{5}$/.test(code) || typeof mic !== 'string' || !Object.hasOwn(markets, mic)) {
      return res.status(400).end();
    }
    if (publicDataKey) {
      const bars = await publicStockBars(publicDataKey, code, mic);
      if (!bars.length) return res.status(404).end();
      res.setHeader('Cache-Control', 'private, no-store');
      return res.json({ bars, source: 'data-go-kr' });
    }
    const { values } = await request('time_series', {
      symbol: code, mic_code: mic, interval: '1day', outputsize: '260', order: 'DESC'
    });
    if (!Array.isArray(values)) throw new Error('Stock history unavailable');
    const bars = values.map(row => ({ date: row.datetime, open: Number(row.open), close: Number(row.close), high: Number(row.high), low: Number(row.low) }))
      .filter(row => /^\d{4}-\d{2}-\d{2}$/.test(row.date) && [row.open, row.close, row.high, row.low].every(n => Number.isFinite(n) && n > 0))
      .sort((a, b) => a.date.localeCompare(b.date));
    if (!bars.length) return res.status(404).end();
    res.setHeader('Cache-Control', 'public, s-maxage=900');
    return res.json({ bars, source: 'twelve-data' });
  } catch {
    return res.status(502).json({ error: '종목 데이터를 가져오지 못했어요.' });
  }
}
