import {afterEach,expect,it,vi} from 'vitest';
import market from '../api/market.js';
import {communityDigest} from './community.js';
import {recentDisclosures} from './recentDisclosures.js';

vi.mock('./community.js',async importOriginal=>({...await importOriginal(),communityDigest:vi.fn()}));
vi.mock('./recentDisclosures.js',()=>({recentDisclosures:vi.fn()}));
afterEach(()=>vi.resetAllMocks());

it('질문 필드 없는 서버 캐시도 근거 문장과 일치하는 questions 배열로 응답한다',async()=>{
  const post={source:'토스증권',title:'삼성전자 배당 기준일이 언제인가요?',excerpt:'',url:'https://example.org/post'};
  vi.mocked(communityDigest).mockResolvedValue({sources:[{name:'토스증권',available:true}],groups:[{
    label:'주주환원',question:'옛 고정 질문',posts:[post],
  }],collectedAt:'2026-12-02T00:00:00Z'});
  vi.mocked(recentDisclosures).mockRejectedValue(Error('No DART key'));
  const res={setHeader:vi.fn(),json:vi.fn(),status:vi.fn().mockReturnThis()};
  await market({method:'GET',query:{code:'005930',topic:'community'}},res);
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({schemaVersion:3,filingsAvailable:false,postCount:1,keywords:[{text:'배당',count:1}],
    groups:[expect.objectContaining({questions:[{text:post.title,url:post.url}],filings:[]})],
  }));
});
