import {beforeEach,afterEach,it,expect,vi} from 'vitest';
const mocks=vi.hoisted(()=>({research:vi.fn()}));
vi.mock('./researchSignals.js',()=>({researchSignals:mocks.research}));
vi.mock('./services.js',()=>({shared:()=>false,redis:vi.fn()}));
beforeEach(()=>{vi.resetModules();vi.stubEnv('GEMINI_API_KEY','test-secret');mocks.research.mockResolvedValue({rows:[{type:'news',title:'삼성전자 공급계약 보도',url:'https://example.com/1'},{type:'filing',title:'삼성전자 계약 공시',url:'https://example.com/2'}],priceContext:[],coverage:{articleCount:1,filingCount:1}});});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
async function run(payload){
  const fetcher=vi.fn(async()=>Response.json({candidates:[{content:{parts:[{text:JSON.stringify(payload)}]}}]}));vi.stubGlobal('fetch',fetcher);
  const {newsAnalysis}=await import('./newsAnalysis.js');
  const res={code:200,setHeader:vi.fn(),status(code){this.code=code;return this;},json(value){this.value=value;return this;}};
  await newsAnalysis({method:'POST',query:{code:'005930',days:'7'}},res);return {res,fetcher};
}
it('AI 문장에 직접 번호가 없어도 구조화된 실제 기사 번호를 검증해 응답한다',async()=>{
  const {res,fetcher}=await run({summary:'계약 공시를 확인했습니다.',summarySources:[2],facts:[{text:'공시 제목에 공급계약이 포함됐습니다.',sources:[2]}],scenarios:[],risks:[],schedule:[],events:[],companies:[]});
  expect(res.code).toBe(200);expect(res.value.analysis.summary).toBe('계약 공시를 확인했습니다. [2]');
  expect(res.value.analysis.facts).toEqual(['공시 제목에 공급계약이 포함됐습니다. [2]']);
  const request=JSON.parse(fetcher.mock.calls[0][1].body),schema=request.generationConfig.responseJsonSchema;
  expect(schema.required).toContain('summarySources');expect(schema.properties.facts.items.required).toContain('sources');
  expect(schema.properties.summarySources.items.maximum).toBe(2);
});
it('잘못된 번호를 임의로 실제 기사에 붙이지 않고 기존 근거 검증을 유지한다',async()=>{
  const {res}=await run({summary:'근거가 없는 결론입니다.',summarySources:[99],facts:[{text:'범위를 벗어난 기사입니다.',sources:[99]}],scenarios:[],risks:[],schedule:[],events:[],companies:[]});
  expect(res.code).toBe(502);expect(res.value.error).toContain('근거 기사가 연결된 요약');
});
