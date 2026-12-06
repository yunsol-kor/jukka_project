export function monthlyReference(bars,now=new Date()){
 const day=new Date(now.getTime()+9*3600000).toISOString().slice(0,10),cutoff=new Date(day+'T00:00:00Z'),date=cutoff.getUTCDate();cutoff.setUTCDate(1);cutoff.setUTCMonth(cutoff.getUTCMonth()-1);cutoff.setUTCDate(Math.min(date,new Date(Date.UTC(cutoff.getUTCFullYear(),cutoff.getUTCMonth()+1,0)).getUTCDate()));
 const from=cutoff.toISOString().slice(0,10),valid=bars.filter(b=>/^\d{4}-\d{2}-\d{2}$/.test(b.date)&&b.date<=day&&Number.isFinite(b.close)&&b.close>0).sort((a,b)=>a.date.localeCompare(b.date)),base=valid.filter(b=>b.date<=from).at(-1);
 return base&&valid.at(-1)?.date>from?{baselineDate:base.date,baselineClose:base.close,cutoff:from}:null;
}