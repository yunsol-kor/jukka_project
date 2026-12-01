import {marketHeadlines} from '../server/marketHeadlines.js';
import {newsAnalysis} from '../server/newsAnalysis.js';
import { financials } from '../server/financials.js';
import { naverFinancials } from '../server/naverFinancials.js';
import { redis, authenticatedUser, shared, canMail } from '../server/services.js';
import { companies, headlines, analyze } from '../server/research.js';
import {stockNews} from '../server/domesticMarket.js';
import directory from '../src/domestic.json' with {type:'json'};
const codes = Object.keys(companies);
export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  const {code,topic} = req.query;
  if(topic==='digest'||topic==='marketDigest')return newsAnalysis(req,res);
  if(topic==='marketNews'){try{return res.json(await marketHeadlines());}catch{return res.status(503).json({error:'시장 뉴스 제공처에 연결할 수 없어요. 잠시 후 다시 조회해 주세요.'});}}
  if(topic==='financials' && req.method==='GET') {
    if(typeof code!=='string'||!directory.some(row=>row.code===code))return res.status(400).json({error:'상장종목 코드를 확인해 주세요.'});
    try {
      if(companies[code] && process.env.DART_API_KEY) {
        try {const rows=await financials(code);if(rows.length)return res.json({rows});} catch { /* Try public financial data below. */ }
      }
      return res.json({rows:await naverFinancials(code)});
    } catch {return res.status(502).json({error:'재무 자료 제공처에 연결할 수 없어요. 다시 조회해 주세요.'});}
  }
  if (topic==='news' && req.method==='GET' && typeof code==='string' && /^[0-9][0-9A-Z]{5}$/.test(code)) {
    try { return res.json({rows:await stockNews(code)}); }
    catch {
      const name=directory.find(row=>row.code===code)?.name;
      if(name && process.env.NAVER_CLIENT_ID && process.env.NAVER_CLIENT_SECRET) {
        try {return res.json({rows:await headlines(name)});} catch { /* report unavailable below */ }
      }
      return res.status(502).json({error:'뉴스 연결 실패'});
    }
  }
  if (!codes.includes(code)) return res.status(400).end();
  const write = req.method === 'POST';
  if (write && req.headers.origin !== process.env.APP_ORIGIN) return res.status(403).end();
  if (!write && req.method !== 'GET') return res.status(405).end();
  try {
    const user = write || topic === 'weekly' ? await authenticatedUser(req) : null;
    if (write && !user) return res.status(403).end();
    if (!shared()) return res.status(503).end();
    if (['analysis','company'].includes(topic) && write && companies[code] && process.env.OPENAI_API_KEY) {
      const key = 'jukka:'+topic+':'+code+(topic==='company'?':periods-v2':'');
      const cached = await redis('GET',key);
      if (cached) return res.json(JSON.parse(cached));
      if (!(await redis('SET',key+':pending','1','NX','EX',60))) return res.status(429).end();
      const rows = topic==='company' ? (await financials(code)).map(f=>({title:f.year+'년 '+(f.quarter?f.quarter+'분기 연결 보고서':'연간 연결 사업보고서'),description:'매출 '+f.revenue+'조 원, 영업이익 '+f.profit+'조 원',url:f.url})) : await headlines(companies[code][0]);
      if (!rows.length) return res.status(404).end();
      const value = {summary:await analyze(companies[code][0],rows),rows};
      await redis('SET',key,JSON.stringify(value),'EX',3600);
      return res.json(value);
    }
    if (topic === 'weekly' && user && canMail()) {
      if (write) {
        if (typeof req.body?.subscribe !== 'boolean') return res.status(400).end();
        if (req.body.subscribe) await redis('HSET','jukka:weekly',user.sub,user.email);
        else await redis('HDEL','jukka:weekly',user.sub);
      }
      return res.json({subscribed:Boolean(await redis('HEXISTS','jukka:weekly',user.sub))});
    }
    return res.status(404).end();
  } catch { return res.status(502).json({error:'외부 서비스에 연결할 수 없어요.'}); }
}
