import { parse } from 'parse5';
import { questionsForPosts, keywordsForPosts } from '../../shared/communityQuestions.js';
import {naverDiscussions,paxnetDiscussions} from './communitySources.js';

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
  ['실적',/매출|영업이익|순이익|분기.{0,4}실적|잠정실적|분기보고서|사업보고서|반기보고서/],
  ['주주환원',/배당|자사주|자기주식|주식소각/],
  ['수주·공급',/수주|공급계약|계약체결|납품/],
  ['자금조달',/유상증자|무상증자|전환사채|신주인수권|증권발행/],
  ['사업 변화',/인수합병|합병|M&A|분할|시설투자|생산시설|공장.{0,5}증설|인력|감축|구조조정/],
  ['주가·매매',/주가|매수|매도|평단|손절|익절|저항선|지지선|돌파|반등|급등|급락|음전|양전|황말올|수급|외국인|기관|호재|악재/],
  ['반도체·AI',/HBM|DDR|D램|DRAM|낸드|메모리|파운드리|반도체|엔비디아|인공지능|\bAI\b/i],
];
const aliases = {'005930':['삼전'],'000660':['하닉','하이닉스'],'035420':['네이버'],'005380':['현차']};
const spam = /리딩방|오픈[카카]*톡|무료추천|수익보장|원금보장|급등주.{0,5}공개|텔레그램|종목.{0,4}받아가/;
function relevant(text,stock) {
  const terms=[stock.code,stock.name,...(aliases[stock.code]||[])];
  return terms.some(term=>text.toLowerCase().includes(term.toLowerCase())) && !spam.test(text);
}
export function groupDiscussions(posts,stock) {
  const seenUrls=new Set(),seenTexts=new Set(),seenTitles=new Set();
  const groups=new Map();
  for(const post of posts) {
    const text=(post.title+' '+post.excerpt).trim();
    const normalize=value=>String(value||'').replace(/https?:\/\/\S+/g,'').replace(/[\s\p{P}]/gu,'').toLowerCase();
    const body=normalize(post.excerpt),title=normalize(post.title);
    const fingerprint=body.length>=40?body:normalize(text);
    const repeatedTitle=title.length>=14&&seenTitles.has(title);
    if(!fingerprint || seenUrls.has(post.url) || seenTexts.has(fingerprint) || repeatedTitle || spam.test(text)
      || !(post.stockCode===stock.code || relevant(text,stock))) continue;
    const topic=topics.find(([,pattern])=>pattern.test(text));
    seenUrls.add(post.url);seenTexts.add(fingerprint);seenTitles.add(title);
    const label=topic?.[0] || (questionsForPosts([post]).length?'기타 질문':'기타 이야기');
    if(!groups.has(label))groups.set(label,{label,posts:[]});
    groups.get(label).posts.push(post);
  }
  return [...groups.values()].sort((a,b)=>b.posts.length-a.posts.length)
    .map(group=>({...group,questions:questionsForPosts(group.posts),keywords:keywordsForPosts(group.posts,[stock.code,stock.name])}));
}
export function relatedDisclosures(label,rows) {
  const topic=topics.find(([name])=>name===label);
  return topic ? rows.filter(row=>topic[1].test(row.title)).slice(0,3) : [];
}
async function dc(stock) {
  const site='https://gall.dcinside.com';
  const url=new URL('/mgallery/board/lists/',site);
  url.search=new URLSearchParams({id:'krstock',s_type:'search_subject_memo',s_keyword:stock.name});
  const doc=await documentAt(url);
  const all=[...nodes(doc)];
  if(!all.some(n=>hasClass(n,'gall_list')))throw Error('Gallery unavailable');
  const posts=[];
  for(const row of all.filter(n=>n.tagName==='tr' && (/^\d+$/.test(attr(n,'data-no')) || hasClass(n,'us-post')))){
    const cell=[...nodes(row)].find(n=>hasClass(n,'gall_tit'));
    const link=cell && [...nodes(cell)].find(n=>n.tagName==='a' && attr(n,'href').includes('/board/view/'));
    if(!link)continue;
    let target;
    try { target=new URL(attr(link,'href'),site); } catch { continue; }
    const no=target.searchParams.get('no');
    // Only this gallery's own rows, never site-wide search suggestions or arbitrary URLs.
    if(target.origin!==site || target.pathname!=='/mgallery/board/view/' || target.searchParams.get('id')!=='krstock' || !/^\d+$/.test(no||''))continue;
    posts.push({title:plain(link),url:site+'/mgallery/board/view/?id=krstock&no='+no,source:'디시 한국 주식갤러리',excerpt:''});
    if(posts.length>=16)break;
  }
  return Promise.all(posts.map(async (post,index)=>{
    if(index>=8)return post;
    try {
      const detail=await documentAt(post.url);
      const body=[...nodes(detail)].find(n=>hasClass(n,'write_div'));
      const sentences=plain(body).split(/(?<=[.!?。])\s+|\n/);
      const sentence=sentences.find(line=>questionsForPosts([{...post, title:'', excerpt:line}]).length)
        || sentences.find(line=>topics.some(([,pattern])=>pattern.test(line)));
      post.excerpt=(sentence || plain(body)).slice(0,180);
    } catch { /* A public title can still contain the stock and the topic. */ }
    return post;
  }));
}
const cache=new Map();
export async function communityDigest(stock) {
  const old=cache.get(stock.code);
  if(old && old.until>Date.now())return old.promise;
  const entry={until:Date.now()+300000};
  entry.promise=Promise.allSettled([dc(stock).then(posts=>({posts,mode:'공개 게시글'})),paxnetDiscussions(stock),naverDiscussions(stock)]).then(results=>{
    const definitions=[
      {name:'디시 한국 주식갤러리',url:'https://gall.dcinside.com/mgallery/board/lists/?id=krstock&s_type=search_subject_memo&s_keyword='+encodeURIComponent(stock.name)},
      {name:'팍스넷',url:'https://www.paxnet.co.kr/tbbs/list?'+new URLSearchParams({id:stock.code,tbbsType:'L'})},
      {name:'네이버 증권',url:'https://stock.naver.com/domestic/stock/'+stock.code+'/discussion'},
    ];
    const sources=results.map((r,i)=>({...definitions[i],
      available:r.status==='fulfilled',mode:r.status==='fulfilled'?r.value.mode:'',count:r.status==='fulfilled'?r.value.posts.length:0,
      message:r.status==='rejected'?'공개 게시글 제공처 응답을 확인하지 못했어요. 다시 조회해 주세요.':'',
    }));
    const groups=groupDiscussions(results.flatMap(r=>r.status==='fulfilled'?r.value.posts:[]),stock);
    const posts=groups.flatMap(group=>group.posts);
    for(const source of sources)source.retainedCount=posts.filter(post=>post.source===source.name).length;
    if(sources.some(s=>!s.available) && cache.get(stock.code)===entry)cache.delete(stock.code);
    return {sources,groups,keywords:keywordsForPosts(posts,[stock.code,stock.name]),postCount:posts.length,collectedAt:new Date().toISOString()};
  });
  if(cache.size>=300)cache.delete(cache.keys().next().value);
  cache.set(stock.code,entry);
  return entry.promise;
}
