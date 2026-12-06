import directory from '../../shared/domestic.json' with {type:'json'};

// Titles are the common field across RSS providers. Conservative filtering is
// preferable to presenting general lifestyle news as investment evidence.
const market=/증시|코스피|코스닥|(?<![가-힣])주가(?![가-힣])|주식|증권시장|상장|공시|코넥스|나스닥|다우지수|S&P\s*500|ETF|IPO|배당주|공매도|자사주|유상증자|무상증자|감자|상한가|하한가|외국인.{0,8}(순매수|순매도)|기관.{0,8}(순매수|순매도)/i;
const macro=/기준금리|연준|FOMC|미연방준비|환율|원화|달러.{0,8}(강세|약세)|소비자물가|생산자물가|인플레|GDP|경제성장률|경기침체|무역수지|경상수지|국제유가|원유.{0,8}(가격|감산|증산)|국채|채권금리|수출.{0,8}(증가|감소|급증|급감|실적)|관세|통화정책|금리.{0,8}(인상|인하|동결)/i;
const companyEvent=/실적|영업이익|순이익|매출|수주|흑자|적자|배당|증자|감자|인수|합병|공장|생산능력|투자계획|설비투자|양산|공급계약|계약체결|판매량|출하량|가동률|규제|보조금|특허|임상|신약|파산|부도|회생|경영권/;
const industry=/반도체|HBM|배터리|이차전지|전기차|자동차|조선|해운|항공|방산|원전|에너지|바이오|제약|철강|화학|통신|디스플레이|데이터센터|로봇|금융지주|증권사/i;
const personal=/예금.{0,12}(가입|이벤트|금리|유치)|대출.{0,12}(신청|조회|갈아타|이벤트)|숨은.{0,8}(돈|퇴직금)|여행객|캐시백|적금.{0,10}(추천|이벤트|금리)|국민.{0,4}배당|표창|수상|시상|업무협약|취임|내정자|부고|결혼|인사발령/;
export function classifyMarketNews(title){
 if(typeof title!=='string')return null;
 if(market.test(title))return '주식·증시';
 if(macro.test(title))return '거시경제';
 if(personal.test(title))return null;
 if(companyEvent.test(title)&&(industry.test(title)||directory.some(row=>row.name.length>=2&&title.includes(row.name))))return '기업·산업';
 return null;
}
