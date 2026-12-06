import {afterEach,expect,it,vi} from 'vitest';
import {geminiAnalysis} from './geminiAnalysis.js';
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
it('Gemini key is sent only in server headers and article evidence is numbered',async()=>{
 vi.stubEnv('GEMINI_API_KEY','test-secret');
 const fetcher=vi.fn(async()=>Response.json({candidates:[{content:{parts:[{text:JSON.stringify({facts:['사실 [1]'],scenarios:[],risks:[],schedule:[],companies:[],events:[],summary:'요약'})}]}}]}));
 vi.stubGlobal('fetch',fetcher);
 const result=await geminiAnalysis([{title:'신규 수주',url:'https://example.com'}]);
 expect(result.summary).toBe('요약');
 const [url,options]=fetcher.mock.calls[0];
 expect(url).not.toContain('test-secret');
 expect(options.headers['x-goog-api-key']).toBe('test-secret');
 expect(JSON.parse(JSON.parse(options.body).contents[0].parts[0].text).articles[0].number).toBe(1);
});
it('무료 한도 오류와 응답에 포함된 민감한 상세 내용을 분리한다',async()=>{
 vi.stubEnv('GEMINI_API_KEY','test-secret');
 vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({error:{message:'test-secret'}}),{status:429})));
 await expect(geminiAnalysis([])).rejects.toMatchObject({status:429,message:expect.stringContaining('무료 요청 한도')});
 expect(fetch).toHaveBeenCalledTimes(1);
});
it('AI 제공처의 일시적 503 오류는 한 번 재시도한다',async()=>{
 vi.stubEnv('GEMINI_API_KEY','test-secret');
 const fetcher=vi.fn().mockResolvedValueOnce(new Response('private details',{status:503})).mockResolvedValueOnce(Response.json({candidates:[{content:{parts:[{text:JSON.stringify({summary:'기사 요약이에요.',facts:[],scenarios:[],risks:[],schedule:[],companies:[],events:[]})}]}}]}));
 vi.stubEnv('GEMINI_MODEL','gemini-3.1-flash-lite');vi.stubEnv('GEMINI_FALLBACK_MODEL','gemini-3.5-flash-lite');
 vi.stubGlobal('fetch',fetcher);const result=await geminiAnalysis([]);expect(result.summary).toBe('기사 요약이에요.');expect(result.model).toBe('gemini-3.5-flash-lite');expect(fetcher).toHaveBeenCalledTimes(2);expect(fetcher.mock.calls[1][0]).toContain('gemini-3.5-flash-lite');
});
it('반복된 제공처 장애를 안전하게 알리고 무한 재시도하지 않는다',async()=>{
 vi.stubEnv('GEMINI_API_KEY','test-secret');const fetcher=vi.fn(async()=>new Response('test-secret',{status:500}));vi.stubGlobal('fetch',fetcher);
 await expect(geminiAnalysis([])).rejects.toMatchObject({status:503,message:expect.stringContaining('일시적인 오류')});expect(fetcher).toHaveBeenCalledTimes(2);
});

it('후보 목록과 가격자료의 종목을 일치시켜 가격 누락으로 인한 탈락을 방지한다',async()=>{vi.stubEnv('GEMINI_API_KEY','test');const fetcher=vi.fn(async()=>Response.json({candidates:[{content:{parts:[{text:JSON.stringify({summary:'기사 요약',facts:[],scenarios:[],risks:[],schedule:[],companies:[],events:[]})}]}}]}));vi.stubGlobal('fetch',fetcher);await geminiAnalysis([{title:'삼성전자와 SK하이닉스 반도체 업황',url:'https://example.com'}],0,undefined,[{code:'000660',lastClose:100,asOf:'2026-12-05'}]);const payload=JSON.parse(fetcher.mock.calls[0][1].body),input=JSON.parse(payload.contents[0].parts[0].text);expect(input.companies.map(c=>c.code)).toEqual(['000660']);expect(payload.systemInstruction.parts[0].text).toContain('3~6개 후보');});
