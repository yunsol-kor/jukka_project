const endpoint = 'https://apis.data.go.kr/1160100/GetStockSecuritiesInfoService_V2/getStockPriceInfo_V2';
const micByMarket = { KOSPI: 'XKRX', KOSDAQ: 'XKOS', KONEX: 'XKON' };
const codePattern = /^[0-9A-Z]{6}$/;
const marketAliases = { '유가증권':'KOSPI', '코스피':'KOSPI', '코스닥':'KOSDAQ', '코넥스':'KONEX' };
function marketOf(row) {
  const labels = [row.mrktCls, row.mrktCtg].filter(Boolean);
  for (const label of labels) {
    const name = String(label).trim().replace(/\s+/g, '').toUpperCase().replace(/시장$/, '');
    const market = marketAliases[name] ?? name;
    if (Object.hasOwn(micByMarket, market)) return market;
  }
}
const normalizeCode = value => String(value ?? '').trim().toUpperCase().replace(/^A(?=[0-9A-Z]{6}$)/, '').replace(/^([0-9]{1,5})$/, code => code.padStart(6, '0'));

function dateBefore(days) {
  const date = new Date(Date.now() - days * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(date).replaceAll('-', '');
}

async function getRows(key, fields) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({ serviceKey: key, resultType: 'json', pageNo: '1', ...fields });
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('Public stock data unavailable');
  const payload = await response.json();
  const data = payload.response ?? payload;
  if (!['0', '00', '0000'].includes(String(data?.header?.resultCode))) throw new Error('Public stock data unavailable');
  const items = data.body?.items;
  const rows = (Array.isArray(items) ? items : items?.item) ?? [];
  return Array.isArray(rows) ? rows : [rows];
}

export async function searchPublicStocks(key, query) {
  const term = query.normalize('NFKC').trim().toUpperCase();
  const filter = /^[0-9][0-9A-Z]{1,5}$/.test(term) ? { likeSrtnCd: term } : { likeItmsNm: term };
  const rows = await getRows(key, { ...filter, beginBasDt: dateBefore(20), numOfRows: '500' });
  const seen = new Set();
  return rows.flatMap(row => {
    const code = normalizeCode(row.srtnCd);
    const market = marketOf(row);
    if (!codePattern.test(code) || !Object.hasOwn(micByMarket, market) || !row.itmsNm || seen.has(code)) return [];
    seen.add(code);
    return [{ code, name: row.itmsNm, market, mic: micByMarket[market] }];
  }).sort((a, b) => Number(b.code === term) - Number(a.code === term)).slice(0, 8);
}

export async function publicStockBars(key, code, mic) {
  const rows = await getRows(key, { likeSrtnCd: code, beginBasDt: dateBefore(385), numOfRows: '400' });
  const bars = new Map();
  const today = dateBefore(0);
  for (const row of rows) {
    const market = marketOf(row);
    if (normalizeCode(row.srtnCd) !== code || (market && micByMarket[market] !== mic)) continue;
    const day = String(row.basDt);
    if (!/^\d{8}$/.test(day) || day > today) continue;
    const [open, high, low, close] = [row.mkp, row.hipr, row.lopr, row.clpr].map(Number);
    if (![open, high, low, close].every(value => Number.isFinite(value) && value > 0)) continue;
    const date = day.slice(0, 4) + '-' + day.slice(4, 6) + '-' + day.slice(6);
    bars.set(date, { date, open, high, low, close });
  }
  return [...bars.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-260);
}
