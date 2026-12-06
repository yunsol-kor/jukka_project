import {authenticatedUser,redis,shared,canMail} from '../server/services.js';
import {validCodes,unsubscribeUser} from '../server/weeklyReport.js';
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 if(!['GET','POST'].includes(req.method))return res.status(405).end();
 if(!shared())return res.status(503).json({error:'구독 저장소 설정이 필요합니다.'});
 try{
  if(req.query?.unsubscribe){const id=unsubscribeUser(req.query.unsubscribe);if(!id)return res.status(400).send('유효하지 않은 해지 링크입니다.');res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Content-Security-Policy',"default-src 'none'; form-action 'self'; base-uri 'none'");if(req.method==='GET')return res.send('<!doctype html><html lang="ko"><meta name="viewport" content="width=device-width, initial-scale=1"><title>주까 구독 해지</title><h1>주간 리포트 구독 해지</h1><p>아래 버튼을 누르면 이메일 구독이 해지됩니다.</p><form method="post"><button>구독 해지</button></form></html>');await redis('HDEL','jukka:weekly',id);return res.send('<!doctype html><html lang="ko"><meta name="viewport" content="width=device-width, initial-scale=1"><title>구독 해지 완료</title><h1>구독을 해지했습니다.</h1><a href="/">주까로 돌아가기</a></html>');}
  const user=await authenticatedUser(req);if(!user)return res.status(401).end();
  if(req.method==='POST'){
   if(req.headers.origin!==process.env.APP_ORIGIN)return res.status(403).end();
   const body=req.body||{};
   if(body.subscribe!==undefined&&typeof body.subscribe!=='boolean')return res.status(400).end();
   if(body.codes!==undefined&&(!Array.isArray(body.codes)||body.codes.length>50||validCodes(body.codes).length!==new Set(body.codes).size))return res.status(400).end();
   if(body.subscribe===true&&!canMail())return res.status(503).end();
   // The authenticated subject is the only storage key. No client-provided account IDs or emails.
   if(body.codes!==undefined)await redis('HSET','jukka:weekly:codes',user.sub,JSON.stringify(validCodes(body.codes)));
   if(body.subscribe===true)await redis('HSET','jukka:weekly',user.sub,user.email);
   if(body.subscribe===false)await redis('HDEL','jukka:weekly',user.sub);
  }
  return res.json({subscribed:Boolean(await redis('HEXISTS','jukka:weekly',user.sub)),available:canMail(),email:user.email});
 }catch{return res.status(502).json({error:'구독 설정을 처리하지 못했습니다.'});}
}
