import { redis, canMail } from '../server/services.js';
import { companies, headlines, analyze } from '../server/research.js';
export default async function handler(req,res) {
  if (!process.env.CRON_SECRET || req.headers.authorization !== 'Bearer '+process.env.CRON_SECRET) return res.status(401).end();
  if (!canMail()) return res.status(503).end();
  try {
    const day = new Date().toISOString().slice(0,10);
    const emails = await redis('HGETALL','jukka:weekly');
    if (!emails.length) return res.json({sent:0});
    const key = 'jukka:weekly:report:'+day;
    let report = await redis('GET',key);
    if (!report) {
      const sections = [];
      for (const [name] of Object.values(companies)) {
        const rows = (await headlines(name)).filter(row=>Date.parse(row.date)>=Date.now()-7*86400000);
        if (rows.length) sections.push(name+'\n'+await analyze(name,rows)+'\n'+rows.map((r,i)=>(i+1)+'. '+r.title+' '+r.url).join('\n'));
      }
      if (!sections.length) throw new Error();
      report = sections.join('\n\n')+'\n\n구독 관리: '+process.env.APP_ORIGIN+' → 주간 리포트';
      await redis('SET',key,report,'EX',86400);
    }
    let sent = 0;
    for (let i=0;i<emails.length;i+=2) {
      const id = emails[i];
      if (await redis('SISMEMBER',key+':sent',id)) continue;
      const response = await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'weekly-'+day+'-'+id},body:JSON.stringify({from:process.env.REPORT_FROM,to:emails[i+1],subject:'주까 주간 기업 리서치 · '+day,text:report})});
      if (!response.ok) throw new Error();
      await redis('SADD',key+':sent',id);
      await redis('EXPIRE',key+':sent',604800);
      sent++;
    }
    return res.json({sent});
  } catch {return res.status(502).end();}
}
