import subscription from './subscription.js';
import { recentDisclosures } from '../server/recentDisclosures.js';
import { briefPeriod, newsInPeriod } from '../server/briefPeriod.js';
import { communityDigest, relatedDisclosures } from '../server/community.js';
import { questionsForPosts, keywordsForPosts } from '../shared/communityQuestions.js';
import {marketHeadlines} from '../server/marketHeadlines.js';
import {newsAnalysis} from '../server/newsAnalysis.js';
import { financials } from '../server/financials.js';
import { naverFinancials } from '../server/naverFinancials.js';
import { redis, authenticatedUser, shared, canMail } from '../server/services.js';
import { companies, headlines, analyze } from '../server/research.js';
import {stockNews} from '../server/domesticMarket.js';
import {analyzeCommunity} from '../server/communityAnalysis.js';
import {assessInvestment,investmentValuation} from '../server/investmentAssessment.js';
import {naverCurrentQuote,naverStockBars} from '../server/naverStocks.js';
import directory from '../src/domestic.json' with {type:'json'};
const codes = Object.keys(companies);

async function briefNews(stock, period = briefPeriod()) {
  let rows;
  try {
    rows = await stockNews(stock.code, period);
    if (rows.length) return {period, rows};
  } catch { /* Try the other sources below. */ }
  if (process.env.NAVER_CLIENT_ID && process.env.NAVER_CLIENT_SECRET) {
    try {
      rows = newsInPeriod(await headlines(stock.name), period);
      if (rows.length) return {period, rows};
    } catch { /* Publisher feeds can still have a matching article. */ }
  }
  try {
    const feed = await marketHeadlines();
    const name = stock.name.replaceAll(' ', '').toLowerCase();
    const matches = feed.rows.filter(row => row.title.replaceAll(' ', '').toLowerCase().includes(name));
    const recent = newsInPeriod(matches, period).slice(0, 10);
    if (recent.length) return {period, rows: recent};
  } catch { /* Preserve a successful empty stock-specific lookup. */ }
  if (rows) return {period, rows};
  throw Error('Stock news unavailable');
}

export default async function handler(req,res) {
  if(req.query.topic==='weekly')return subscription(req,res);
  res.setHeader('Cache-Control','private, no-store');
  const {code,topic} = req.query;
  if(topic==='investmentAssessment'){
    if(req.method!=='POST')return res.status(405).end();
    const stock=directory.find(row=>row.code===code);
    if(!stock)return res.status(400).json({error:'종목코드를 확인해 주세요.'});
    try{
      const [reports,quote,valuation,news,filings,bars]=await Promise.all([
        naverFinancials(code).catch(()=>[]),naverCurrentQuote(code).catch(()=>null),investmentValuation(code).catch(()=>null),
        briefNews(stock).catch(()=>null),recentDisclosures(stock).catch(()=>null),
        naverStockBars(code).catch(()=>null),
      ]);
      return res.json(await assessInvestment(stock,{reports,quote,valuation,news,filings,bars}));
    }catch(error){return res.status(error.publicMessage?error.status:502).json({error:error.publicMessage?error.message:'AI 투자 판단을 불러오지 못했어요.'});}
  }
  if(topic==='communityAnalysis') {
    if(req.method!=='POST')return res.status(405).end();
    const stock=directory.find(row=>row.code===code);
    if(!stock)return res.status(400).json({error:'종목코드를 확인해 주세요.'});
    if(!process.env.GEMINI_API_KEY?.trim())return res.status(503).json({error:'서버 GEMINI_API_KEY 설정이 필요해요.'});
    try {
      const [digest,news,filings]=await Promise.all([
        communityDigest(stock),briefNews(stock).catch(()=>null),recentDisclosures(stock).catch(()=>null),
      ]);
      const evidence=[...(news?.rows||[]).slice(0,10).map(row=>({...row,type:'news',excerpt:row.description||''})),
        ...(filings?.rows||[]).slice(0,10).map(row=>({...row,type:'filing'}))];
      return res.json(await analyzeCommunity(stock,digest,evidence,{newsAvailable:Boolean(news),filingsAvailable:Boolean(filings),period:briefPeriod(),sampleOnly:true}));
    }catch(error){return res.status(error.publicMessage?error.status:502).json({error:error.publicMessage?error.message:'커뮤니티 AI 분석에 실패했어요. 다시 시도해 주세요.'});}
  }
  if (topic === 'disclosures' || topic === 'community' || (topic === 'news' && ['7','14','30'].includes(req.query.days))) {
    if (req.method !== 'GET') return res.status(405).end();
    const stock = directory.find(row => row.code === code);
    if (!stock) return res.status(400).end();
    const period = briefPeriod(Date.now(), Number(req.query.days));
    if (topic === 'news') {
      try { return res.json(await briefNews(stock,period)); }
      catch { return res.status(502).json({error:'뉴스 조회 실패'}); }
    }
    if (topic === 'disclosures') {
      try { return res.json(await recentDisclosures(stock,period)); }
      catch { return res.status(503).json({error:'공시 조회 실패'}); }
    }
    const [digest,filings] = await Promise.all([communityDigest(stock),recentDisclosures(stock).catch(()=>null)]);
    // Rebuild from evidence on every response, including cached groups predating questions[].
    const groups=digest.groups.map(({question:legacyQuestion,...group})=>({...group,questions:questionsForPosts(group.posts),filings:relatedDisclosures(group.label,filings?.rows || [])}));
    const posts=groups.flatMap(group=>group.posts);
    return res.json({...digest,schemaVersion:3,groups,postCount:posts.length,keywords:keywordsForPosts(posts,[stock.code,stock.name]),filingsAvailable:Boolean(filings)});
  }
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
