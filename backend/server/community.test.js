import {afterEach,expect,it,vi} from 'vitest';
import {communityDigest,groupDiscussions,relatedDisclosures} from './community.js';
import {questionsForPosts,keywordsForPosts} from '../../shared/communityQuestions.js';
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});

it('종목별 중복·홍보·다른 기업을 제거하고 질문 없는 이야기도 보존한다',()=>{
  const post={url:'https://example.com/1',title:'삼성전자 배당 기준일은?',excerpt:'삼전 배당 기준일이 궁금합니다',source:'디시'};
  const groups=groupDiscussions([post,{...post,url:'https://example.com/2'}, {...post,url:'https://example.com/3',excerpt:'삼전 배당 리딩방'},
    {...post,url:'https://example.com/4',title:'현대차 실적',excerpt:'현대차 영업이익은?'},
    {...post,url:'https://example.com/5',title:'삼전',excerpt:'응원합니다'}],{code:'005930',name:'삼성전자'});
  expect(groups).toHaveLength(2);
  expect(groups[0].posts).toEqual([post]);
  expect(groups[1].label).toBe('기타 이야기');
  expect(relatedDisclosures(groups[0].label,[{title:'현금배당 결정'},{title:'합병 결정'}])).toEqual([{title:'현금배당 결정'}]);
});

it('세 커뮤니티를 조회하고 동시에 들어온 요청을 합친다',async()=>{
  const fetcher=vi.fn(async url=>{
    const path=String(url);
    if(path.includes('stock.naver.com/api/community'))return Response.json({posts:[]});
    if(path.includes('paxnet.co.kr'))return new Response('<input name="id" value="005930"><ul id="comm-list"></ul>');
    if(path.includes('/board/lists/'))return new Response('<table class="gall_list"><tr data-no="42"><td class="gall_tit"><a href="/mgallery/board/view/?id=krstock&amp;no=42">삼성전자 수주</a></td></tr></table>');
    if(path.includes('/board/view/'))return new Response('<div class="write_div">삼성전자 공급계약 체결일이 궁금해요.</div>');
    throw Error('Unexpected source');
  });
  vi.stubGlobal('fetch',fetcher);
  const stock={code:'005930',name:'삼성전자'};
  const [result]=await Promise.all([communityDigest(stock),communityDigest(stock)]);
  expect(fetcher).toHaveBeenCalledTimes(4);
  expect(result.sources.every(source=>source.available)).toBe(true);
  expect(result.groups[0].posts.map(p=>p.url)).toEqual(['https://gall.dcinside.com/mgallery/board/view/?id=krstock&no=42']);
});

it('접근할 수 없는 출처는 정상 빈 목록과 구분한다',async()=>{
  vi.stubEnv('NAVER_CLIENT_ID','');
  vi.stubGlobal('fetch',vi.fn(async()=>new Response(null,{status:403})));
  const result=await communityDigest({code:'005380',name:'현대차'});
  expect(result.groups).toEqual([]);
  expect(result.sources.every(s=>!s.available)).toBe(true);
});

it('고정 주제 밖의 실제 질문을 원문 그대로 제공하고 질문을 만들어 채우지 않는다',()=>{
  const post={url:'https://example.com/question',title:'삼성전자 언제 거래 재개하나요?',excerpt:'삼전 배당 기준일은 언제인가요?',source:'디시'};
  const groups=groupDiscussions([post,{...post,url:'https://example.com/other',title:'삼성전자 목표가가 얼마인가요?',excerpt:''}],{code:'005930',name:'삼성전자'});
  expect(groups.flatMap(group=>group.questions)).toContainEqual({text:post.title,url:post.url});
  expect(groups.find(group=>group.label==='기타 질문')?.questions[0].text).toBe('삼성전자 목표가가 얼마인가요?');
  expect(questionsForPosts([{...post,title:'삼성전자 배당 발표',excerpt:''}])).toEqual([]);
  expect(questionsForPosts([post,post])).toHaveLength(2);
});

it('제거한 커뮤니티와 검색 대체 경로는 요청하지 않고 세 출처만 제공한다',async()=>{
  vi.stubEnv('NAVER_CLIENT_ID','test-id');vi.stubEnv('NAVER_CLIENT_SECRET','test-secret');
  const fetcher=vi.fn(async url=>{
    if(String(url).includes('stock.naver.com'))return Response.json({posts:[]});
    if(String(url).includes('paxnet.co.kr'))return new Response('<input name="id" value="035420"><ul id="comm-list"></ul>');
    return new Response('<table class="gall_list"></table>');
  });
  vi.stubGlobal('fetch',fetcher);
  const result=await communityDigest({code:'035420',name:'NAVER'});
  expect(result.sources.map(source=>source.name)).toEqual(['디시 한국 주식갤러리','팍스넷','네이버 증권']);
  expect(fetcher.mock.calls.every(([url])=>!String(url).includes('tossinvest')&&!String(url).includes('openapi.naver'))).toBe(true);
  expect(result.groups).toEqual([]);
});

