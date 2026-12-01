import { useEffect, useId, useRef, useState } from 'react';
import { Search as SearchIcon, ArrowUpRight, X } from 'lucide-react';
import { PUBLIC_PRICE_DATASET, PUBLIC_PRICE_LICENSE } from '../marketPrices';
import {directory} from '../domestic';
import { stocks, type Stock } from '../data';

export type ListedStock = { code: string; name: string; market: string; mic: string };

const aliases: Record<string,string> = {삼전:'005930',삼전우:'005935',하닉:'000660',네이버:'035420',현차:'005380',엘엔솔:'373220'};
export function Search({ onSelect, onListedSelect, recent=[] }: {
  recent?: ListedStock[];
  onSelect: (stock: Stock) => void;
  onListedSelect: (stock: ListedStock) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [remote, setRemote] = useState<{ query: string; rows: ListedStock[]; unavailable: boolean; source?: string }>();
  const typed = query.normalize('NFKC').trim();
  const term = Object.hasOwn(aliases,typed) ? aliases[typed] : typed;
  const normalized = term.replace(/\s+/g, '').toLowerCase();
  const staticPreview = location.protocol === 'file:';
  const canQuery = /[가-힣]/.test(term) || term.length >= 2;
  const local = stocks.filter(stock => /^\d{6}$/.test(stock.code)
    && (stock.name.replace(/\s+/g, '').toLowerCase().includes(normalized) || stock.code.includes(normalized)));
  const [attempt, setAttempt] = useState(0);
  const extra = remote?.query === term
    ? remote.rows.filter(row => !local.some(stock => stock.code === row.code))
      .map(row => stocks.find(stock => stock.code === row.code) ?? row)
    : [];
  const found=new Set([...local,...extra].map(row=>row.code));
  const catalogMatches=normalized?directory.filter(row=>!found.has(row.code)&&(row.name.replace(/\s+/g,'').toLowerCase().includes(normalized)||row.code.toLowerCase().includes(normalized))).slice(0,15):[];
  const results = !term && recent.length ? recent : [...local, ...extra,...catalogMatches];
  const pending = canQuery && !staticPreview && remote?.query !== term;
  const unavailable = remote?.query === term && remote.unavailable;
  useEffect(() => {
    if (!open || !canQuery || staticPreview) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch('/api/stocks?q=' + encodeURIComponent(term), { signal: controller.signal });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!Array.isArray(data.rows)) throw new Error();
        if (!controller.signal.aborted) setRemote({ query: term, rows: data.rows, unavailable: false, source: data.source });
      } catch {
        if (!controller.signal.aborted) setRemote({ query: term, rows: [], unavailable: true });
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [open, term, canQuery, staticPreview, attempt]);

  function choose(stock: Stock | ListedStock) {
    if ('mic' in stock) onListedSelect(stock);
    else onSelect(stock);
    input.current?.focus({ preventScroll: true });
    setOpen(false);
    setQuery('');
    setActive(0);
  }

  return <div className="search-container" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false);
  }}>
    <SearchIcon size={18} className="search-icon" />
    <input ref={input} aria-label="종목 검색" role="combobox" aria-autocomplete="list" aria-controls={open ? id : undefined}
      aria-expanded={open} aria-activedescendant={open && results[active] ? id + '-' + active : undefined}
      placeholder="종목명·별칭·코드 검색" onClick={() => setOpen(true)} value={query} onFocus={() => setOpen(true)}
      onChange={event => { setQuery(event.target.value); setOpen(true); setActive(0); }}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Escape') setOpen(false);
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          if (!open) { setOpen(true); setActive(0); return; }
          setActive(index => Math.max(0, Math.min(index + (event.key === 'ArrowDown' ? 1 : -1), results.length - 1)));
        }
        if (event.key === 'Enter' && open && results[active]) choose(results[active]);
        else if (event.key === 'Enter' && unavailable) { setRemote(undefined); setAttempt(n => n + 1); }
      }} />
    {query && <button className="search-clear" aria-label="검색어 지우기" onClick={() => { setQuery(''); setActive(0); input.current?.focus(); setOpen(true); }}><X size={15} /></button>}
    {open && <div className="search-results">
      <p>{term ? '검색 결과' : recent.length ? '최근 본 종목' : '둘러볼 종목'}</p>
      <div role="listbox" id={id} aria-label="종목 검색 결과">{results.map((stock, index) => {
        const listed = 'mic' in stock;
        return <button type="button" tabIndex={-1} role="option" aria-selected={index === active} id={id + '-' + index} key={stock.code}
          onMouseDown={event => event.preventDefault()} onClick={() => choose(stock)}>
          <span className="company-mark small" style={{ background: listed ? '#ebf1e8' : stock.color }} aria-hidden="true">{listed ? stock.name.slice(0, 1) : stock.initial}</span>
          <span>{stock.name}<small>{stock.code} · {listed ? stock.market : stock.sector}</small></span><ArrowUpRight size={17} />
        </button>;
      })}</div>
      {!!extra.length && remote?.source === 'data-go-kr' && <p className="search-attribution">
        <a href={PUBLIC_PRICE_DATASET} target="_blank" rel="noreferrer">금융위원회 주식시세정보</a> · <a href={PUBLIC_PRICE_LICENSE} target="_blank" rel="noreferrer">공공누리 제4유형</a>
      </p>}
      {pending && <p className="search-state" role="status">전체 상장종목을 조회 중이에요.</p>}
      {unavailable && <div className="search-state" role="status">
        <strong>전체 종목 조회에 연결할 수 없어요.</strong>
        <button type="button" onClick={() => { setRemote(undefined); setAttempt(n => n + 1); input.current?.focus(); }}>다시 조회</button>
      </div>}
      {staticPreview && term && <p className="search-state">전체 종목 검색은 <a href="http://localhost:5173">로컬 개발 서버</a>에서 사용할 수 있어요.</p>}
      {!results.length && !pending && !unavailable && !staticPreview && <div className="search-empty">
        <strong>{canQuery ? '검색 결과가 없어요' : '종목명 또는 코드 일부를 입력해 주세요'}</strong>
        <span>{canQuery ? '종목명이나 6자리 코드를 확인해 주세요.' : '코드는 두 자리부터 검색할 수 있어요.'}</span>
      </div>}
    </div>}
  </div>;
}
