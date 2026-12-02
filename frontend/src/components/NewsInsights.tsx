import { CommunityBrief, RecentBrief } from './StockBrief';
import { useState } from 'react';
import type { Stock } from '../data';

import { WeeklyReport } from './WeeklyReport';
import {StockNewsAnalysis} from './StockNewsAnalysis';


const sections = ['커뮤니티 분석', '뉴스 분석', '주간 리포트'] as const;
export function NewsInsights({stock}:{stock:Pick<Stock,'code'|'name'>}) {
  const [section,setSection] = useState<string>(sections[0]);
  const [days,setDays] = useState(7);
  return <>
   <section className="market-desk" id="market-desk" aria-label="종목 브리핑">
    <div className="desk-heading"><h2>종목 브리핑</h2></div>
    <label className="brief-period">브리핑 기간 <select aria-label="브리핑 기간" value={days} onChange={event=>setDays(Number(event.target.value))}>{[7,14,30].map(value=><option key={value} value={value}>최근 {value}일</option>)}</select></label>
    <div className="desk-content"><RecentBrief code={stock.code} days={days}/></div>
   </section>
   <section className="market-desk company-insights" aria-label="기업 뉴스와 커뮤니티">
    <div className="desk-heading"><h2>기업 뉴스·인사이트</h2></div>
    <div className="desk-nav" role="group" aria-label="기업 소식 메뉴">{sections.map(name=><button key={name} aria-pressed={section===name} onClick={()=>setSection(name)}>{name}</button>)}</div>
    <div className="desk-content"><MarketSection key={stock.code+section+days} stock={stock} section={section} days={days}/></div>
   </section>
  </>;
}
function MarketSection({stock,section,days}:{stock:Pick<Stock,'code'|'name'>;section:string;days:number}) {
  if(section==='커뮤니티 분석') return <CommunityBrief code={stock.code}/>;
  if(section==='뉴스 분석') return <StockNewsAnalysis stock={stock} days={days}/>;
  return <WeeklyReport stock={stock}/>;
}
