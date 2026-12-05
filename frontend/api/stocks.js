import {marketOverview} from '../server/marketOverview.js';
import {monthlyReference} from '../server/monthlyReference.js';
import {companyMetrics,revenueMix} from '../server/companyMetrics.js';
import { ranking } from '../server/domesticMarket.js';
import { publicStockBars, searchPublicStocks } from '../server/publicStockPrices.js';
import { naverStockBars, searchNaverStocks, naverCurrentQuote, naverIntradayBars } from '../server/naverStocks.js';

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
  const publicQuotes = !publicDataKey && !process.env.TWELVE_DATA_KEY;

  const { q, code, mic = 'XKRX', topic } = req.query;
  try {
    if(topic==='overview'){res.setHeader('Cache-Control','public, max-age=15');return res.json(await marketOverview());}
    if(topic==='rank'){res.setHeader('Cache-Control','no-store');return res.json(await ranking(req.query));}
    if (['quote','intraday','monthly','companyMetrics','revenueMix'].includes(topic)) {
      if (typeof code !== 'string' || !/^[0-9][0-9A-Z]{5}$/.test(code)) return res.status(400).end();
      res.setHeader('Cache-Control','no-store');
      if(topic==='monthly')return res.json({code,...(monthlyReference(await naverStockBars(code))||{baselineClose:null,baselineDate:null,cutoff:null}),source:'naver'});
      if(topic==='companyMetrics')return res.json(await companyMetrics(code));
      if(topic==='revenueMix')return res.json(await revenueMix(code));
      if(topic==='quote'&&process.env.STOCK_STREAM_URL&&process.env.STREAM_TOKEN){
        try{
          const url=new URL(process.env.STOCK_STREAM_URL);url.searchParams.set('code',code);
          const response=await fetch(url,{headers:{Authorization:'Bearer '+process.env.STREAM_TOKEN},signal:AbortSignal.timeout(1500)});
          if(response.ok){const quote=await response.json();if(Number.isFinite(quote.price))return res.json(quote);}
        }catch{ /* retain polling on stream outage */ }
      }
      return res.json(await (topic === 'quote' ? naverCurrentQuote(code) : naverIntradayBars(code)));
    }
    if (typeof q === 'string' && (q.trim().length >= 2 || /[가-힣]/.test(q)) && q.length <= 45) {
      if (publicQuotes) {
        res.setHeader('Cache-Control', 'public, max-age=60');
        return res.json({rows: await searchNaverStocks(q.trim()), source: 'naver'});
      }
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
    if (publicQuotes) {
      const bars = await naverStockBars(code);
      if (!bars.length) return res.status(404).json({error:'이 종목의 시세를 찾을 수 없어요.'});
      res.setHeader('Cache-Control', 'public, max-age=60');
      return res.json({bars, source:'naver'});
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
  } catch(error) {
    if(error.status===429){if(error.retryAfter)res.setHeader('Retry-After',error.retryAfter);return res.status(429).json({error:'제공처 요청 한도'});}
    return res.status(502).json({ error: '종목 데이터를 가져오지 못했어요.' });
  }
}
