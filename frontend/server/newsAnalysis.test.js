import {afterEach,beforeEach,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({research:vi.fn(),generate:vi.fn(),redis:vi.fn(),shared:false}));
vi.mock('./researchSignals.js',()=>({researchSignals:mocks.research}));
vi.mock('./geminiAnalysis.js',()=>({geminiAnalysis:mocks.generate}));
vi.mock('./services.js',()=>({shared:()=>mocks.shared,redis:mocks.redis}));
const analysis=()=>({summary:'실제 기사에 기반한 분석이에요.',facts:[],scenarios:[],risks:[],schedule:[],companies:[],events:[]});
const context=()=>({rows:[{title:'기사',url:'https://example.com',date:new Date().toISOString()}],priceContext:[],coverage:{articleCount:1}});
beforeEach(()=>{vi.resetModules();mocks.shared=false;mocks.research.mockReset();mocks.generate.mockReset();mocks.redis.mockReset();vi.stubEnv('GEMINI_API_KEY','test');});
afterEach(()=>vi.unstubAllEnvs());
async function run(){const {newsAnalysis}=await import('./newsAnalysis.js');const res={code:200,setHeader:vi.fn(),status(code){this.code=code;return this;},json(value){this.value=value;return this;}};await newsAnalysis({method:'POST',query:{days:'7'}},res);return res;}
it('기사 없음은 빈 성공으로 숨기지 않고 명시적인 오류로 반환한다',async()=>{
 mocks.research.mockResolvedValue({...context(),rows:[]});const res=await run();expect(res.code).toBe(422);expect(res.value.error).toContain('기사를 확보하지 못');expect(mocks.generate).not.toHaveBeenCalled();
});
it('손상된 캐시와 선택적 캐시 저장 실패가 정상 AI 분석을 막지 않는다',async()=>{
 mocks.shared=true;mocks.redis.mockImplementation(async operation=>{if(operation==='GET')return '{broken';throw Error('Cache offline');});mocks.research.mockResolvedValue(context());mocks.generate.mockResolvedValue(analysis());
 const res=await run();expect(res.code).toBe(200);expect(res.value.analysis.summary).toContain('실제 기사');
});
it('제공처 실패를 재시도 가능한 오류로 전달한다',async()=>{
 mocks.research.mockResolvedValue(context());mocks.generate.mockRejectedValue(Object.assign(Error('AI 제공처에 일시적인 오류가 있어요.'),{publicMessage:true,status:503}));const res=await run();expect(res.code).toBe(503);expect(res.value.error).toContain('일시적인 오류');
});
it('동일한 근거의 성공 결과를 재사용한다',async()=>{
 mocks.research.mockResolvedValue(context());mocks.generate.mockResolvedValue(analysis());await run();await run();expect(mocks.generate).toHaveBeenCalledTimes(1);
});
