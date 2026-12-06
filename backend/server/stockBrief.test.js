import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import market from '../api/market.js';
import {recentDisclosures} from './recentDisclosures.js';

beforeEach(() => {
  vi.useFakeTimers({toFake:['Date']});
  vi.setSystemTime(new Date('2026-01-01T15:10:00Z')); // 1월 2일 00:10 KST
  vi.stubEnv('DART_API_KEY','test-key');
  vi.stubEnv('NAVER_CLIENT_ID','');
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

async function get(topic, code='005930', days='7') {
  const res = {setHeader: vi.fn(), status: vi.fn().mockReturnThis(), json: vi.fn()};
  await market({method:'GET',query:{code, topic, days}}, res);
  return {status:res.status.mock.calls[0]?.[0] ?? 200, body:res.json.mock.calls[0][0]};
}

it('뉴스 다음 페이지와 한국 날짜 경계를 적용하고 링크 중복을 제거한다', async () => {
  const article = (title, datetime, id) => ({title, datetime, officeId:'001', articleId:id});
  const pages = [
    [article('다른 회사', '202601020010', '1')],
    [article('삼성전자 첫날', '2025-12-26T15:00:00Z', '2'), article('삼성전자 첫날', '2025-12-26T15:00:00Z', '2'),
      article('삼성전자 오늘', '20260102000958', '3'), article('삼성전자 다음 날', '202601030000', '4')],
    [article('삼성전자 기간 밖', '2025-12-26T14:59:59Z', '5')],
  ];
  const fetcher = vi.fn(async url => {
    const page = Number(new URL(url).searchParams.get('page'));
    return Response.json([{items:pages[page-1]}]);
  });
  vi.stubGlobal('fetch', fetcher);
  const {status,body} = await get('news');
  expect(status).toBe(200);
  expect(fetcher).toHaveBeenCalledTimes(3);
  expect(body.period).toEqual({start:'2025-12-27',end:'2026-01-02'});
  expect(body.rows.map(row=>row.title)).toEqual(['삼성전자 오늘','삼성전자 첫날']);
  expect(body.rows[0].url).toBe('https://n.news.naver.com/mnews/article/001/3');
});

it('회사 고유번호와 7일 범위로 공시 전체 페이지를 읽고 실제 접수일을 유지한다', async () => {
  const filing = (day, no, code='005930') => ({rcept_dt:day, rcept_no:day+no, stock_code:code, report_nm:'주요사항보고'});
  const fetcher = vi.fn(async url => {
    expect(url.searchParams.get('bgn_de')).toBe('20251227');
    expect(url.searchParams.get('end_de')).toBe('20260102');
    expect(url.searchParams.get('corp_code')).toBe('00126380');
    const first = url.searchParams.get('page_no') === '1';
    return Response.json({status:'000', total_page:2, list:first
      ? [filing('20251227','000001'), filing('20251226','000002')]
      : [filing('20260102','000003'), filing('20251227','000001'), filing('20260103','000004'), filing('20260102','000005','000660')]});
  });
  vi.stubGlobal('fetch',fetcher);
  const [a,b] = await Promise.all([get('disclosures'),get('disclosures')]);
  expect(a).toEqual(b);
  expect(a.status).toBe(200);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(a.body.rows.map(row=>row.date)).toEqual(['2026-01-02','2025-12-27']);
  expect(a.body.rows[1].url).toContain('20251227000001');
});

it('종목 뉴스 제공처가 응답하지 않으면 같은 기간 RSS의 해당 종목 기사만 표시한다', async () => {
  vi.stubGlobal('fetch', vi.fn(async url => {
    if (String(url).includes('m.stock.naver.com')) return new Response(null, {status:503});
    const item = (title, date, id) => '<item><title>'+title+'</title><pubDate>'+date+'</pubDate><link>https://example.org/'+id+'</link></item>';
    return new Response('<rss>'+item('삼성전자 주가 상승','2025-12-27T00:00:00+09:00',1)
      + item('삼성전자 주가 하락','2025-12-26T23:59:00+09:00',2) + item('현대차 주가 상승','2026-01-02T00:00:00+09:00',3)+'</rss>');
  }));
  const {status,body} = await get('news');
  expect(status).toBe(200);
  expect(body.rows.map(row=>row.title)).toEqual(['삼성전자 주가 상승']);
});

it('시장별 공시 조회의 오류를 다시 시도하고 정상 빈 결과를 구분한다', async () => {
  let status = '020';
  const fetcher = vi.fn(async url => {
    expect(url.searchParams.get('corp_cls')).toBe('K');
    return Response.json({status});
  });
  vi.stubGlobal('fetch',fetcher);
  expect((await get('disclosures','060310')).status).toBe(503);
  status = '013';
  const [a,b] = await Promise.all(['060310','069540'].map(code=>recentDisclosures({code,market:'KOSDAQ'})));
  expect(a.rows).toEqual([]);
  expect(b.rows).toEqual([]);
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it('7일과 30일 공시 캐시를 분리하고 선택 기간을 제공처 요청에 반영한다',async()=>{
  vi.setSystemTime(new Date('2026-02-01T00:00:00Z'));
  const fetcher=vi.fn(async()=>Response.json({status:'013'}));
  vi.stubGlobal('fetch',fetcher);
  const short=await get('disclosures','005930','7');
  const long=await get('disclosures','005930','30');
  expect(short.body.period).toEqual({start:'2026-01-26',end:'2026-02-01'});
  expect(long.body.period).toEqual({start:'2026-01-03',end:'2026-02-01'});
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(fetcher.mock.calls[1][0].searchParams.get('bgn_de')).toBe('20260103');
});

it('DART 키가 없으면 종목별 공개 거래소 공시를 페이지 조회하고 기간·출처·원문 링크를 유지한다', async()=>{
  vi.stubEnv('DART_API_KEY','');
  vi.setSystemTime(new Date('2026-03-10T00:00:00Z'));
  const row=(id,date,code='005930')=>({itemCode:code,disclosureId:id,title:'거래소 공시 '+id,datetime:date+'T16:00:00'});
  const fetcher=vi.fn(async input=>{
    const url=new URL(input);
    expect(url.pathname).toBe('/api/stock/005930/disclosure');
    return Response.json(url.searchParams.get('page')==='1'
      ? Array.from({length:50},(_,i)=>row(100+i,'2026-03-10'))
      : [row(100,'2026-03-10'),row(200,'2026-03-04'),row(201,'2026-03-03'),row(202,'2026-03-11')]);
  });
  vi.stubGlobal('fetch',fetcher);
  const result=await get('disclosures');
  expect(result.status).toBe(200);
  expect(result.body.rows).toHaveLength(51);
  expect(result.body.rows.at(-1)).toMatchObject({date:'2026-03-04',publisher:'네이버페이 증권 · 거래소 공시',url:'https://m.stock.naver.com/domestic/stock/005930/notice/200'});
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it('공개 공시 제공처 실패는 빈 결과로 숨기지 않고 재시도하며 종목·기간 캐시를 분리한다',async()=>{
  vi.stubEnv('DART_API_KEY','');
  vi.setSystemTime(new Date('2026-04-10T00:00:00Z'));
  const fetcher=vi.fn().mockResolvedValueOnce(new Response(null,{status:503})).mockImplementation(async()=>Response.json([]));
  vi.stubGlobal('fetch',fetcher);
  expect((await get('disclosures')).status).toBe(503);
  expect((await get('disclosures')).body.rows).toEqual([]);
  await get('disclosures');
  await get('disclosures','000660');
  await get('disclosures','005930','30');
  expect(fetcher).toHaveBeenCalledTimes(4);
});

it('공개 공시의 다른 종목 응답이나 비정상 본문을 정상 조회로 표시하지 않는다',async()=>{
  vi.stubEnv('DART_API_KEY','');
  vi.setSystemTime(new Date('2026-05-10T00:00:00Z'));
  vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(Response.json({error:'unavailable'}))
    .mockResolvedValueOnce(Response.json([{itemCode:'000660',disclosureId:123,title:'다른 기업',datetime:'2026-05-10T10:00:00'}])));
  expect((await get('disclosures')).status).toBe(503);
  expect((await get('disclosures')).status).toBe(503);
});
