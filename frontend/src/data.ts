export type Financial = { label: string; revenue: number; profit: number; net: number };
export type Stock = {
  code: string; name: string; initial: string; color: string; sector: string;
  price: number; change: number; per: number; pbr: number; cap: string;
  annual: Financial[]; quarterly: Financial[]; summary: string; positive: string; caution: string;
};

// 화면 검증용 고정 fixture. 실시간 시세·공시·LLM 결과가 아니다.
export const stocks: Stock[] = [
  { code: '005930', name: '삼성전자', initial: 'S', color: '#e9eefb', sector: '반도체 · KOSPI', price: 53200, change: 1.14, per: 10.8, pbr: 0.92, cap: '317.6조',
    annual: [{ label: '2022', revenue: 302.2, profit: 43.4, net: 55.7 }, { label: '2023', revenue: 258.9, profit: 6.6, net: 15.5 }, { label: '2024', revenue: 300.9, profit: 32.7, net: 34.5 }],
    quarterly: [{ label: '2024 Q1', revenue: 71.9, profit: 6.6, net: 6.8 }, { label: '2024 Q2', revenue: 74.1, profit: 10.4, net: 9.8 }, { label: '2024 Q3', revenue: 79.1, profit: 9.2, net: 10.1 }, { label: '2024 Q4', revenue: 75.8, profit: 6.5, net: 7.8 }],
    summary: '실적은 회복 중, 반도체의 다음을 살펴볼 때', positive: '매출과 영업이익이 전년보다 늘었어요. 반도체 업황 회복이 실적 개선으로 이어지는지 확인해 보세요.', caution: '실적 회복이 앞으로도 이어질지는 불확실해요. 고부가 메모리 경쟁력과 사업별 수익성을 함께 살펴보세요.' },
  { code: '000660', name: 'SK하이닉스', initial: 'SK', color: '#fff0e9', sector: '반도체 · KOSPI', price: 173900, change: 2.66, per: 12.4, pbr: 1.81, cap: '126.6조',
    annual: [{ label: '2022', revenue: 44.6, profit: 6.8, net: 2.2 }, { label: '2023', revenue: 32.8, profit: -7.7, net: -9.1 }, { label: '2024', revenue: 66.2, profit: 23.5, net: 19.8 }],
    quarterly: [{ label: '2024 Q1', revenue: 12.4, profit: 2.9, net: 1.9 }, { label: '2024 Q2', revenue: 16.4, profit: 5.5, net: 4.1 }, { label: '2024 Q3', revenue: 17.6, profit: 7.0, net: 5.8 }, { label: '2024 Q4', revenue: 19.8, profit: 8.1, net: 8.0 }],
    summary: '흑자 전환, 성장의 지속성을 확인할 때', positive: '예시 실적에서 매출 증가와 영업이익 흑자 전환을 확인할 수 있어요.', caution: '메모리 가격 변동과 설비 투자 부담을 함께 확인해야 해요.' },
  { code: '035420', name: 'NAVER', initial: 'N', color: '#e8f7e8', sector: '인터넷 · KOSPI', price: 198500, change: -0.75, per: 18.6, pbr: 1.23, cap: '31.5조',
    annual: [{ label: '2022', revenue: 8.2, profit: 1.3, net: 0.7 }, { label: '2023', revenue: 9.7, profit: 1.5, net: 1.0 }, { label: '2024', revenue: 10.7, profit: 2.0, net: 1.9 }],
    quarterly: [{ label: '2024 Q1', revenue: 2.5, profit: 0.4, net: 0.5 }, { label: '2024 Q2', revenue: 2.6, profit: 0.5, net: 0.3 }, { label: '2024 Q3', revenue: 2.7, profit: 0.5, net: 0.5 }, { label: '2024 Q4', revenue: 2.9, profit: 0.6, net: 0.6 }],
    summary: '꾸준한 매출 성장, 새 사업의 수익성은?', positive: '예시 데이터에서 매출과 영업이익이 함께 증가하는 모습을 보여요.', caution: 'AI 투자 비용과 신규 사업의 수익 기여도를 확인해 보세요.' },
  { code: '005380', name: '현대차', initial: 'H', color: '#e9eff3', sector: '자동차 · KOSPI', price: 212000, change: 0.95, per: 4.8, pbr: 0.53, cap: '44.4조',
    annual: [{ label: '2022', revenue: 142.5, profit: 9.8, net: 8.0 }, { label: '2023', revenue: 162.7, profit: 15.1, net: 12.3 }, { label: '2024', revenue: 175.2, profit: 14.2, net: 13.2 }],
    quarterly: [{ label: '2024 Q1', revenue: 40.7, profit: 3.6, net: 3.4 }, { label: '2024 Q2', revenue: 45.0, profit: 4.3, net: 4.2 }, { label: '2024 Q3', revenue: 42.9, profit: 3.6, net: 3.2 }, { label: '2024 Q4', revenue: 46.6, profit: 2.7, net: 2.4 }],
    summary: '매출 성장 속, 이익의 변화를 읽어보세요', positive: '예시 데이터에서 연간 매출의 증가 추세를 확인할 수 있어요.', caution: '매출 증가와 달리 영업이익은 감소했어요. 판매 비용과 사업 환경을 함께 살펴보세요.' },
  { code: '373220', name: 'LG에너지솔루션', initial: 'LG', color: '#f9e9ee', sector: '배터리 · KOSPI', price: 348000, change: -1.28, per: 72.4, pbr: 3.64, cap: '81.4조',
    annual: [{ label: '2022', revenue: 25.6, profit: 1.2, net: 0.8 }, { label: '2023', revenue: 33.7, profit: 2.2, net: 1.6 }, { label: '2024', revenue: 25.6, profit: 0.6, net: -0.3 }],
    quarterly: [{ label: '2024 Q1', revenue: 6.1, profit: 0.2, net: 0.1 }, { label: '2024 Q2', revenue: 6.2, profit: 0.2, net: -0.1 }, { label: '2024 Q3', revenue: 6.9, profit: 0.4, net: 0.1 }, { label: '2024 Q4', revenue: 6.4, profit: -0.2, net: -0.4 }],
    summary: '수요 둔화 속, 수익성 회복을 살펴볼 때', positive: '사업 규모와 고객 기반을 장기적인 관점에서 살펴볼 수 있어요.', caution: '예시 데이터에서 매출과 이익이 감소했어요. 수요와 가동률 변화를 확인해 보세요.' },
];

