import {parse,parseFragment} from 'parse5';

function* nodes(node){yield node;for(const child of node.childNodes||[])yield* nodes(child);}
const attr=(node,key)=>node.attrs?.find(a=>a.name===key)?.value||'';
const hasClass=(node,name)=>attr(node,'class').split(/\s+/).includes(name);
function plain(node){
  if(!node||['script','style','noscript','iframe'].includes(node.tagName)||hasClass(node,'board-view-func'))return '';
  if(node.nodeName==='#text')return node.value;
  return (node.childNodes||[]).map(plain).join(' ').replace(/\s+/g,' ').trim();
}
const spam=/리딩방|오픈[카카]*톡|무료추천|수익보장|원금보장|텔레그램|종목.{0,4}받아가|스탁론|급등주.{0,5}공개|\d+배.{0,8}(?:폭등|급등)|(?:폭등|급등).{0,8}\d+배/;
const finance=/주가|주식|실적|매출|영업이익|순이익|배당|자사주|소각|증자|공급|수주|계약|합병|M&A|인력|감축|공장|노조|제품|반도체|HBM|메모리|파운드리|매수|매도|평단|익절|손절|하락|상승|급락|급등|음전|양전|돌파|저항|지지선|수급|외국인|기관|공매도|거래량|목표가|관세|환율|영업|적자|흑자|상장|주주|코스피|코스닥|\d[\d,.]*\s*(?:원|만|조|%)/i;
const political=/탄핵|내란|국힘|민주당|정권|정치|대통령|가해자|피해자|피습|암살/;
const businessPolicy=/관세|수출|법안|규제|보조금|금리|정책/;
const aliases={'005930':['삼전','삼전닉스'],'000660':['하닉','하이닉스','삼전닉스'],'035420':['네이버'],'005380':['현차'],'247540':['에코프로BM']};
function mentionsStock(text,stock){return [stock.code,stock.name,...(aliases[stock.code]||[])].some(term=>text.toLowerCase().includes(term.toLowerCase()));}
const options=()=>({signal:AbortSignal.timeout(5000),redirect:'error',headers:{'User-Agent':'Jukka/1.0 (public stock discussions)'}});
const sourceError=()=>Error('Public community response unavailable');

export function parseNaverPosts(data,stock){
  if(!data||!Array.isArray(data.posts))throw sourceError();
  const seen=new Set();
  return data.posts.flatMap(post=>{
    // Trust only the explicit issue identity returned by the public endpoint, never profile/name matching.
    if(!post||post.itemCode!==stock.code||post.discussionType!=='domesticStock'||!/^\d+$/.test(String(post.id))||post.isCleanbotPassed===false)return [];
    const id=String(post.id);
    if(seen.has(id))return [];
    const title=plain(parseFragment(typeof post.title==='string'?post.title:''));
    const body=plain(parseFragment(typeof post.contentSwReplaced==='string'?post.contentSwReplaced:typeof post.contentSwReplacedButImg==='string'?post.contentSwReplacedButImg:''));
    const text=title+' '+body;
    if((!title&&!body)||spam.test(text)||!finance.test(text)
      ||(political.test(text)&&!mentionsStock(text,stock)&&!businessPolicy.test(text)))return [];
    seen.add(id);
    const time=typeof post.writtenAt==='string'?post.writtenAt:'';
    const stamp=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(time)?time+'+09:00':time;
    return [{source:'네이버 증권',stockCode:stock.code,title:title||body.slice(0,80),excerpt:body.slice(0,180),
      url:'https://stock.naver.com/domestic/stock/'+stock.code+'/discussion/'+id,
      ...(Number.isFinite(Date.parse(stamp))?{date:new Date(stamp).toISOString()}:{}),
    }];
  }).slice(0,20);
}

export async function naverDiscussions(stock){
  const url=new URL('https://stock.naver.com/api/community/discussion/posts');
  url.search=new URLSearchParams({itemCode:stock.code,discussionType:'domesticStock',isHolderOnly:'false',excludesItemNews:'true',isItemNewsOnly:'false',isCleanbotPassedOnly:'true',pageSize:'30'});
  const response=await fetch(url,options());
  if(!response.ok)throw sourceError();
  return {posts:parseNaverPosts(await response.json(),stock),mode:'공개 종목토론'};
}

export function parsePaxnetList(html,stock){
  const all=[...nodes(parse(html))];
  const board=all.find(node=>attr(node,'id')==='comm-list');
  const issue=all.find(node=>node.tagName==='input'&&attr(node,'name')==='id');
  if(!board||!issue||attr(issue,'value')!==stock.code)throw sourceError();
  const posts=[],seen=new Set();
  for(const link of nodes(board)){
    if(link.tagName!=='a')continue;
    // Extract a numeric identifier; never execute the site's javascript: link.
    const match=attr(link,'href').match(/^javascript:\s*bbsWrtView\((\d+)\);?$/);
    if(!match||seen.has(match[1]))continue;
    const title=plain(link);
    if(!mentionsStock(title,stock)||spam.test(title)||!finance.test(title))continue;
    seen.add(match[1]);
    posts.push({source:'팍스넷',stockCode:stock.code,title,excerpt:'',url:'https://www.paxnet.co.kr/tbbs/view?'+new URLSearchParams({id:stock.code,seq:match[1]})});
    if(posts.length>=12)break;
  }
  return posts;
}

export async function paxnetDiscussions(stock){
  const url=new URL('https://www.paxnet.co.kr/tbbs/list');
  url.search=new URLSearchParams({id:stock.code,tbbsType:'L'});
  const response=await fetch(url,options());
  if(!response.ok)throw sourceError();
  const posts=parsePaxnetList(await response.text(),stock);
  const details=await Promise.all(posts.map(async(post,index)=>{
    if(index>=6)return post;
    try{
      const response=await fetch(post.url,options());
      if(!response.ok)return post;
      const all=[...nodes(parse(await response.text()))];
      const body=all.find(node=>attr(node,'id')==='bbsWrtCntn');
      const text=plain(body);
      if(spam.test(text))return null;
      return {...post,excerpt:text.slice(0,180)};
    }catch{return post;}
  }));
  return {posts:details.filter(Boolean),mode:'공개 종목토론'};
}
