import {afterEach,expect,it,vi} from 'vitest';
import {analyzeCommunity} from './communityAnalysis.js';

afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
const stock={code:'005930',name:'삼성전자'};
const digest={groups:[{posts:[{title:'삼성전자 공급계약 소문',excerpt:'새 계약이라는 이야기가 있네요.',source:'디시',url:'https://example.org/post'}]}],sources:[{name:'디시',available:true},{name:'팍스넷',available:false}],collectedAt:'2026-12-02T01:00:00Z'};
const claim={claim:'새 공급계약이 있다는 주장',sentiment:'호재 주장',reason:'계약이 실제 체결되면 매출에 기여할 수 있어요.',counterpoint:'계약 규모와 체결 여부는 확인되지 않았어요.',checkNext:'회사의 계약 공시를 확인해야 해요.',postSources:[1],evidenceSources:[],verification:'사실 확정'};
const answer=(claims=[claim])=>Response.json({candidates:[{content:{parts:[{text:JSON.stringify({summary:'커뮤니티에서 공급계약에 대한 미확인 주장이 나왔어요.',claims})}]}}]});

it('근거가 없는 소문을 미확인으로 표시하고 실패 출처·표본 범위를 유지한다',async()=>{
  vi.stubEnv('GEMINI_API_KEY','test-key');
  const fetcher=vi.fn(async()=>answer());vi.stubGlobal('fetch',fetcher);
  const result=await analyzeCommunity(stock,digest,[],{newsAvailable:false,filingsAvailable:false});
  expect(result.claims[0].verification).toBe('미확인');
  expect(result.summary).toContain('수집한 게시글');
  expect(result.summary).toContain('연결된 뉴스·공시 근거는 확인하지 못했어요');
  expect(result.claims[0].evidenceSources).toEqual([]);
  expect(result.sourceStatus[1]).toMatchObject({name:'팍스넷',available:false,analyzedCount:0});
  const [url,options]=fetcher.mock.calls[0];
  expect(url).not.toContain('test-key');
  expect(options.headers['x-goog-api-key']).toBe('test-key');
  const input=JSON.parse(JSON.parse(options.body).contents[0].parts[0].text);
  expect(input.posts[0]).toMatchObject({number:1,title:'삼성전자 공급계약 소문'});
  expect(input.evidence).toEqual([]);
});

it('유효한 관련 자료 번호만 연결하고 자료 존재를 사실 확정으로 바꾸지 않는다',async()=>{
  vi.stubEnv('GEMINI_API_KEY','test-key');
  vi.stubGlobal('fetch',vi.fn(async()=>answer([{...claim,evidenceSources:[1,99,0,-1,1],postSources:[1,99]}])));
  const evidence=[{type:'news',title:'삼성전자 수주 관련 보도',url:'https://example.org/news'}];
  const result=await analyzeCommunity(stock,digest,evidence,{newsAvailable:true,filingsAvailable:false});
  expect(result.claims[0]).toMatchObject({postSources:[1],evidenceSources:[1],verification:'관련 자료 있음'});
});

it('게시글 출처를 만들거나 없는 번호만 제시한 AI 응답은 거절한다',async()=>{
  vi.stubEnv('GEMINI_API_KEY','test-key');
  vi.stubGlobal('fetch',vi.fn(async()=>answer([{...claim,postSources:[999]}])));
  await expect(analyzeCommunity({...stock,code:'000660'},digest)).rejects.toMatchObject({status:502,message:expect.stringContaining('근거가 연결된')});
});

it('동일 근거의 중복 AI 요청을 합치고 결과를 캐시한다',async()=>{
  vi.stubEnv('GEMINI_API_KEY','test-key');
  const fetcher=vi.fn(async()=>answer());vi.stubGlobal('fetch',fetcher);
  const args=[{code:'035420',name:'NAVER'},digest,[],{}];
  const [a,b]=await Promise.all([analyzeCommunity(...args),analyzeCommunity(...args)]);
  expect(a).toEqual(b);
  expect(await analyzeCommunity(...args)).toEqual(a);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('키 누락·게시글 없음·공급자 한도 오류를 구분하고 민감한 오류 본문은 노출하지 않는다',async()=>{
  vi.stubEnv('GEMINI_API_KEY','');
  await expect(analyzeCommunity(stock,digest)).rejects.toMatchObject({status:503});
  vi.stubEnv('GEMINI_API_KEY','private-test');
  await expect(analyzeCommunity(stock,{...digest,groups:[]})).rejects.toMatchObject({status:422});
  vi.stubGlobal('fetch',vi.fn(async()=>new Response('private-test secret details',{status:429})));
  await expect(analyzeCommunity({code:'005380'},digest)).rejects.toMatchObject({status:429,message:'AI 요청 한도에 도달했어요. 잠시 후 다시 분석해 주세요.'});
});

it('바쁜 출처에 밀려 네이버·팍스넷이 AI 표본에서 사라지지 않게 고르게 선택한다',async()=>{
  vi.stubEnv('GEMINI_API_KEY','test-key');
  const fetcher=vi.fn(async()=>answer());vi.stubGlobal('fetch',fetcher);
  const post=(source,id)=>({source,title:'삼성전자 반도체 공급계약 관련 이야기 '+id,excerpt:'실적 영향을 확인하고 있어요.',url:'https://example.org/'+source+'/'+id});
  const mixed={...digest,groups:[{posts:[...Array.from({length:30},(_,i)=>post('디시',i)),post('팍스넷',1),...Array.from({length:20},(_,i)=>post('네이버 증권',i))]}],
    sources:[{name:'디시',available:true},{name:'팍스넷',available:true},{name:'네이버 증권',available:true}]};
  const result=await analyzeCommunity({code:'247540'},mixed);
  expect(result.posts).toHaveLength(24);
  expect(result.posts.slice(0,3).map(post=>post.source)).toEqual(['디시','팍스넷','네이버 증권']);
  expect(result.sourceStatus.find(source=>source.name==='팍스넷')?.analyzedCount).toBe(1);
  expect(result.sourceStatus.find(source=>source.name==='네이버 증권')?.analyzedCount).toBeGreaterThan(0);
  const input=JSON.parse(JSON.parse(fetcher.mock.calls[0][1].body).contents[0].parts[0].text);
  expect(input.posts[1]).toMatchObject({number:2,source:'팍스넷'});
});

it('모델이 긴 목록을 반환해도 핵심 이슈 세 개만 전달한다',async()=>{
  vi.stubEnv('GEMINI_API_KEY','test-key');
  vi.stubGlobal('fetch',vi.fn(async()=>answer([0,1,2,3,4].map(n=>({...claim,claim:'공급계약 관련 주장 '+n})))));
  const result=await analyzeCommunity({code:'373220'},digest);
  expect(result.claims.map(row=>row.claim)).toEqual(['공급계약 관련 주장 0','공급계약 관련 주장 1','공급계약 관련 주장 2']);
});