it('질문 없는 주가·제품 논의도 분류하고 실제 키워드의 게시글별 언급 수를 센다',()=>{
  const make=(id,title,excerpt='')=>({url:'https://example.org/'+id,title,excerpt,source:'디시'});
  const posts=[make(1,'삼성전자 저항선 돌파','저항선 돌파 돌파'),make(2,'삼성전자 저항선 아래'),make(3,'삼성전자 HBM4 가격 인상','HBM4 재고'),make(4,'삼성전자 전고체 생산'),make(5,'삼성전자 전고체 기술')];
  const groups=groupDiscussions(posts,{code:'005930',name:'삼성전자'});
  expect(groups.flatMap(group=>group.posts)).toHaveLength(5);
  expect(groups.flatMap(group=>group.questions)).toEqual([]);
  const keywords=keywordsForPosts(posts,['삼성전자']);
  expect(keywords).toContainEqual({text:'저항선',count:2});
  expect(keywords).toContainEqual({text:'돌파',count:1});
  expect(keywords).toContainEqual({text:'HBM4',count:1});
  expect(keywords).toContainEqual({text:'전고체',count:2});
  expect(keywords.some(word=>word.text==='삼성전자')).toBe(false);
});

it('기사 URL의 물음표를 질문으로 잘못 추출하지 않는다',()=>{
  const post={url:'https://example.org/post',title:'삼성전자 HBM 공급',excerpt:'https://news.example/article.asp?id=123 반도체 관련 보도',source:'디시'};
  expect(questionsForPosts([post])).toEqual([]);
  expect(keywordsForPosts([post,post],['삼성전자']).some(word=>/HTTPS|ARTICLE|EXAMPLE/.test(word.text))).toBe(false);
});

it('국내 주식 갤러리의 게시글 URL을 보존하고 외부·다른 갤러리 검색 추천은 수집하지 않는다',async()=>{
  vi.stubEnv('NAVER_CLIENT_ID','');
  vi.stubGlobal('fetch',vi.fn(async url=>{
    if(String(url).includes('/board/lists/')){
      expect(String(url)).toContain('/mgallery/board/lists/');
      expect(new URL(url).searchParams.get('id')).toBe('krstock');
      return new Response('<table class="gall_list"><tr class="us-post"><td class="gall_tit"><a href="/mgallery/board/view/?id=krstock&amp;no=54321">에코프로 저항선 돌파</a></td></tr>'
        +'<tr data-no="123"><td class="gall_tit"><a href="https://other.example/board/view/?id=krstock&amp;no=123">에코프로 배당</a></td></tr>'
        +'<tr data-no="456"><td class="gall_tit"><a href="/mgallery/board/view/?id=other&amp;no=456">에코프로 매도</a></td></tr></table>');
    }
    return new Response('<div class="write_div">에코프로 저항선 돌파 흐름</div>');
  }));
  const result=await communityDigest({code:'086520',name:'에코프로'});
  expect(result.groups.flatMap(group=>group.posts)).toHaveLength(1);
  expect(result.groups[0].posts[0].url).toBe('https://gall.dcinside.com/mgallery/board/view/?id=krstock&no=54321');
  expect(result.sources[0].count).toBe(1);
  expect(result.sources[1]).toMatchObject({available:false,count:0});
});

it('서로 다른 커뮤니티에 복사된 긴 제목·본문은 키워드와 AI 후보에서 중복 집계하지 않는다',()=>{
  const common='삼성전자 신규 반도체 공급계약 체결 여부를 확인할 공식 자료가 필요합니다. 추가 자료가 공개되기 전에는 이 소문을 사실로 단정할 수 없습니다.';
  const posts=[
    {source:'디시 한국 주식갤러리',title:'삼성전자 신규 반도체 공급계약 체결 소문',excerpt:common,url:'https://example.org/dc'},
    {source:'팍스넷',title:'삼성전자 신규 반도체 공급계약 체결 소문',excerpt:'표현만 추가된 짧은 발췌',url:'https://example.org/pax'},
    {source:'네이버 증권',title:'삼성전자 관련 소문을 옮깁니다',excerpt:common,url:'https://example.org/naver'},
  ];
  const groups=groupDiscussions(posts,{code:'005930',name:'삼성전자'});
  expect(groups.flatMap(group=>group.posts)).toHaveLength(1);
});
