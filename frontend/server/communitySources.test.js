import {afterEach,expect,it,vi} from 'vitest';
import {parseNaverPosts,parsePaxnetList,naverDiscussions,paxnetDiscussions} from './communitySources.js';
const stock={code:'005930',name:'삼성전자'};
afterEach(()=>{vi.unstubAllGlobals();});
const naverPost={id:'123',discussionType:'domesticStock',itemCode:'005930',title:'배당 기준일이 언제인가요?',contentSwReplaced:'<p>올해 배당 기준일 문의입니다.</p>',writtenAt:'2026-12-02T13:00:00',isCleanbotPassed:true,writer:{nickname:'수집하지 않을 프로필'}};

it('네이버의 명시적 종목 식별자·클린봇 상태를 확인하고 다른 기업·광고·정치 잡담을 제외한다',()=>{
  const result=parseNaverPosts({posts:[naverPost,{...naverPost,id:'124',itemCode:'000660'},
    {...naverPost,id:'125',discussionType:'worldStock'},{...naverPost,id:'126',isCleanbotPassed:false},
    {...naverPost,id:'127',title:'수익보장 리딩방 주식',contentSwReplaced:''},
    {...naverPost,id:'128',title:'정권을 지지합시다',contentSwReplaced:'대통령이 주식사라고 했어요'},
    {...naverPost,id:'129',title:'미국 관세 정책과 수출',contentSwReplaced:'반도체 수출 정책의 영향을 확인해요.'},
  ]},stock);
  expect(result.map(post=>post.url.split('/').at(-1))).toEqual(['123','129']);
  expect(result[0]).toMatchObject({source:'네이버 증권',stockCode:'005930',excerpt:'올해 배당 기준일 문의입니다.',date:'2026-12-02T04:00:00.000Z'});
  expect(result[0]).not.toHaveProperty('writer');
});

it('네이버는 정상 빈 배열과 인증·오류 응답을 구분하고 중복 ID를 제거한다',async()=>{
  expect(parseNaverPosts({posts:[]},stock)).toEqual([]);
  expect(()=>parseNaverPosts({error:'login_required'},stock)).toThrow();
  expect(parseNaverPosts({posts:[naverPost,naverPost]},stock)).toHaveLength(1);
  const fetcher=vi.fn(async()=>Response.json({posts:[naverPost]}));vi.stubGlobal('fetch',fetcher);
  const result=await naverDiscussions(stock);
  expect(result.posts).toHaveLength(1);
  const requested=new URL(fetcher.mock.calls[0][0]);
  expect(requested.origin).toBe('https://stock.naver.com');
  expect(requested.searchParams.get('itemCode')).toBe('005930');
  expect(fetcher.mock.calls[0][1].headers).not.toHaveProperty('Cookie');
});

const paxPage=(body,code='005930')=>'<input name="id" value="'+code+'"><ul id="comm-list">'+body+'</ul>';
const paxLink=(id,title)=>'<li><a href="javascript:bbsWrtView('+id+');">'+title+'</a></li>';
it('팍스넷은 실제 게시판 영역의 해당 기업 글만 추출하고 광고·다른 기업·임의 실행 링크를 제외한다',()=>{
  const html=paxPage(paxLink('123','삼성전자 배당 계획')+paxLink('124','현대차 실적')+paxLink('125','삼전 무료추천 리딩방')
    +'<a href="javascript:bbsWrtView(126);fetch(\'https://other.example\')">삼성전자 공급계약</a>')
    +paxLink('127','삼성전자 추천 영역의 주가');
  expect(parsePaxnetList(html,stock)).toEqual([{source:'팍스넷',stockCode:'005930',title:'삼성전자 배당 계획',excerpt:'',url:'https://www.paxnet.co.kr/tbbs/view?id=005930&seq=123'}]);
  expect(()=>parsePaxnetList(paxPage('', '000660'),stock)).toThrow();
  expect(()=>parsePaxnetList('<html>접근 제한</html>',stock)).toThrow();
  expect(parsePaxnetList(paxPage(''),stock)).toEqual([]);
});

it('팍스넷 본문 발췌에서 공유 UI를 제거하고 본문에 있는 광고도 제외한다',async()=>{
  vi.stubGlobal('fetch',vi.fn(async url=>{
    if(String(url).includes('/list'))return new Response(paxPage(paxLink('123','삼전 배당 기준일')+paxLink('124','삼성전자 실적 전망')));
    if(new URL(url).searchParams.get('seq')==='124')return new Response('<div id="bbsWrtCntn">무료추천 리딩방 안내</div>');
    return new Response('<div id="bbsWrtCntn"><p>배당 기준일을 확인하고 싶어요.</p><div class="board-view-func">공유하기 URL 복사</div></div>');
  }));
  const result=await paxnetDiscussions(stock);
  expect(result.posts).toHaveLength(1);
  expect(result.posts[0].excerpt).toBe('배당 기준일을 확인하고 싶어요.');
});

it('새 출처의 HTTP 오류를 빈 게시판으로 숨기지 않는다',async()=>{
  vi.stubGlobal('fetch',vi.fn(async()=>new Response(null,{status:403})));
  await expect(naverDiscussions(stock)).rejects.toThrow();
  await expect(paxnetDiscussions(stock)).rejects.toThrow();
});
