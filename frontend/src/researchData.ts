// 모든 자료는 가상 시나리오. 외부 기사·공시 원문 URL을 제공하지 않는다.
export const businesses = [
  { code: 'DEMO01', product: '데이터센터 서버용 메모리 반도체', keywords: ['반도체', '메모리', '서버', '데이터센터'], share: '서버용 매출 비중 미공개', factors: [{ name: '데이터센터 투자', evidence: '서버 증설에 쓰이는 메모리를 공급한다. (예시 사업보고서 · 주요 제품)' }] },
  { code: 'DEMO02', product: '데이터센터 전력 공급용 변압기', keywords: ['전력', '전력기기', '변압기', '데이터센터'], share: '전력기기 사업 매출 60% · 데이터센터 고객별 비중 미공개 (예시)', factors: [{ name: '데이터센터 투자', evidence: '데이터센터 수전 설비용 변압기를 납품한다. (예시 사업보고서 · 고객 및 용도)' }, { name: '설비 납기', evidence: '변압기 제작·설치 일정이 고객 투자 일정에 연결된다. (예시 사업보고서 · 사업 위험)' }] },
  { code: 'DEMO03', product: '국내 데이터센터 액체 냉각 장비 납품', keywords: ['국내', '데이터센터', '냉각', '장비', '액체냉각', '납품'], share: '냉각 사업 및 데이터센터 매출 비중 미공개', factors: [{ name: '데이터센터 투자', evidence: '국내 데이터센터에 액체 냉각 장비를 공급한다. (예시 사업보고서 · 주요 제품)' }, { name: '설비 납기', evidence: '고객 가동 일정에 맞춰 냉각 장비를 설치한다. (예시 사업보고서 · 사업 위험)' }] },
];
export const exampleQueries = ['국내 데이터센터 냉각 장비 납품 기업', '서버 메모리 반도체', '데이터센터 전력 변압기'];
export function reverseSearch(query: string, profiles = businesses) {
  const tokens = query.toLowerCase().split(/\s+/).filter(t => t && !['기업', '회사', '관련', '국내'].includes(t));
  return tokens.length ? profiles.map(b => ({ ...b, matches: b.keywords.filter(k => tokens.some(t => t.includes(k) || k.includes(t))) })).filter(b => b.matches.length > 0).sort((a, b) => b.matches.length - a.matches.length) : [];
}
export const cases = [{ id: 'cooling', code: 'DEMO03', title: '냉각 장비 공급계약, 협의가 확정으로 퍼졌어요', links: ['https://community.example/cooling', 'https://news.example/cooling'], sources: [
  { id: 'report', time: '2026-10-20T09:00:00+09:00', kind: '최초 확인 보도', title: '예시 경제신문', phrase: '공급계약 협의 중', note: '계약 규모와 체결 여부는 미확정', parent: null },
  { id: 'community', time: '2026-10-20T09:20:00+09:00', kind: '커뮤니티 글', title: '예시 게시판', phrase: '수주 확정', note: '원보도의 불확실성이 빠진 표현', parent: null },
  { id: 'follow1', time: '2026-10-20T10:00:00+09:00', kind: '후속 기사', title: '예시 산업뉴스', phrase: '공급계약 협의 진행', note: '예시 경제신문을 인용', parent: 'report' },
  { id: 'follow2', time: '2026-10-20T10:30:00+09:00', kind: '후속 기사', title: '예시 증권뉴스', phrase: '계약 논의 중', note: '예시 경제신문을 인용', parent: 'report' },
  { id: 'filing', time: '2026-10-20T15:00:00+09:00', kind: '공식 공시', title: '예시 조회공시 답변', phrase: '협의 중이며 확정된 사항 없음', note: '공급계약 체결 공시가 아님', parent: null },
] }];
export type Report = { id: string; name: string; date: string; sections: Record<string, string> };
export const reports: Record<string, Report[]> = { DEMO03: [
 { id: 'half', name: '2026 반기보고서 (예시)', date: '2026-06-30', sections: { '사업의 내용 · 생산 일정': '양산 개시 예정 2027년 상반기', '사업 위험 · 고객 집중': '단일 고객 의존도가 높음', '사업의 내용 · 제품': '액체 냉각 장비 공급' } },
 { id: 'quarter', name: '2026 3분기보고서 (예시)', date: '2026-09-30', sections: { '사업의 내용 · 생산 일정': '양산 개시 예정 2027년 하반기', '사업의 내용 · 제품': '액체 냉각 장비 공급', '사업 위험 · 납기': '고객 가동 일정에 따라 납기가 변동될 수 있음' } },
] };
export function reportChanges(before: Report, after: Report) {
 return [...new Set([...Object.keys(before.sections), ...Object.keys(after.sections)])].filter(key => before.sections[key] !== after.sections[key]).map(key => ({ key, before: before.sections[key], after: after.sections[key], kind: !before.sections[key] ? '추가' : !after.sections[key] ? '삭제' : '수정' }));
}
export const earnings = [
 { id: 'q3', code: 'DEMO03', name: '2026년 3분기 영업이익', previous: 100, estimate: 130, actual: 120, cutoff: '2026-10-19 18:00 KST', announced: '2026-10-20 16:00 KST', previousPeriod: '2025년 3분기' },
 { id: 'q2', code: 'DEMO03', name: '2026년 2분기 영업이익', previous: 80, estimate: null, actual: 100, cutoff: null, announced: '2026-07-20 16:00 KST', previousPeriod: '2025년 2분기' },
];
export function compareValue(actual: number, base: number) {
 if (base <= 0) return '기준값이 0 이하로 증감률 비교 불가';
 const value = (actual - base) / base * 100;
 return `${Number(Math.abs(value).toFixed(1))}% ${value >= 0 ? '증가' : '감소'}`;
}
export function exposures(codes: string[], profiles = businesses) {
 const factors = new Map<string, { code: string; evidence: string }[]>();
 profiles.filter(b => codes.includes(b.code)).forEach(b => b.factors.forEach(f => factors.set(f.name, [...(factors.get(f.name) || []), { code: b.code, evidence: f.evidence }])));
 return [...factors].filter(([, members]) => members.length >= 2).sort((a,b) => b[1].length-a[1].length);
}
