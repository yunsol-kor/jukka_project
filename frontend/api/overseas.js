export default async function handler(req,res) {
  const symbol=req.query.symbol;
  if(req.method!=='GET' || !['AAPL','MSFT'].includes(symbol))return res.status(400).end();
  const cik=symbol==='AAPL'?'0000320193':'0000789019';
  let filings=null,quote=null;
  if(process.env.SEC_USER_AGENT) {
    try {
      const r=await fetch('https://data.sec.gov/submissions/CIK'+cik+'.json',{headers:{'User-Agent':process.env.SEC_USER_AGENT}});
      const recent=(await r.json()).filings.recent;
      filings=recent.form.flatMap((form,i)=>['10-Q','10-K'].includes(form)?[{form,date:recent.filingDate[i],url:'https://www.sec.gov/Archives/edgar/data/'+Number(cik)+'/'+recent.accessionNumber[i].replaceAll('-','')+'/'+recent.primaryDocument[i]}]:[]).slice(0,3);
    } catch { /* The company filing index remains available. */ }
  }
  if(process.env.TWELVE_DATA_KEY) {
    try {
      const params=new URLSearchParams({symbol,apikey:process.env.TWELVE_DATA_KEY});
      const r=await fetch('https://api.twelvedata.com/quote?'+params);
      const data=await r.json();
      if(Number(data.close)>0 && data.datetime)quote={price:Number(data.close),date:data.datetime};
    } catch { /* Display the labeled example quote. */ }
  }
  res.setHeader('Cache-Control','public, s-maxage=900');
  return res.json({filings,quote});
}
