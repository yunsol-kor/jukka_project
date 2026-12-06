import directory from '../../shared/domestic.json' with {type:'json'};
const byCode=new Map(directory.map(row=>[row.code,row]));
export function mentionsCompany(company,article){if(typeof article.stockCode==='string'&&article.stockCode===company.code)return true;const text=(article.title||'')+' '+(article.description||'');if(company.name.length>2)return text.includes(company.name);const escaped=company.name.replace(/[.*+?^${}()|[]\\]/g,'\\$&');return new RegExp('(?<![가-힣A-Za-z0-9])'+escaped+'(?![가-힣A-Za-z0-9])').test(text);}
export function balancedCompanies(articles,limit=24){
 const candidates=directory.map(row=>({row,articles:articles.filter(article=>mentionsCompany(row,article))})).filter(entry=>entry.articles.length);
 // Cap mention counts: repeated coverage must not crowd out a well-sourced company.
 candidates.sort((a,b)=>Math.min(2,b.articles.length)-Math.min(2,a.articles.length)||Math.max(...b.articles.map(r=>Date.parse(r.date)||0))-Math.max(...a.articles.map(r=>Date.parse(r.date)||0))||a.row.code.localeCompare(b.row.code));
 const markets=new Map();for(const entry of candidates){const key=entry.row.market;if(!markets.has(key))markets.set(key,[]);markets.get(key).push(entry.row);}
 const result=[],industries=new Map();while(result.length<limit&&[...markets.values()].some(list=>list.length)){for(const list of markets.values()){if(!list.length||result.length>=limit)continue;const index=list.findIndex(row=>(industries.get(row.industry)||0)<2);const [row]=list.splice(index<0?0:index,1);result.push(row);industries.set(row.industry,(industries.get(row.industry)||0)+1);}}
 return result;
}
export function discoverySeeds(articles,rankings,limit=20){const selected=balancedCompanies(articles,8),seen=new Set(selected.map(r=>r.code));
 for(const position of [0,3,9,19,39,59])for(const ranking of rankings){const raw=ranking?.rows?.[position],row=byCode.get(raw?.code);if(row&&!seen.has(row.code)&&Number.isFinite(raw.price)&&raw.price>0){selected.push(row);seen.add(row.code);if(selected.length>=limit)return selected;}}
 return selected;
}
export function balancedEvidence(articles,limit=100){
 const companies=balancedCompanies(articles,24),chosen=[],used=new Set();
 const add=row=>{if(row.url&&!used.has(row.url)&&chosen.length<limit){chosen.push(row);used.add(row.url);}};
 // Each represented company gets its first two distinct articles before fill.
 for(const round of [0,1])for(const company of companies){const rows=articles.filter(row=>mentionsCompany(company,row));if(rows[round])add(rows[round]);}
 const days=new Map();for(const row of articles){const day=new Date(Date.parse(row.date)+9*3600000).toISOString().slice(0,10);if(!days.has(day))days.set(day,[]);days.get(day).push(row);}
 for(let round=0;chosen.length<limit;round++){let found=false;for(const rows of days.values()){if(rows[round]){add(rows[round]);found=true;}}if(!found)break;}
 return chosen;
}
