import {afterEach,expect,it,vi} from 'vitest';
import {assessInvestment,parseValuation} from './investmentAssessment.js';
const stock={code:'005930',name:'삼성전자'};
const context=()=>({quote:{price:100000,change:1,timestamp:new Date().toISOString()},reports:[{year:2026,quarter:3,periodEnd:'2026-09',revenue:10,profit:1,url:'https://example.com/finance'}],valuation:{per:{value:10,period:'2026.09.'},pbr:{value:1,period:'2026.09.'}},news:{rows:[]},filings:null});
const draft={stance:'검토 가능',summary:'실적과 가격 지표를 확인하며 추가 검토할 만해요.',positives:[{text:'실제 영업이익을 기록했어요.',sources:[2]}],risks:[{text:'향후 실적이 감소할 수 있어요.',sources:[2]}],conditions:['다음 분기 실적을 확인하세요.']};
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
function model(value=draft){vi.stubEnv('GEMINI_API_KEY','test-secret');const mock=vi.fn(async()=>Response.json({candidates:[{content:{parts:[{text:JSON.stringify(value)}]}}]}));vi.stubGlobal('fetch',mock);return mock;}
it('종목 식별자를 검증하고 추정 PER 대신 실제 지표만 읽는다',()=>{
 expect(()=>parseValuation({itemCode:'000660',totalInfos:[]},stock.code)).toThrow();
 expect(parseValuation({itemCode:stock.code,totalInfos:[{code:'per',value:'12.30배',valueDesc:'2026.09.'},{code:'cnsPer',value:'9배'}]},stock.code)).toEqual({per:{value:12.3,period:'2026.09.'}});
});
it('실적 없음·오래된 현재가·미래 실적은 AI 호출 없이 판단 보류한다',async()=>{
 const fetcher=model();
 for(const changes of [{reports:[]},{quote:{price:100,timestamp:'2020-01-01'}},{reports:[{year:2030,quarter:3,periodEnd:'2030-09',revenue:10,profit:1}]}]){
  expect((await assessInvestment(stock,{...context(),...changes})).stance).toBe('판단 보류');
 }
 expect(fetcher).not.toHaveBeenCalled();
});
it('실제 자료를 번호와 함께 전달하고 근거 있는 검토 의견을 반환한다',async()=>{
 const fetcher=model();const result=await assessInvestment(stock,context());
 expect(result.stance).toBe('검토 가능');expect(result.missing).toEqual(['최근 공시 조회']);
 const [url,options]=fetcher.mock.calls[0];expect(url).not.toContain('test-secret');
 expect(JSON.parse(JSON.parse(options.body).contents[0].parts[0].text).sources[1].number).toBe(2);
});
it('가격 지표가 없거나 영업 적자면 긍정 판단을 관망으로 낮춘다',async()=>{
 model();const missing=await assessInvestment(stock,{...context(),valuation:null});expect(missing.stance).toBe('관망');expect(missing.summary).not.toBe(draft.summary);
 const ctx=context();ctx.reports[0].profit=-1;expect((await assessInvestment(stock,ctx)).stance).toBe('관망');
});

it('입력 순서와 무관하게 최신 실적으로 판단하고 과거 이익으로 최근 적자를 덮지 않는다',async()=>{
 model();const ctx=context();ctx.quote.price=100003;
 ctx.reports=[{...ctx.reports[0],profit:-1},{...ctx.reports[0],quarter:2,periodEnd:'2026-06',profit:2}];
 const result=await assessInvestment(stock,ctx);
 expect(result.stance).toBe('관망');expect(result.summary).toContain('추가 확인');
});

it('단독 분기의 수치 기준을 모델에 전달하고 누적 실적으로 바꾼 결과는 거절한다',async()=>{
 const fetcher=model({...draft,positives:[{text:'누적 영업이익이 크게 증가했어요.',sources:[2]}]});
 const ctx=context();ctx.quote.price=100004;ctx.reports[0].source='naver';
 await expect(assessInvestment(stock,ctx)).rejects.toThrow('분기 실적과 누적 실적');
 const input=JSON.parse(JSON.parse(fetcher.mock.calls[0][1].body).contents[0].parts[0].text);
 expect(input.sources.find(row=>row.type==='financial').data.basis).toBe('단독 분기');
});

it('비교 지표 없이 저평가라고 단정한 기대 요인은 제외하고 요약도 교정한다',async()=>{
 model({...draft,summary:'현재 주가가 저평가되어 검토할 만해요.',positives:[{text:'PER가 낮아 밸류에이션 부담이 낮아요.',sources:[3]}]});
 const ctx=context();ctx.quote.price=100005;
 const result=await assessInvestment(stock,ctx);
 expect(result.positives).toEqual([]);expect(result.stance).toBe('관망');expect(result.summary).not.toContain('저평가');
});
it('잘못된 근거 번호만 있는 위험 설명은 거절한다',async()=>{
 model({...draft,risks:[{text:'확인되지 않은 위험이에요.',sources:[999]}]});
 const ctx=context();ctx.quote.price=100001;
 await expect(assessInvestment(stock,ctx)).rejects.toThrow('위험과 확인 조건');
});
it('제공처 오류의 비밀 상세 내용을 반환하지 않는다',async()=>{
 vi.stubEnv('GEMINI_API_KEY','test-secret');vi.stubGlobal('fetch',vi.fn(async()=>new Response('test-secret',{status:429})));
 const ctx=context();ctx.quote.price=100002;
 await expect(assessInvestment(stock,ctx)).rejects.toMatchObject({status:429,message:expect.not.stringContaining('test-secret')});
});

it('구체적인 확인 항목에 실제 근거를 연결하고 근거 없는 항목은 제외한다',async()=>{
 const check={title:'다음 실적 확인',check:'다음 분기 보고서에서 매출과 영업이익을 확인하세요.',positiveSignal:'같은 기준의 실적이 개선되면 기대를 유지할 근거가 돼요.',warningSignal:'영업이익이 감소하면 성장 가정을 재검토해야 해요.',sources:[2]};
 model({...draft,checklist:[check,{...check,sources:[999]},{...check,check:''}]});
 const ctx=context();ctx.quote.price=100009;
 const result=await assessInvestment(stock,ctx);
 expect(result.checklist).toEqual([check]);
});
