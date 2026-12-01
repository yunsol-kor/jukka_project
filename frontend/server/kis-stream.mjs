import http from 'node:http';
// Run on a persistent Node 22+ host. Never expose broker credentials to the browser.
const {KIS_APP_KEY,KIS_APP_SECRET,STREAM_TOKEN}=process.env;
if(!KIS_APP_KEY||!KIS_APP_SECRET||!STREAM_TOKEN)throw Error('KIS_APP_KEY, KIS_APP_SECRET, STREAM_TOKEN required');
const entries=new Map();
async function connect(code){
 const response=await fetch('https://openapi.koreainvestment.com:9443/oauth2/Approval',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({grant_type:'client_credentials',appkey:KIS_APP_KEY,secretkey:KIS_APP_SECRET}),signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('Approval failed');
 const {approval_key}=await response.json();
 if(!approval_key)throw Error('Approval missing');
 const socket=new WebSocket('ws://ops.koreainvestment.com:21000');
 const entry={socket,touched:Date.now(),data:null};entries.set(code,entry);
 socket.onopen=()=>socket.send(JSON.stringify({header:{approval_key,custtype:'P',tr_type:'1','content-type':'utf-8'},body:{input:{tr_id:'H0STCNT0',tr_key:code}}}));
 socket.onmessage=event=>{
  const raw=String(event.data);
  if(raw.startsWith('{')){const message=JSON.parse(raw);if(message.header?.tr_id==='PINGPONG')socket.send(raw);return;}
  const [,tr,,payload]=raw.split('|');if(tr!=='H0STCNT0')return;
  const fields=payload.split('^');const price=Number(fields[2]);
  if(fields[0]!==code||!Number.isFinite(price)||price<=0)return;
  const now=new Date();const date=new Date(now.getTime()+9*3600000).toISOString().slice(0,10);
  entry.data={price,change:Number(fields[5]),difference:Number(fields[4]),timestamp:date+'T'+fields[1].replace(/(..)(..)(..)/,'$1:$2:$3')+'+09:00',source:'kis',marketStatus:'OPEN'};
 };
 socket.onclose=()=>entries.delete(code);
 socket.onerror=()=>socket.close();
 return entry;
}
const pending=new Map();
http.createServer(async(req,res)=>{
 res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
 if(req.headers.authorization!=='Bearer '+STREAM_TOKEN){res.writeHead(401);return res.end('{}');}
 const code=new URL(req.url,'http://localhost').searchParams.get('code');
 if(!/^\d{6}$/.test(code||'')){res.writeHead(400);return res.end('{}');}
 try{
 let entry=entries.get(code);
 if(!entry){if(!pending.has(code))pending.set(code,connect(code).finally(()=>pending.delete(code)));entry=await pending.get(code);}
 entry.touched=Date.now();
 if(!entry.data||Date.now()-new Date(entry.data.timestamp).getTime()>30000){res.writeHead(503);return res.end('{}');}
 res.end(JSON.stringify(entry.data));
 }catch{res.writeHead(502);res.end('{}');}
}).listen(Number(process.env.PORT)||8787,'127.0.0.1');
setInterval(()=>{for(const [code,entry]of entries)if(Date.now()-entry.touched>30000){entry.socket.close();entries.delete(code);}},10000);
