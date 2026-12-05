import type { Stock } from './data';
export type PriceBar = { date: string; open: number; high: number; low: number; close: number; volume?: number };
export const pricePeriods = ['1주', '1개월', '3개월', '6개월', '1년'] as const;
export type PricePeriod = typeof pricePeriods[number];
// 외부 시세를 사용하지 않는 고정 합성 OHLC. 마지막 종가는 기업 화면의 예시 가격과 같다.
export function priceHistory(stock: Pick<Stock, 'code' | 'price'>): PriceBar[] {
 const seed = [...stock.code].reduce((sum, char) => sum + char.charCodeAt(0), 0);
 const days: string[] = [];
 const date = new Date('2024-12-30T00:00:00Z');
 while (days.length < 260) {
  if (date.getUTCDay() !== 0 && date.getUTCDay() !== 6) days.unshift(date.toISOString().slice(0, 10));
  date.setUTCDate(date.getUTCDate() - 1);
 }
 const raw = days.map((_, i) => 1 + .09 * Math.sin(i * .15 + seed) + .035 * Math.sin(i * .71 + seed) + .0005 * i);
 const scale = stock.price / raw.at(-1)!;
 const round = (n: number) => Math.round(n / 10) * 10;
 return days.map((day, i) => {
  const close = i === days.length - 1 ? stock.price : round(raw[i] * scale);
  const previous = i ? round(raw[i - 1] * scale) : round(close * .995);
  const open = round(previous * (1 + .006 * Math.sin(i + seed)));
  const margin = Math.max(10, round(close * (.004 + .003 * Math.abs(Math.cos(i + seed)))));
  return { date: day, open, high: Math.max(open, close) + margin, low: Math.min(open, close) - margin, close };
 });
}
export function periodBars(history: PriceBar[], period: PricePeriod): PriceBar[] {
 const last=history.at(-1);if(!last)return [];
 const cutoff=new Date(last.date+'T00:00:00Z');
 if(period==='1주')cutoff.setUTCDate(cutoff.getUTCDate()-7);
 else {const day=cutoff.getUTCDate();cutoff.setUTCDate(1);cutoff.setUTCMonth(cutoff.getUTCMonth()-({'1개월':1,'3개월':3,'6개월':6,'1년':12}[period]));const limit=new Date(Date.UTC(cutoff.getUTCFullYear(),cutoff.getUTCMonth()+1,0)).getUTCDate();cutoff.setUTCDate(Math.min(day,limit));}
 const selected=history.filter(b=>b.date>cutoff.toISOString().slice(0,10));
 if (period !== '1년') return selected;
 // 1년은 주 단위 봉으로 묶어 작은 화면에서도 읽을 수 있게 한다.
 const weeks: PriceBar[] = [];
 for (let i = 0; i < selected.length; i += 5) {
  const week = selected.slice(i, i + 5);
  weeks.push({ date: week.at(-1)!.date, open: week[0].open, close: week.at(-1)!.close, high: Math.max(...week.map(p => p.high)), low: Math.min(...week.map(p => p.low)), ...(week.every(p=>p.volume!==undefined)?{volume:week.reduce((n,p)=>n+p.volume!,0)}:{}) });
 }
 return weeks;
}
