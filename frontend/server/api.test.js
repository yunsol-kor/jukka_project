import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import account from '../api/account.js';
import market from '../api/market.js';
import weekly from '../api/weekly.js';
import stocks, { handleStocks } from '../api/stocks.js';
import { sign } from './services.js';
function response() {
  return {headers:{},code:200,setHeader(k,v){this.headers[k]=v;},status(v){this.code=v;return this;},json(v){this.value=v;},end(){},redirect(status,url){this.code=status;this.url=url;}};
}
beforeEach(()=>{
  for (const [key,value] of Object.entries({APP_ORIGIN:'https://demo.example',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',SESSION_SECRET:'x'.repeat(40)}))vi.stubEnv(key,value);
  vi.stubEnv('VITE_SUPABASE_URL','');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY','');
});
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
it('Google 콜백의 state를 확인하고 검증된 Google 이메일에 세션을 발급한다',async()=>{
  const start=response();
  await account({method:'GET',query:{action:'login'},headers:{}},start);
  const url=new URL(start.url);
  const state=url.searchParams.get('state');
  expect(url.hostname).toBe('accounts.google.com');
  expect(url.searchParams.get('prompt')).toBe('select_account');
  const fetcher=vi.fn().mockResolvedValueOnce(Response.json({access_token:'token'})).mockResolvedValueOnce(Response.json({sub:'a',email_verified:true,email:'test@example.com',given_name:'사용자'}));
  vi.stubGlobal('fetch',fetcher);
  const req={method:'GET',headers:{cookie:'jukka_state='+state},query:{action:'callback',code:'sample',state}};
  const invalid=response();
  await account({...req,query:{...req.query,state:'wrong'}},invalid);
  expect(invalid.url).toBe('/?login=failed');
  expect(fetcher).not.toHaveBeenCalled();
  const callback=response();await account(req,callback);
  const cookie=callback.headers['Set-Cookie'][1];
  expect(cookie).toContain('HttpOnly');
  const profile=response();await account({method:'GET',query:{},headers:{cookie:cookie.split(';')[0]}},profile);
  expect(profile.value.user.email).toBe('test@example.com');
});
it('만료 세션, 외부 도메인 작성, 비인가 주간 발송을 거절한다',async()=>{
  for(const [exp,origin] of [[1,'https://demo.example'],[Date.now()+100000,'https://other.example']]){
    const res=response();
    await market({method:'POST',query:{code:'005930',topic:'analysis'},headers:{origin,cookie:'jukka_session='+sign({exp,sub:'a'})}},res);
    expect(res.code).toBe(403);
  }
  const res=response();await weekly({headers:{}},res);expect(res.code).toBe(401);
});

it('Supabase에서 검증한 Google 계정으로 기존 주간 리포트 구독을 사용한다',async()=>{
  const supabaseUrl = 'https://auth.example/';
  const redisUrl = 'https://redis.example';
  const env = {
    VITE_SUPABASE_URL:supabaseUrl,VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',
    UPSTASH_REDIS_REST_URL:redisUrl,UPSTASH_REDIS_REST_TOKEN:'test',
    NAVER_CLIENT_ID:'test',NAVER_CLIENT_SECRET:'test',RESEND_API_KEY:'test',
    REPORT_FROM:'test@example.com',CRON_SECRET:'test',OPENAI_API_KEY:'test',
  };
  for (const [key,value] of Object.entries(env)) vi.stubEnv(key,value);
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(null,{status:401}))
    .mockResolvedValueOnce(Response.json({
      id:'supabase-user',email:'test@example.com',email_confirmed_at:'2026-12-01',
      identities:[{provider:'google',identity_data:{sub:'google-user'}}],
    }))
    .mockResolvedValueOnce(Response.json({result:1}))
    .mockResolvedValueOnce(Response.json({result:1}));
  vi.stubGlobal('fetch',fetcher);
  const req = {method:'POST',query:{code:'005930',topic:'weekly'},body:{subscribe:true},headers:{
    origin:'https://demo.example',cookie:'jukka_session='+sign({exp:Date.now()+100000,sub:'old-user'}),
  }};

  const missing = response();
  await market(req,missing);
  expect(missing.code).toBe(401);
  expect(fetcher).not.toHaveBeenCalled();

  const invalid = response();
  await market({...req,headers:{...req.headers,authorization:'Bearer invalid'}},invalid);
  expect(invalid.code).toBe(401);
  expect(fetcher).toHaveBeenCalledTimes(1);

  const valid = response();
  await market({...req,headers:{...req.headers,authorization:'Bearer valid'}},valid);
  expect(fetcher.mock.calls[1][0]).toBe(supabaseUrl+'auth/v1/user');
  expect(fetcher.mock.calls[1][1].headers).toEqual({authorization:'Bearer valid',apikey:'sb_publishable_test'});
  expect(JSON.parse(fetcher.mock.calls[2][1].body)).toEqual(['HSET','jukka:weekly','google-user','test@example.com']);
  expect(valid.value).toEqual({subscribed:true,available:true,email:'test@example.com'});
});

it('로컬 시세에 공공데이터포털 V2 응답을 사용하고 공개 핸들러에서는 키를 읽지 않는다', async () => {
  vi.stubEnv('DATA_GO_KR_SERVICE_KEY', 'test-local-key');
  vi.stubEnv('TWELVE_DATA_KEY', '');
  const report = { srtnCd:'A005930', mrktCtg:'유가증권시장', itmsNm:'삼성전자', basDt:'20251127', mkp:'60000', hipr:'62000', lopr:'59000', clpr:'61500' };
  const fetcher = vi.fn(async () => Response.json({ response:{
    header:{ resultCode:'00' }, body:{ items:{ item:[report, {...report,basDt:'20251126',clpr:'60000'}] } }
  } }));
  vi.stubGlobal('fetch', fetcher);
  const req = {method:'GET',query:{code:'005930', mic:'XKRX'}};
  const detail = response();
  await handleStocks(req, detail, process.env.DATA_GO_KR_SERVICE_KEY);
  expect(fetcher.mock.calls[0][0].pathname).toBe('/1160100/GetStockSecuritiesInfoService_V2/getStockPriceInfo_V2');
  expect(fetcher.mock.calls[0][0].searchParams.get('likeSrtnCd')).toBe('005930');
  expect(detail.headers['Cache-Control']).toBe('private, no-store');
  expect(detail.value.source).toBe('data-go-kr');
  expect(detail.value.bars.map(bar=>bar.close)).toEqual([60000,61500]);

  const search = response();
  await handleStocks({method:'GET',query:{q:'삼성'}}, search, process.env.DATA_GO_KR_SERVICE_KEY);
  expect(fetcher.mock.calls[1][0].searchParams.get('likeItmsNm')).toBe('삼성');
  expect(search.value.rows).toEqual([{code:'005930', name:'삼성전자', market:'KOSPI', mic:'XKRX'}]);
});

it('키가 없으면 공개 종목 검색과 일봉을 제공하고 잘못된 종목 코드를 거절한다', async () => {
  vi.stubEnv('TWELVE_DATA_KEY','');
  const fetcher=vi.fn().mockResolvedValueOnce(Response.json({items:[{code:'035720',name:'카카오',nationCode:'KOR',typeCode:'KOSPI'},{code:'US1',name:'overseas',nationCode:'USA',typeCode:'NASDAQ'}]}))
    .mockResolvedValueOnce(new Response('<protocol><item data="20261201|100|110|90|105|1000"/><item data="20261130|95|100|90|99|1000"/><item data="20261129|0|0|0|0|0"/></protocol>'));
  vi.stubGlobal('fetch',fetcher);
  const search=response();await stocks({method:'GET',query:{q:'카카오'}},search);
  expect(search.value).toEqual({rows:[{code:'035720',name:'카카오',market:'KOSPI',mic:'XKRX'}],source:'naver'});
  const chart=response();await stocks({method:'GET',query:{code:'035720'}},chart);
  expect(chart.value.bars.map(b=>b.close)).toEqual([99,105]);
  expect(chart.value.source).toBe('naver');
  const invalid=response();await stocks({method:'GET',query:{code:'../../bad',topic:'quote'}},invalid);
  expect(invalid.code).toBe(400);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
