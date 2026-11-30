import { businesses } from './researchData';
import { stocks } from './data';

type Brief = { does: string; products: string[]; good: string; risk: string; check: string; headline: string; group: string };
// 화면용 고정 요약. 실제 투자 권유나 실시간 기업 평가가 아니다.
export const companyBriefs: Record<string, Brief> = {
 '005930': { does: '스마트폰과 가전, 데이터를 저장하는 메모리 반도체를 만드는 회사예요.', products: ['메모리 반도체', '스마트폰', '가전'], good: '예시 실적에서 매출과 영업이익이 회복됐어요.', risk: 'AI 서버용 고성능 메모리 경쟁력을 더 확인해야 해요.', check: '반도체 이익 회복이 다음 분기에도 이어지는지', headline: '실적은 회복 중. 반도체 경쟁력을 더 봐요.', group: 'semiconductor' },
 '000660': { does: '컴퓨터와 AI 서버에 들어가는 메모리 반도체를 만드는 회사예요.', products: ['메모리 반도체', '서버 메모리'], good: '예시 실적에서 영업이익이 흑자로 돌아섰어요.', risk: '메모리 가격이 떨어지면 수익성이 흔들릴 수 있어요.', check: '서버 메모리 수요와 이익 증가가 이어지는지', headline: '흑자로 돌아섰어요. 성장의 지속성을 봐요.', group: 'semiconductor' },
 '035420': { does: '검색·광고·쇼핑 서비스를 운영하고 클라우드 서비스를 파는 회사예요.', products: ['검색 광고', '온라인 쇼핑', '클라우드'], good: '예시 실적에서 매출과 영업이익이 함께 늘었어요.', risk: 'AI와 새 사업에 쓰는 비용이 늘 수 있어요.', check: '새 사업이 비용만큼 이익으로 이어지는지', headline: '꾸준히 성장 중. 새 사업의 이익을 봐요.', group: 'internet' },
 '005380': { does: '자동차를 만들어 팔고 전기차와 하이브리드차도 판매하는 회사예요.', products: ['자동차', '전기차', '하이브리드차'], good: '예시 실적에서 자동차 판매 매출은 늘었어요.', risk: '매출이 늘었지만 영업이익은 줄었어요.', check: '판매 비용을 줄이고 이익을 회복하는지', headline: '매출보다 이익 회복을 먼저 확인해요.', group: 'mobility' },
 '373220': { does: '전기차와 에너지 저장 장치에 들어가는 배터리를 만드는 회사예요.', products: ['전기차 배터리', '에너지 저장 배터리'], good: '전기차와 에너지 저장에 쓰이는 제품을 갖고 있어요.', risk: '예시 실적에서 매출과 영업이익이 모두 줄었어요.', check: '배터리 수요와 공장 가동률이 회복하는지', headline: '수요가 돌아오는지 먼저 확인해요.', group: 'battery' },
 'DEMO01': { does: '데이터센터 서버에 들어가는 메모리 반도체를 만드는 가상 회사예요.', products: ['서버용 메모리'], good: '데이터센터가 늘면 제품이 더 필요할 수 있어요.', risk: '서버용 매출 비중이 공개되지 않았어요.', check: '서버용 제품이 실제 매출에 얼마나 기여하는지', headline: '서버 투자와 연결돼요. 매출 기여는 확인이 필요해요.', group: 'semiconductor' },
 'DEMO02': { does: '데이터센터에 전기를 공급하는 변압기를 만드는 가상 회사예요.', products: ['변압기', '전력 설비'], good: '데이터센터의 전력 설비 투자와 연결돼요.', risk: '고객별 매출 비중과 납기 변동을 확인해야 해요.', check: '수주가 납품과 매출로 이어지는지', headline: '전력 설비 수요와 연결돼요. 납기를 봐요.', group: 'power' },
 'DEMO03': { does: '데이터센터 서버의 열을 식히는 냉각 장비를 만드는 가상 회사예요.', products: ['액체 냉각 장비'], good: '데이터센터가 늘면 냉각 장비도 필요해요.', risk: '계약은 협의 중이고 양산 일정은 늦춰졌어요.', check: '계약 확정과 양산 일정 변경 여부', headline: '기대보다 계약 확정과 일정을 먼저 봐요.', group: 'cooling' },
};
export function relatedCompanies(code: string) {
 const current = companyBriefs[code];
 return stocks.filter(s => s.code !== code).map(stock => {
  const brief = companyBriefs[stock.code];
  let reason = '', rank = 0;
  // 실제 기업과 가상 기업은 같은 목록에 섞지 않는다.
  if (stock.code.startsWith('DEMO') !== code.startsWith('DEMO')) return null;
  if (brief.group === current.group) { reason = '같은 메모리 반도체 사업'; rank = 2; }
  else if (['005380','373220'].includes(code) && ['005380','373220'].includes(stock.code)) { reason = '전기차와 배터리로 연결된 사업'; rank = 1; }
  else if (businesses.some(b=>b.code===code) && businesses.some(b=>b.code===stock.code)) { reason = '데이터센터에 필요한 설비·제품'; rank = 1; }
  return reason ? { stock, reason, rank } : null;
 }).filter((r): r is NonNullable<typeof r> => r !== null).sort((a,b)=>b.rank-a.rank);
}
