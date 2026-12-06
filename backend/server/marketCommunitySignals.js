import directory from '../../shared/domestic.json' with {type:'json'};
import {parseNaverPosts} from './communitySources.js';
import {briefPeriod,newsInPeriod} from './briefPeriod.js';
const byCode=new Map(directory.map(row=>[row.code,row]));
let cached,pending;
export function parseMarketCommunity(data,days=7){
 if(!Array.isArray(data?.posts))throw Error('Public discussion feed unavailable');
 const posts=[],urls=new Set(),texts=new Set();
 for(const raw of data.posts){const stock=byCode.get(raw?.itemCode);if(!stock)continue;for(const post of parseNaverPosts({posts:[raw]},stock)){const fingerprint=(post.title+' '+post.excerpt).replace(/[\s\p{P}]/gu,'').toLowerCase();if(!post.date||urls.has(post.url)||texts.has(fingerprint))continue;urls.add(post.url);texts.add(fingerprint);posts.push({...post,type:'community',publisher:post.source,verification:'미확인 의견'});}}
 return newsInPeriod(posts,briefPeriod(Date.now(),days));
}
export async function marketCommunitySignals(days=7){
 if(cached&&cached.until>Date.now())return {...cached.value,posts:newsInPeriod(cached.value.posts,briefPeriod(Date.now(),days))};
 if(pending)return pending;
 pending=(async()=>{const signal=AbortSignal.timeout(6500),raw=[],offsets=new Set();let offset;
 for(let page=0;page<3;page++){const url=new URL('https://stock.naver.com/api/community/discussion/posts');url.search=new URLSearchParams({discussionType:'domesticStock',isHolderOnly:'false',excludesItemNews:'true',isItemNewsOnly:'false',isCleanbotPassedOnly:'true',pageSize:'30',...(offset?{offset}:{} )});
 try{const response=await fetch(url,{signal,redirect:'error',headers:{'User-Agent':'Jukka/1.0 (public stock discussions)'}});if(!response.ok)throw Error('Public discussion feed unavailable');const data=await response.json();if(!Array.isArray(data.posts))throw Error('Public discussion feed invalid');raw.push(...data.posts);const next=data.lastOffset;if(!data.posts.length||!['string','number'].includes(typeof next)||offsets.has(String(next)))break;offset=String(next);offsets.add(offset);}catch(error){if(!raw.length)throw error;break;}}
 const posts=parseMarketCommunity({posts:raw},30),value={posts,sources:[{name:'네이버 증권 공개 종목토론',available:true,count:posts.length}],collectedAt:new Date().toISOString()};cached={value,until:Date.now()+120000};return {...value,posts:newsInPeriod(posts,briefPeriod(Date.now(),days))};
 })().finally(()=>pending=undefined);return pending;
}
