import { useState } from 'react';
import { Bookmark, ChevronDown, ListFilter } from 'lucide-react';
import { type Stock } from '../data';

import {directory,company,type Company} from '../domestic';
export function StockRail({ stock, saved, onSelect }: {
  stock: Pick<Stock,'code'|'name'>;
  saved: string[];
  onSelect: (stock: Company) => void;
}) {
  const [filter, setFilter] = useState<'listed' | 'saved'>('listed');
  const [expanded, setExpanded] = useState(false);
  const [limit,setLimit]=useState(8);
  const choices=directory.filter(item=>filter==='listed'||saved.includes(item.code));
  const visible=choices.slice(0,limit).map(company);

  return <aside className="stock-rail" aria-label="종목 탐색">
    <div className="stock-rail-heading">
      <ListFilter size={17} aria-hidden="true" />
      <h2>종목 탐색</h2>
    </div>
    <button className="stock-rail-toggle" onClick={() => setExpanded(value => !value)} aria-expanded={expanded} aria-controls="stock-rail-list">
      <ListFilter size={16} /> 종목 목록 <ChevronDown size={16} />
    </button>
    <div className={expanded ? 'stock-rail-body expanded' : 'stock-rail-body'} id="stock-rail-list">
      <div className="stock-filters" aria-label="종목 필터">
        <button onClick={() => setFilter('listed')} aria-pressed={filter === 'listed'}>국내</button>
        <button onClick={() => setFilter('saved')} aria-pressed={filter === 'saved'}><Bookmark size={13} /> 관심</button>
      </div>
      {visible.length ? <ul>
        {visible.map(item => <li key={item.code}>
          <button className="stock-row" aria-current={stock.code === item.code ? 'true' : undefined} onClick={() => {
            onSelect(item);
            setExpanded(false);
          }}>
            <span className="company-mark small" style={{ background: item.color }} aria-hidden="true">{item.initial}</span>
            <span className="rail-company"><strong>{item.name}</strong><small>{item.code}</small></span>
          </button>
        </li>)}
      {choices.length>limit&&<li><button onClick={()=>setLimit(n=>n+8)}>종목 더보기</button></li>}</ul> : <p className="rail-empty">관심종목을 담으면 여기에 보여요.</p>}
    </div>
  </aside>;
}