// 가상 기업도 기존 검색·관심종목·상세 화면을 사용한다.
for (const [code, name, sector, initial] of [
 ['DEMO01', '주까반도체 (가상)', '반도체', '반'],
 ['DEMO02', '주까전력 (가상)', '전력기기', '전'],
 ['DEMO03', '주까냉각 (가상)', '냉각 장비', '냉'],
]) stocks.push({ ...stocks[0], code, name, sector: sector + ' · 가상 기업', initial,
 summary: '데이터센터 투자와 연결되는 사업을 살펴보세요',
 positive: '리서치에서 제품과 사업 연결 근거를 확인할 수 있어요.',
 caution: '가상 기업의 학습용 수치이며 실제 투자 자료가 아니에요.' });

export const glossary = {
 ROE:{title:'자기자본이익률',description:'자기자본 대비 순이익의 비율이에요.',note:'일회성 이익과 부채를 함께 살펴보세요. 해당 기업의 공개 수치가 없으면 계산하지 않아요.'},
 영업이익률:{title:'매출 중 본업 이익의 비율',description:'영업이익을 매출액으로 나누고 100을 곱해요.',note:'동일 기간과 같은 업종을 비교하세요.'},
  PER: { title: '주가수익비율', description: '주가가 주당순이익의 몇 배인지 보여줘요. 기업이 벌어들이는 이익과 주가를 비교하는 지표예요.', note: '낮다고 항상 저평가는 아니에요. 적자 기업에는 해석이 어렵고, 같은 업종·기준기간과 비교해야 해요.' },
  PBR: { title: '주가순자산비율', description: '주가가 주당순자산의 몇 배인지 보여줘요. 기업의 순자산과 시장에서 평가하는 가격을 비교해요.', note: '1배 미만이어도 무조건 저평가는 아니에요. 자산의 질과 수익성을 함께 살펴보세요.' },
  영업이익: { title: '본업으로 벌어들인 이익', description: '제품이나 서비스를 팔아 번 매출에서 원가와 판매·관리 비용을 뺀 금액이에요.', note: '순이익과는 달라요. 이자나 세금 등 영업 외 항목이 포함되는지 구분해 보세요.' },
  매출액: { title: '제품과 서비스를 팔아 번 돈', description: '기업이 일정 기간 상품이나 서비스를 판매하여 얻은 수익의 총액이에요.', note: '매출이 늘어도 비용이 더 크게 늘면 이익은 줄어들 수 있어요.' },
};
export type Term = keyof typeof glossary;
export const formatPrice = (value: number) => value.toLocaleString('ko-KR');
export const filterStocks = (query: string) => stocks.filter(s => `${s.name}${s.code}`.toLowerCase().includes(query.trim().toLowerCase()));

export const newsFor = (stock: Stock) => [
  { category: '산업 동향', title: `${stock.name}, 다음 실적에서 살펴볼 핵심 지표는?`, description: '매출의 흐름과 사업별 수익성을 함께 읽는 방법을 정리했어요.', source: '주까 에디토리얼', time: '예시 콘텐츠', icon: 'chart', url: `https://search.naver.com/search.naver?where=news&query=${encodeURIComponent(stock.name)}` },
  { category: '기업 알아보기', title: `${stock.sector.split(' · ')[0]} 산업의 흐름, 어떻게 읽을까요?`, description: '산업의 변화가 기업의 실적으로 이어지는 과정을 알아봐요.', source: '주까 에디토리얼', time: '예시 콘텐츠', icon: 'layers', url: `https://search.naver.com/search.naver?where=news&query=${encodeURIComponent(stock.sector.split(' · ')[0])}` },
  { category: '투자 공부', title: '숫자 뒤의 이야기, 사업보고서 읽는 첫걸음', description: '처음이라 막막한 공시에서 꼭 확인할 내용을 짚어봤어요.', source: '주까 에디토리얼', time: '예시 콘텐츠', icon: 'book', url: 'https://dart.fss.or.kr/' },
];
