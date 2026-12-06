import {applyRecommendationPolicy} from '../../shared/recommendationPolicy.js';
import {mentionsCompany} from './candidateDiscovery.js';
import {geminiAnalysis} from './geminiAnalysis.js';
import {redis,shared} from './services.js';
import {createHash} from 'node:crypto';

import {researchSignals} from './researchSignals.js';
import directory from '../../shared/domestic.json' with {type:'json'};
const cache=new Map(), pending=new Map();
export async function newsAnalysis(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const code=req.query.code;
 const days=[7,14,30].includes(Number(req.query.days))?Number(req.query.days):14;
 const includeCommunity=req.query.sources==='all'&&!code;
 const scope='signals-period-v12:'+days+':'+(code||'market')+':'+(includeCommunity?'all':'news');
 const stored=shared()?await redis('GET','jukka:digest:'+scope).catch(()=>null):null;
 let last=cache.get(scope);
 if(stored){try{last=JSON.parse(stored);}catch{/* Ignore a damaged optional cache entry. */}}
 if(!last?.analysis||!Array.isArray(last.rows)||!['facts','scenarios','risks','schedule','companies'].every(field=>Array.isArray(last.analysis[field])))last=undefined;
 if(!process.env.GEMINI_API_KEY)return res.status(503).json({error:'서버 GEMINI_API_KEY 설정이 필요해요.',last});
 if(req.method!=='POST'&&req.method!=='GET')return res.status(405).end();
 try{
 const {rows,priceContext,coverage}=await researchSignals(days,code,{includeCommunity});
 const fingerprint=createHash('sha256').update(JSON.stringify({rows,priceContext,model:process.env.GEMINI_MODEL,fallback:process.env.GEMINI_FALLBACK_MODEL})).digest('hex');
 if(last?.fingerprint===fingerprint)return res.json(last);
 if(!rows.length)return res.status(422).json({rows:[],error:'선택한 기간에 분석할 기업·시장 기사를 확보하지 못했어요.',last});
 if(!pending.has(scope))pending.set(scope,(async()=>{
 const analysis=await geminiAnalysis(rows,0,undefined,priceContext);
 if(!['facts','scenarios','risks','schedule'].every(key=>Array.isArray(analysis[key])&&analysis[key].every(v=>typeof v==='string')))throw Error('Invalid analysis');
 // Citation presence does not establish truth, but unsupported or invalid references must not be displayed as evidence.
 const cited=value=>{
   if(typeof value!=='string')return false;
   const refs=[...value.matchAll(/\[([\d,\s]+)\]/g)].flatMap(match=>match[1].split(',').map(Number));
   return refs.length>0&&refs.every(id=>Number.isInteger(id)&&id>=1&&id<=rows.length);
 };
 const communityCited=value=>[...String(value).matchAll(/\[([\d,\s]+)\]/g)].flatMap(match=>match[1].split(',').map(Number)).some(id=>rows[id-1]?.type==='community');
 for(const [field,limit] of Object.entries({facts:3,scenarios:2,risks:2,schedule:1}))analysis[field]=analysis[field].filter(value=>cited(value)&&(!['facts','schedule'].includes(field)||!communityCited(value))).slice(0,limit);
 if(!cited(analysis.summary)){
   const supported=analysis.facts[0]||analysis.scenarios[0]||analysis.risks[0];
   if(!supported)throw Object.assign(Error('근거 기사가 연결된 요약을 생성하지 못했어요. 다시 분석해 주세요.'),{publicMessage:true,status:502});
   analysis.summary=supported;
 }
 if(communityCited(analysis.summary))analysis.summary='커뮤니티 의견 포함 · '+analysis.summary;
 analysis.companies=(analysis.companies||[]).filter(row=>directory.some(c=>c.code===row.code)&&typeof row.reason==='string');
 const validSources=value=>Array.isArray(value)&&value.length>0&&value.every(n=>Number.isInteger(n)&&n>=1&&n<=rows.length);
 analysis.companies=analysis.companies.filter(row=>validSources(row.sources));
 const seenCompanies=new Set();
 analysis.companies=analysis.companies.filter(row=>{if(seenCompanies.has(row.code))return false;const stock=directory.find(c=>c.code===row.code);row.sources=row.sources.filter(id=>mentionsCompany(stock,rows[id-1]));if(!row.sources.length)return false;seenCompanies.add(row.code);return true;});
 analysis.events=Array.isArray(analysis.events)?analysis.events.filter(row=>['event','industry','positive','risk'].every(key=>typeof row[key]==='string')&&validSources(row.sources)):[];
 analysis.companies=analysis.companies.map(item=>{const quote=priceContext.find(row=>row.code===item.code),verifiedSources=item.sources.filter(index=>rows[index-1].type!=='community');return {...applyRecommendationPolicy(item,rows,quote),evidenceKind:verifiedSources.length?(item.sources.some(index=>rows[index-1].type==='community')?'mixed':'news'):'community'};});
 const result={coverage,priceContext,provider:'gemini',model:analysis.model||process.env.GEMINI_MODEL||'gemini-3.5-flash-lite',analysis,rows,fingerprint,createdAt:new Date().toISOString(),asOf:new Date().toISOString()};
 cache.set(scope,result);if(shared())await redis('SET','jukka:digest:'+scope,JSON.stringify(result),'EX',86400).catch(()=>null);return result;
 })().finally(()=>pending.delete(scope)));
 return res.json(await pending.get(scope));
 }catch(error){return res.status(error.publicMessage?error.status:502).json({error:error.publicMessage?error.message:'뉴스·AI 분석 연결 실패',last});}
}
