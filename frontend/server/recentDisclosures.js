import { briefPeriod } from './briefPeriod.js';
import { companies } from './research.js';

const cache = new Map();
const marketClass = {KOSPI: 'Y', KOSDAQ: 'K', KONEX: 'N'};

async function loadPublicFilings(code, period) {
  const filings = new Map();
  const signal = AbortSignal.timeout(10000);
  let previousTail;
  for (let page = 1; page <= 20; page++) {
    const response = await fetch(`https://m.stock.naver.com/api/stock/${code}/disclosure?page=${page}&pageSize=50`, {signal});
    if (!response.ok) throw Error('Public disclosures unavailable');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw Error('Invalid public disclosures');
    if (!rows.length) return [...filings.values()];
    let oldest;
    for (const row of rows) {
      const date = typeof row.datetime === 'string' ? row.datetime.slice(0,10) : '';
      if (row.itemCode !== code || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date))
        || !/^\d+$/.test(String(row.disclosureId)) || typeof row.title !== 'string' || !row.title.trim()) {
        throw Error('Invalid public disclosure row');
      }
      if (!oldest || date < oldest) oldest = date;
      if (date < period.start || date > period.end) continue;
      filings.set(String(row.disclosureId), {code, title:row.title, date,
        url:`https://m.stock.naver.com/domestic/stock/${code}/notice/${row.disclosureId}`,
        publisher:'네이버페이 증권 · 거래소 공시'});
    }
    if (oldest < period.start || rows.length < 50) return [...filings.values()].sort((a,b)=>b.date.localeCompare(a.date));
    const tail = String(rows.at(-1).disclosureId);
    if (tail === previousTail) throw Error('Repeated public disclosure page');
    previousTail = tail;
  }
  throw Error('Incomplete public disclosures');
}

async function loadFilings(period, scope) {
  const start = period.start.replaceAll('-', '');
  const end = period.end.replaceAll('-', '');
  async function page(pageNo) {
    const url = new URL('https://opendart.fss.or.kr/api/list.json');
    url.search = new URLSearchParams({
      crtfc_key: process.env.DART_API_KEY, ...scope, bgn_de: start, end_de: end,
      sort: 'date', sort_mth: 'desc', page_count: '100', page_no: String(pageNo),
    });
    const response = await fetch(url, {signal: AbortSignal.timeout(8000)});
    if (!response.ok) throw Error('DART unavailable');
    const data = await response.json();
    if (pageNo === 1 && data.status === '013') return {list: [], total_page: 1};
    if (data.status !== '000' || !Array.isArray(data.list) || !Number.isInteger(+data.total_page) || +data.total_page < pageNo) {
      throw Error('Invalid DART response');
    }
    return data;
  }

  const first = await page(1);
  const rows = [...first.list];
  for (let next = 2; next <= first.total_page; next += 4) {
    const batch = Array.from({length: Math.min(4, first.total_page - next + 1)}, (_, i) => page(next + i));
    for (const result of await Promise.all(batch)) rows.push(...result.list);
  }
  const filings = new Map();
  for (const {stock_code: code, report_nm: title, rcept_dt: day, rcept_no: receipt} of rows) {
    if (!/^\d{8}$/.test(day) || day < start || day > end || !/^\d{14}$/.test(receipt) || !title) continue;
    const date = day.slice(0, 4) + '-' + day.slice(4, 6) + '-' + day.slice(6);
    filings.set(receipt, {code, title, date, url: 'https://dart.fss.or.kr/dsaf001/main.do?rcpNo=' + receipt});
  }
  return [...filings.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export async function recentDisclosures(stock, period = briefPeriod()) {
  const publicSource = !process.env.DART_API_KEY?.trim();
  const corporation = companies[stock.code]?.[1];
  const market = marketClass[stock.market];
  const scope = corporation ? {corp_code: corporation} : market ? {corp_cls: market} : {};
  const key = [publicSource ? 'naver:'+stock.code : corporation || market || 'all',period.start,period.end].join(':');
  let entry = cache.get(key);
  if (!entry || entry.end !== period.end || entry.until <= Date.now()) {
    entry = {end: period.end, until: Date.now() + 300000, promise: publicSource ? loadPublicFilings(stock.code,period) : loadFilings(period, scope)};
    cache.set(key, entry);
    entry.promise.catch(() => { if (cache.get(key) === entry) cache.delete(key); });
  }
  return {period, rows: (await entry.promise).filter(row => row.code === stock.code)};
}
