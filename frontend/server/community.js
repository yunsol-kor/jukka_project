import { parse, parseFragment } from 'parse5';

const attr = (node,key) => node.attrs?.find(a=>a.name===key)?.value || '';
function* nodes(node) {
  yield node;
  for (const child of node.childNodes || []) yield* nodes(child);
}
const hasClass = (node,name) => attr(node,'class').split(/\s+/).includes(name);
function plain(node) {
  if (!node || ['script','style','noscript','iframe'].includes(node.tagName)) return '';
  if (node.nodeName==='#text') return node.value;
  return (node.childNodes || []).map(plain).join(' ').replace(/\s+/g,' ').trim();
}
const httpOptions = () => ({signal:AbortSignal.timeout(4500), redirect:'error', headers:{'User-Agent':'Jukka/1.0 (public stock discussions)'}});
async function documentAt(url) {
  const response = await fetch(url,httpOptions());
  if(!response.ok) throw Error('Source unavailable');
  return parse(await response.text());
}
const topics = [
  ['실적','매출과 영업이익은 어떻게 달라졌나요?',/매출|영업이익|순이익|분기.{0,4}실적|잠정실적|분기보고서|사업보고서|반기보고서/],
  ['주주환원','배당이나 자사주 계획이 있나요?',/배당|자사주|자기주식|주식소각/],
  ['수주·공급','실제 수주·공급계약이 있었나요?',/수주|공급계약|계약체결|납품/],
  ['자금조달','증자나 채권 발행이 예정돼 있나요?',/유상증자|무상증자|전환사채|신주인수권|증권발행/],
  ['사업 변화','인수·합병이나 시설 투자가 진행되나요?',/인수합병|합병|분할|시설투자|생산시설|공장.{0,5}증설/],
];
const aliases = {'005930':['삼전'],'000660':['하닉','하이닉스'],'035420':['네이버'],'005380':['현차']};
const spam = /리딩방|오픈[카카]*톡|무료추천|수익보장|원금보장|급등주.{0,5}공개|텔레그램|종목.{0,4}받아가/;
function relevant(text,stock) {
  const terms=[stock.code,stock.name,...(aliases[stock.code]||[])];
  return terms.some(term=>text.toLowerCase().includes(term.toLowerCase())) && !spam.test(text);
}
export function groupDiscussions(posts,stock) {
  const seenUrls=new Set(),seenTexts=new Set();
  const groups=new Map();
  for(const post of posts) {
    const text=(post.title+' '+post.excerpt).trim();
    const fingerprint=(post.excerpt || post.title).replace(/[\s\p{P}]/gu,'').toLowerCase();
    if(!fingerprint || seenUrls.has(post.url) || seenTexts.has(fingerprint) || !relevant(text,stock)) continue;
    const topic=topics.find(([, ,pattern])=>pattern.test(text));
    if(!topic) continue;
    seenUrls.add(post.url);seenTexts.add(fingerprint);
    const [label,question]=topic;
    if(!groups.has(label))groups.set(label,{label,question,posts:[]});
    groups.get(label).posts.push(post);
  }
  return [...groups.values()].sort((a,b)=>b.posts.length-a.posts.length);
}
export function relatedDisclosures(label,rows) {
  const topic=topics.find(([name])=>name===label);
  return topic ? rows.filter(row=>topic[2].test(row.title)).slice(0,3) : [];
}
async function dc(stock) {
  const site='https://gall.dcinside.com';
  const url=new URL('/board/lists/',site);
  url.search=new URLSearchParams({id:'neostock',s_type:'search_subject_memo',s_keyword:stock.name});
  const doc=await documentAt(url);
  const all=[...nodes(doc)];
  if(!all.some(n=>hasClass(n,'gall_list')))throw Error('Gallery unavailable');
  const posts=[];
  for(const row of all.filter(n=>n.tagName==='tr' && /^\d+$/.test(attr(n,'data-no')))){
    const cell=[...nodes(row)].find(n=>hasClass(n,'gall_tit'));
    const link=cell && [...nodes(cell)].find(n=>n.tagName==='a' && attr(n,'href').includes('/board/view/'));
    if(!link)continue;
    const no=attr(row,'data-no');
    posts.push({title:plain(link),url:site+'/board/view/?id=neostock&no='+no,source:'디시 주식갤러리',excerpt:''});
    if(posts.length>=5)break;
  }
  return Promise.all(posts.map(async post=>{
    try {
      const detail=await documentAt(post.url);
      const body=[...nodes(detail)].find(n=>hasClass(n,'write_div'));
      const sentences=plain(body).split(/(?<=[.!?。])\s+|\n/);
      const sentence=sentences.find(line=>topics.some(([, ,pattern])=>pattern.test(line)));
      post.excerpt=(sentence || '').slice(0,140);
    } catch { /* A public title can still contain the stock and the topic. */ }
    return post;
  }));
}
async function toss(stock) {
  const site='https://www.tossinvest.com';
  const source='토스증권';
  try {
    const page=await documentAt(site+'/stocks/A'+stock.code+'/community');
    const links=new Set();
    for(const n of nodes(page)){
      if(n.tagName!=='a')continue;
      const match=attr(n,'href').match(/^(?:https:\/\/www\.tossinvest\.com)?\/community\/posts\/(\d+)\/?(?:[?#].*)?$/);
      if(match)links.add(site+'/community/posts/'+match[1]);
    }
    if(links.size){
      const results=await Promise.allSettled([...links].slice(0,5).map(async url=>{
        const doc=await documentAt(url);
        const tags=[...nodes(doc)].filter(n=>n.tagName==='meta');
        const og=key=>attr(tags.find(n=>attr(n,'property')===key) || {},'content');
        const excerpt=og('og:description');
        if(!excerpt || !relevant(excerpt,stock)) return null;
        return {source,url,title:excerpt.slice(0,75),excerpt:excerpt.slice(0,140)};
      }));
      const posts=results.flatMap(r=>r.status==='fulfilled' && r.value?[r.value]:[]);
      if(posts.length)return {posts,mode:'공개 게시글'};
    }
  } catch { /* Try indexed public posts if the page requires a browser. */ }
  if(!process.env.NAVER_CLIENT_ID || !process.env.NAVER_CLIENT_SECRET) throw Error('Source unavailable');
  const url=new URL('https://openapi.naver.com/v1/search/webkr.json');
  url.search=new URLSearchParams({query:'site:tossinvest.com/community/posts '+stock.name,display:'30'});
  const response=await fetch(url,{signal:AbortSignal.timeout(5000),headers:{
    'X-Naver-Client-Id':process.env.NAVER_CLIENT_ID,'X-Naver-Client-Secret':process.env.NAVER_CLIENT_SECRET,
  }});
  if(!response.ok) throw Error('Search unavailable');
  const data=await response.json();
  if(!Array.isArray(data.items))throw Error('Invalid search response');
  const posts=data.items.flatMap(item=>{
    const match=String(item.link).match(/^https:\/\/(?:www\.|www-aws\.)?tossinvest\.com\/community\/posts\/(\d+)\/?(?:[?#].*)?$/);
    if(!match)return [];
    const excerpt=plain(parseFragment(String(item.description || ''))).slice(0,160);
    return [{source,url:site+'/community/posts/'+match[1],title:plain(parseFragment(String(item.title || ''))).slice(0,100),excerpt}];
  });
  return {posts,mode:'검색 발췌'};
}
const cache=new Map();
export async function communityDigest(stock) {
  const old=cache.get(stock.code);
  if(old && old.until>Date.now())return old.promise;
  const entry={until:Date.now()+300000};
  entry.promise=Promise.allSettled([dc(stock).then(posts=>({posts,mode:'공개 게시글'})),toss(stock)]).then(results=>{
    const sources=results.map((r,i)=>({name:i?'토스증권':'디시 주식갤러리',available:r.status==='fulfilled',mode:r.status==='fulfilled'?r.value.mode:''}));
    const groups=groupDiscussions(results.flatMap(r=>r.status==='fulfilled'?r.value.posts:[]),stock);
    if(sources.some(s=>!s.available) && cache.get(stock.code)===entry)cache.delete(stock.code);
    return {sources,groups,collectedAt:new Date().toISOString()};
  });
  if(cache.size>=300)cache.delete(cache.keys().next().value);
  cache.set(stock.code,entry);
  return entry.promise;
}
