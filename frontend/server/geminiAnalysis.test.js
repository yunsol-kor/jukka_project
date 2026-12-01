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
});
