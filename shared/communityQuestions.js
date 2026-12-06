// Keep question wording and evidence together. Never synthesize a question from a topic label.
export function questionsForPosts(posts) {
  const seen = new Set();
  return (Array.isArray(posts) ? posts : []).flatMap(post => {
    if (!post || typeof post.url !== 'string' || !/^https?:\/\//.test(post.url)) return [];
    return [post.title, post.excerpt].flatMap(value => {
      if (typeof value !== 'string') return [];
      // Query strings in article links are not community questions (e.g. `article.asp?id=...`).
      return (value.replace(/https?:\/\/\S+/g,' ').match(/[^.!?。\n]+[.!?。]?/g) || []).flatMap(sentence => {
        const text = sentence.replace(/\s+/g, ' ').trim();
        if (!text || !/[가-힣]/.test(text) || !/\?|？|궁금|문의|언제|어떻게|왜|인가요|있나요|되나요|할까요|일까요|얼마|아시는|알려주/.test(text)) return [];
        const fingerprint = text.replace(/[\s\p{P}]/gu, '').toLowerCase();
        if (seen.has(fingerprint)) return [];
        seen.add(fingerprint);
        return [{text, url:post.url}];
      });
    });
  }).slice(0, 8);
}

const keywordPatterns = [
  /HBM\d*[A-Za-z]*|DDR\d*|D램|DRAM|낸드|메모리|파운드리|반도체|엔비디아|인공지능|\bAI\b/gi,
  /배당|자사주|소각|매출|영업이익|순이익|실적|수주|공급계약|유상증자|전환사채|합병|시설투자/g,
  /저항선|지지선|돌파|신고가|반등|음전|양전|급등|급락|하락|상승|매수|매도|손절|익절|평단|수급|외국인|기관|개미|공매도|거래량|호재|악재|목표가/g,
];
const stopWords = new Set(['오늘','내일','어제','지금','이번','정말','진짜','그냥','다시','아직','이거','저거','여기','저기','이제','근데','그래서','그리고','합니다','입니다','있다','없다','있는데','같은','같다','하는','하면','해서','이렇게','어떻게','왜','언제','삼전','하닉','하이닉스','네이버','현차','만원','억원','만명','official','app','dc']);
export function keywordsForPosts(posts, excluded = []) {
  const counts = new Map();
  const ignored = new Set([...stopWords,...excluded.map(value=>value.toLowerCase())]);
  for (const post of Array.isArray(posts) ? posts : []) {
    const text = [post?.title,post?.excerpt].filter(value=>typeof value==='string').join(' ').replace(/https?:\/\/\S+/g,' ');
    const found = new Set();
    for (const pattern of keywordPatterns) {
      pattern.lastIndex=0;
      for (const match of text.matchAll(pattern)) found.add(match[0].toUpperCase());
    }
    // Include repeated words outside the topic dictionary, without inventing a label or question.
    for (const word of text.match(/[가-힣A-Za-z][가-힣A-Za-z0-9]{1,19}/g)||[]) {
      if ([...ignored].some(term=>word.toLowerCase()===term || (word.toLowerCase().startsWith(term)&&/^[은는이가을를의에서로와과도]+$/.test(word.slice(term.length)))) || /^[ㅋㅎㅠㅜㄷ]+$/.test(word)) continue;
      if (!keywordPatterns.some(pattern=>{pattern.lastIndex=0;return pattern.test(word);})) found.add(word.toUpperCase());
    }
    for (const word of found) {
      if (ignored.has(word.toLowerCase())) continue;
      counts.set(word,(counts.get(word)||0)+1);
    }
  }
  return [...counts].filter(([word,count])=>count>=2 || keywordPatterns.some(pattern=>{pattern.lastIndex=0;return pattern.test(word);}))
    .map(([text,count])=>({text,count})).sort((a,b)=>b.count-a.count || a.text.localeCompare(b.text,'ko')).slice(0,12);
}
