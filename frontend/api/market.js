import { financials } from '../server/financials.js';
import { redis, session, shared, canMail } from '../server/services.js';
import { companies, headlines, analyze } from '../server/research.js';
const codes = Object.keys(companies);
export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  const {code,topic} = req.query;
  const user = session(req);
  if (!codes.includes(code)) return res.status(400).end();
  const write = req.method === 'POST';
  if (write && (!user || req.headers.origin !== process.env.APP_ORIGIN)) return res.status(403).end();
  if (!write && req.method !== 'GET') return res.status(405).end();
  try {
    if (topic === 'financials' && !write && companies[code] && process.env.DART_API_KEY) {
      res.setHeader('Cache-Control','public, s-maxage=1800');
      return res.json({rows:await financials(code)});
    }
    if (topic === 'news' && !write && companies[code] && process.env.NAVER_CLIENT_ID && process.env.NAVER_CLIENT_SECRET) {
      res.setHeader('Cache-Control','public, s-maxage=900');
      return res.json({rows:await headlines(companies[code][0])});
    }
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
