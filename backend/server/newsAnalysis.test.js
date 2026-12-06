import {afterEach,beforeEach,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({research:vi.fn(),generate:vi.fn(),redis:vi.fn(),shared:false}));
vi.mock('./researchSignals.js',()=>({researchSignals:mocks.research}));
vi.mock('./geminiAnalysis.js',()=>({geminiAnalysis:mocks.generate}));
vi.mock('./services.js',()=>({shared:()=>mocks.shared,redis:mocks.redis}));
const analysis=()=>({summary:'실제 기사에 기반한 분석이에요. [1]',facts:[],scenarios:[],risks:[],schedule:[],companies:[],events:[]});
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

it('근거 없는 문장과 범위 밖 번호를 제외하고 요약도 유효한 기사 근거로 제한한다',async()=>{
 mocks.research.mockResolvedValue(context());
 mocks.generate.mockResolvedValue({...analysis(),summary:'출처 없는 낙관적 결론이에요.',facts:['확인할 보도예요. [1]','없는 자료예요. [99]'],scenarios:['근거 없는 전망이에요.'],risks:['자료가 맞지 않아요. [1, 99]']});
 const res=await run();
 expect(res.value.analysis.summary).toBe('확인할 보도예요. [1]');
 expect(res.value.analysis.facts).toEqual(['확인할 보도예요. [1]']);
 expect(res.value.analysis.scenarios).toEqual([]);expect(res.value.analysis.risks).toEqual([]);
});

it('어느 문장에도 유효한 기사 번호가 없으면 성공한 분석으로 반환하지 않는다',async()=>{
 mocks.research.mockResolvedValue(context());mocks.generate.mockResolvedValue({...analysis(),summary:'출처 없는 결론이에요.'});
 const res=await run();expect(res.code).toBe(502);expect(res.value.error).toContain('근거 기사가 연결된 요약');
});

it('커뮤니티 게시글만 근거인 후보는 관망으로 제한하고 사실·일정으로 전환하지 않는다',async()=>{mocks.research.mockResolvedValue({rows:[{title:'신규 공급계약 소문',url:'https://example.com/post',type:'community',stockCode:'399720',date:new Date().toISOString()}],priceContext:[{code:'399720',lastClose:1000}],coverage:{communityPostCount:1}});mocks.generate.mockResolvedValue({...analysis(),summary:'게시글에서 수주 의견이 나왔습니다. [1]',facts:['계약이 확정됐습니다. [1]'],schedule:['발표 예정입니다. [1]'],companies:[{code:'399720',stance:'관심 후보',reason:'수주 의견을 관찰합니다.',sources:[1]}]});const res=await run();expect(res.value.analysis.facts).toEqual([]);expect(res.value.analysis.schedule).toEqual([]);expect(res.value.analysis.companies[0]).toMatchObject({stance:'관망',evidenceKind:'community'});expect(res.value.analysis.summary).toContain('커뮤니티 의견 포함');});
