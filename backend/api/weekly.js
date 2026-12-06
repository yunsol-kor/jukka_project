import {randomUUID} from 'node:crypto';
import {redis,canMail} from '../server/services.js';
import {companies,headlines,analyze} from '../server/research.js';
import {naverStockBars} from '../server/naverStocks.js';
import directory from '../../shared/domestic.json' with {type:'json'};
import {weekKey,validCodes,weeklyChange,unsubscribeToken} from '../server/weeklyReport.js';
export const config={maxDuration:300};
const byCode=new Map(directory.map(row=>[row.code,row]));
export async function composeReport(id,codes,week,deadline=Infinity){
 const origin=process.env.APP_ORIGIN.replace(/\/$/,'');
 const selected=codes.length?codes:Object.keys(companies).slice(0,3);
 const sections=[codes.length?'관심종목 주간 리포트':'관심종목이 없어 주요 기업 3곳의 주간 소식을 보냅니다.'];
 for(const code of selected){
  if(Date.now()>deadline)throw Error('Report preparation will resume on retry');
  const sectionKey='jukka:weekly:section:'+week+':'+code;
  const cached=await redis('GET',sectionKey);if(cached){sections.push(cached);continue;}
  const name=byCode.get(code)?.name||companies[code]?.[0];if(!name)continue;
  const results=await Promise.allSettled([naverStockBars(code),headlines(name)]);
  const bars=results[0].status==='fulfilled'?results[0].value:[];
  const change=weeklyChange(bars);
  const news=results[1].status==='fulfilled'?results[1].value.filter(row=>Number.isFinite(Date.parse(row.date))&&Date.parse(row.date)>=Date.now()-7*86400000&&Date.parse(row.date)<=Date.now()).slice(0,5):[];
  let summary='확인할 뉴스 자료가 없어 AI 요약을 제공하지 않습니다.';
  if(news.length){try{summary=await analyze(name,news);}catch{summary='AI 요약을 불러오지 못했습니다. 아래 원문을 확인하세요.';}}
  const section=name+' ('+code+')\n'+(change?'주간 변화 '+(change.percent>=0?'+':'')+change.percent.toFixed(2)+'% ('+change.from+' 종가 → '+change.to+' 종가)':'주간 변화: 시세 자료 미확인')+'\nAI 해석: '+summary+'\n주요 뉴스: '+(news.length?'\n'+news.map(r=>r.title+' '+r.url).join('\n'):'확인된 뉴스 없음')+'\n상세: '+origin+'/?stock='+code;
  await redis('SET',sectionKey,section,'EX',1209600);sections.push(section);
 }
 sections.push('분석 기준: '+new Date().toISOString()+' · 주차 '+week+'\n구독 관리: '+origin+'/?account=1\n구독 해지: '+origin+'/api/subscription?unsubscribe='+encodeURIComponent(unsubscribeToken(id)));
 return sections.join('\n\n');
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(!process.env.CRON_SECRET||req.headers.authorization!=='Bearer '+process.env.CRON_SECRET)return res.status(401).end();
 if(req.method!=='GET')return res.status(405).end();
 if(!canMail())return res.status(503).end();
 try{
  const deadline=Date.now()+230000;
  const week=weekKey(),emails=await redis('HGETALL','jukka:weekly');let sent=0,failed=0,skipped=0,review=0;
  for(let i=0;i<(emails||[]).length;i+=2){
   if(Date.now()>deadline){skipped+=(emails.length-i)/2;break;}
   const id=emails[i],key='jukka:weekly:delivery:'+week+':'+id,lock=randomUUID();
   if(await redis('GET',key+':sent')){skipped++;continue;}
   if(!await redis('SET',key+':lock',lock,'NX','EX',300)){skipped++;continue;}
   try{
    if(await redis('GET',key+':sent')){skipped++;continue;}
    // Preserve the exact payload and key across retries, including unknown transport outcomes.
    const first=Number(await redis('GET',key+':attempt'));
    if(first&&Date.now()-first>23*3600000){review++;continue;}
    let payload=await redis('GET',key+':payload');
    if(!payload){const codes=validCodes(JSON.parse(await redis('HGET','jukka:weekly:codes',id)||'[]'));payload=JSON.stringify({from:process.env.REPORT_FROM,to:emails[i+1],subject:'주까 주간 리포트 · '+week,text:await composeReport(id,codes,week,deadline)});await redis('SET',key+':payload',payload);}
    // Recheck consent immediately before the external send.
    if(await redis('HGET','jukka:weekly',id)!==JSON.parse(payload).to){skipped++;continue;}
    await redis('SET',key+':attempt',String(Date.now()),'NX');
    const response=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(20000),headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'weekly-'+week+'-'+id},body:payload});
    if(!response.ok)throw Error('Mail delivery failed');
    await redis('SET',key+':sent',JSON.stringify({at:new Date().toISOString(),response:await response.json()}));sent++;
   }catch{failed++;}finally{await redis('EVAL',"if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) else return 0 end",1,key+':lock',lock);}
  }
  return res.status(failed||review?207:200).json({sent,failed,skipped,review,week});
 }catch{return res.status(502).json({error:'Weekly report unavailable'});}
}
