import { priceSourceName, PUBLIC_PRICE_DATASET, PUBLIC_PRICE_LICENSE, type PriceSource } from '../marketPrices';
import { useId, useMemo, useState } from 'react';
import { formatPrice, type Stock } from '../data';
import { periodBars, pricePeriods, type PricePeriod, type PriceBar } from '../priceData';
export function PriceChart({ stock, prices, source }: { stock: Pick<Stock, 'name'>; prices: PriceBar[]; source: PriceSource }) {
 const [period, setPeriod] = useState<PricePeriod>('1개월');
 const [active, setActive] = useState<number | null>(null);
 const id = useId();
 const publicData = source === 'data-go-kr';
 const bars = useMemo(() => publicData && period === '1년' ? prices : periodBars(prices, period), [prices, period, publicData]);
 const selected = bars[active ?? bars.length - 1];
 const min = Math.min(...bars.map(b => b.low)), max = Math.max(...bars.map(b => b.high));
 const pad = Math.max((max - min) * .12, 10), bottom = min - pad, top = max + pad;
 const y = (price: number) => 224 - (price - bottom) / (top - bottom) * 204;
 const step = 562 / bars.length, x = (index: number) => 18 + step * (index + .5);
 const diff = bars.at(-1)!.close - bars[0].open, percent = diff / bars[0].open * 100;
 const signed = (value: number) => `${value >= 0 ? '+' : '-'}${formatPrice(Math.abs(value))}`;
 return <section className="price-chart-section" aria-label="주가 차트">
  <div className="price-chart-heading"><h3>주가 흐름</h3><span className={diff >= 0 ? 'up-text' : 'down-text'}>{period} {signed(diff)}원 ({percent >= 0 ? '+' : ''}{percent.toFixed(2)}%)</span></div>
  <div className="price-chart-periods" role="group" aria-label="주가 차트 기간">{pricePeriods.map(p => <button key={p} aria-pressed={period === p} onClick={() => { setPeriod(p); setActive(null); }}>{p}</button>)}</div>
  <div className="price-chart-readout" aria-live="polite"><time>{selected.date}</time><span>시가 <b>{formatPrice(selected.open)}</b></span><span>고가 <b>{formatPrice(selected.high)}</b></span><span>저가 <b>{formatPrice(selected.low)}</b></span><span>종가 <b>{formatPrice(selected.close)}</b></span></div>
  <svg className="price-chart" viewBox="0 0 680 258" role="img" aria-labelledby={`${id}-title`} aria-describedby={`${id}-help`} tabIndex={0}
   onPointerMove={e => { const bounds = e.currentTarget.getBoundingClientRect(); const svgX = (e.clientX - bounds.left) / bounds.width * 680; setActive(Math.max(0, Math.min(bars.length - 1, Math.floor((svgX - 18) / step)))); }}
   onPointerLeave={() => setActive(null)} onBlur={() => setActive(null)}
   onKeyDown={e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setActive(i => Math.max(0, Math.min(bars.length - 1, (i ?? bars.length - 1) + (e.key === 'ArrowLeft' ? -1 : 1)))); } }}>
   <title id={`${id}-title`}>{stock.name} {period} 주가 캔들 차트 · {priceSourceName(source)} 일봉</title>
   {[0,1,2,3].map(i => { const value = bottom + (top - bottom) * i / 3; return <g key={i}><line x1="12" x2="585" y1={y(value)} y2={y(value)} stroke="#e6ebdf" strokeDasharray="3 5"/><text x="600" y={y(value) + 4} className="price-axis">{formatPrice(Math.round(value))}</text></g>; })}
   {bars.map((bar,i) => { const color = bar.close >= bar.open ? '#cc5b50' : '#4f7dbc'; const width = Math.min(step * .58, 14); return <g key={bar.date}><line x1={x(i)} x2={x(i)} y1={y(bar.high)} y2={y(bar.low)} stroke={color} strokeWidth="1.4"/><rect x={x(i) - width / 2} y={Math.min(y(bar.open), y(bar.close))} width={width} height={Math.max(Math.abs(y(bar.open) - y(bar.close)), 1.6)} fill={color} rx="1"/></g>; })}
   {active !== null && <g><line x1={x(active)} x2={x(active)} y1="12" y2="230" stroke="#71846b" strokeDasharray="3 4"/><circle cx={x(active)} cy={y(selected.close)} r="4" fill="#254a36" stroke="white" strokeWidth="2"/></g>}
   <text x="18" y="250" className="price-axis">{bars[0].date}</text><text x="580" y="250" textAnchor="end" className="price-axis">{bars.at(-1)!.date}</text>
  </svg>
  <div className="price-chart-caption"><span><i className="candle-up"/>상승 <i className="candle-down"/>하락 <small>시가 대비</small></span><span>단위: 원 · {period === '1년' && !publicData ? '주봉' : '일봉'} · {priceSourceName(source)}</span></div>
  {publicData && <p className="price-attribution">
    출처 <a href={PUBLIC_PRICE_DATASET} target="_blank" rel="noreferrer">금융위원회 주식시세정보 · 공공데이터포털</a>
    <span>원천 한국거래소(KRX) · 다음 영업일 갱신</span>
    <a href={PUBLIC_PRICE_LICENSE} target="_blank" rel="noreferrer">공공누리 제4유형 (출처표시·상업적 이용금지·변경금지)</a>
  </p>}
  <p id={`${id}-help`} className="price-chart-help">차트를 짚으면 그날 가격을 볼 수 있어요. 키보드는 좌우 방향키로 이동해요.</p>
 </section>;
}
