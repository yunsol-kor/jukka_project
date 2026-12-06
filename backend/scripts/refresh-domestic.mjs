import fs from 'node:fs/promises';
// KRX KIND covers issuers. Join exchange issues (including preferred shares) by code.
const rows = new Map();
for (const [market, kindMarket] of [['KOSPI','stockMkt'],['KOSDAQ','kosdaqMkt']]) {
  const response = await fetch('https://kind.krx.co.kr/corpgeneral/corpList.do?method=download&marketType='+kindMarket);
  if (!response.ok) throw Error('KIND '+response.status);
  const html = new TextDecoder('euc-kr').decode(await response.arrayBuffer());
  const companies = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(match =>
    [...match[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(cell => cell[1].replace(/<[^>]+>/g,'').replaceAll('&amp;','&').trim()));
  if(companies.length<500)throw Error('Incomplete KIND catalog');
  for(const [name,,code,industry,products] of companies) if (/^[0-9][0-9A-Z]{5}$/.test(code)) rows.set(code,{code,name,market,industry,products});
  for(let page=1;;page++) {
    const result=await fetch('https://m.stock.naver.com/api/stocks/marketValue/'+market+'?pageSize=100&page='+page);
    const data=await result.json();
    if(!result.ok||!data.stocks?.length)throw Error('Incomplete issue catalog');
    for(const issue of data.stocks) if(issue.stockEndType==='stock'&&/^[0-9][0-9A-Z]{5}$/.test(issue.itemCode)&&!rows.has(issue.itemCode))
      rows.set(issue.itemCode,{code:issue.itemCode,name:issue.stockName,market,industry:'',products:''});
    if(page*100>=data.totalCount)break;
  }
}
const sorted=[...rows.values()].sort((a,b)=>a.name.localeCompare(b.name,'ko'));
await fs.writeFile(new URL('../../shared/domestic.json',import.meta.url),JSON.stringify(sorted));
const literal=value=>"'"+value.replaceAll("'","''")+"'";
await fs.writeFile(new URL('../supabase/migrations/202612010001_domestic_catalog.sql',import.meta.url),
  'insert into public.stock_catalog(code,name) values\n'+sorted.map(row=>'('+literal(row.code)+','+literal(row.name)+')').join(',\n')+'\non conflict(code) do update set name=excluded.name;\n');
console.log('KOSPI/KOSDAQ issues:',sorted.length);
