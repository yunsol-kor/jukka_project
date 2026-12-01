import {expect,it} from 'vitest';
import {classifyMarketNews} from './newsRelevance.js';
it('주식 및 거시경제·기업 실적은 남긴다',()=>{
 expect(classifyMarketNews('코스피, 외국인 매수세 이어지며 5300선')).toBe('주식·증시');
 expect(classifyMarketNews('미 연준 기준금리 동결, 환율 급등')).toBe('거시경제');
 expect(classifyMarketNews('삼성전자 영업이익 개선, HBM 수주 확대')).toBe('기업·산업');
});
it('금융 매체의 생활·인사·홍보 기사도 제외한다',()=>{
 for(const title of ['남경주가 선택한 국민참여재판…배심원 평결의 효력은?', '은행권 연말 여행객 잡기 경쟁','3개월만 맡겨도 연 3% 은행 단기 예금 유치전','박종복 은행연합회장 취임','김인수 스트라드비젼 데이터혁신센터장, 부총리 표창 수상','모바일로 찾은 숨은 내 퇴직금','반도체 초과세수로 국민 배당 논란'])expect(classifyMarketNews(title)).toBeNull();
});
