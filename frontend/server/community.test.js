import {afterEach,expect,it,vi} from 'vitest';
import {communityDigest,groupDiscussions,relatedDisclosures} from './community.js';
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});

it('종목별 중복·홍보·잡담을 제거하고 같은 주제의 공시만 연결한다',()=>{
  const post={url:'https://example.com/1',title:'삼성전자 배당 기준일은?',excerpt:'삼전 배당 기준일이 궁금합니다',source:'디시'};
  const groups=groupDiscussions([post,{...post,url:'https://example.com/2'}, {...post,url:'https://example.com/3',excerpt:'삼전 배당 리딩방'},
    {...post,url:'https://example.com/4',title:'현대차 실적',excerpt:'현대차 영업이익은?'},
    {...post,url:'https://example.com/5',title:'삼전',excerpt:'응원합니다'}],{code:'005930',name:'삼성전자'});
  expect(groups).toHaveLength(1);
  expect(groups[0].posts).toEqual([post]);
  expect(relatedDisclosures(groups[0].label,[{title:'현금배당 결정'},{title:'합병 결정'}])).toEqual([{title:'현금배당 결정'}]);
});

it('공개 HTML에서 양쪽 원문을 읽고 동시에 들어온 요청을 합친다',async()=>{
  const fetcher=vi.fn(async url=>{
    const path=String(url);
    if(path.includes('/board/lists/'))return new Response('<table class="gall_list"><tr data-no="42"><td class="gall_tit"><a href="/board/view/?id=neostock&amp;no=42">삼성전자 수주</a></td></tr></table>');
    if(path.includes('/board/view/'))return new Response('<div class="write_div">삼성전자 공급계약 체결일이 궁금해요.</div>');
    if(path.includes('/stocks/'))return new Response('<a href="/community/posts/123">게시글</a>');
    return new Response('<meta property="og:description" content="삼성전자 수주 규모는 어디서 확인할까요?">');
  });
  vi.stubGlobal('fetch',fetcher);
  const stock={code:'005930',name:'삼성전자'};
  const [result]=await Promise.all([communityDigest(stock),communityDigest(stock)]);
  expect(fetcher).toHaveBeenCalledTimes(4);
  expect(result.sources.every(source=>source.available)).toBe(true);
  expect(result.groups[0].posts.map(p=>p.url)).toEqual(['https://gall.dcinside.com/board/view/?id=neostock&no=42','https://www.tossinvest.com/community/posts/123']);
});

it('접근할 수 없는 출처는 정상 빈 목록과 구분한다',async()=>{
  vi.stubEnv('NAVER_CLIENT_ID','');
  vi.stubGlobal('fetch',vi.fn(async()=>new Response(null,{status:403})));
  const result=await communityDigest({code:'005380',name:'현대차'});
  expect(result.groups).toEqual([]);
  expect(result.sources.every(s=>!s.available)).toBe(true);
});

it('토스 페이지에 공개 글이 없으면 검색 발췌에서 해당 서비스의 게시글만 사용한다',async()=>{
  vi.stubEnv('NAVER_CLIENT_ID','test-id');vi.stubEnv('NAVER_CLIENT_SECRET','test-secret');
  vi.stubGlobal('fetch',vi.fn(async url=>{
    if(String(url).includes('openapi.naver.com'))return Response.json({items:[
      {link:'https://www.tossinvest.com/community/posts/321?ref=search',title:'토스증권 커뮤니티',description:'NAVER의 분기 실적이 궁금해요.'},
      {link:'https://other.example/community/posts/111',title:'NAVER 실적',description:'영업이익'},
      {link:'https://www.tossinvest.com/stocks/A035420',title:'NAVER',description:'배당 분석'},
    ]});
    return new Response('<html></html>');
  }));
  const result=await communityDigest({code:'035420',name:'NAVER'});
  expect(result.sources[1]).toMatchObject({available:true,mode:'검색 발췌'});
  expect(result.groups.flatMap(g=>g.posts.map(p=>p.url))).toEqual(['https://www.tossinvest.com/community/posts/321']);
});
