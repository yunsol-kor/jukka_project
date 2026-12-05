type Consensus={date:string|null;score:number|null;targetPrice:number|null};
export function AnalystConsensus({consensus,currentPrice,priceAsOf,code}:{consensus:Consensus|null;currentPrice?:number;priceAsOf?:string;code:string}){
 const score=consensus?.score;
 const validScore=typeof score==='number'&&Number.isFinite(score)&&score>=1&&score<=5;
 const target=consensus?.targetPrice;
 const validTarget=typeof target==='number'&&Number.isFinite(target)&&target>0;
 const canCompare=validTarget&&typeof currentPrice==='number'&&Number.isFinite(currentPrice)&&currentPrice>0;
 const difference=canCompare?(target/currentPrice!-1)*100:null;
 const meaning=validScore?(score===5?'강력 매수':score>3?'매수 성향':score===3?'중립':score===1?'강력 매도':'매도 성향'):null;
 return <div className="analyst-consensus">
 {validScore?<><div className="analyst-summary"><strong>{meaning}</strong><span>평균 <b>{score.toFixed(2)}</b> / 5</span></div>
 <p className="analyst-description">{score>3?'평균 투자의견이 중립(3점)을 상회합니다.':score===3?'평균 투자의견이 중립(3점)에 해당합니다.':'평균 투자의견이 중립(3점)을 하회합니다.'}</p>
 <div className="analyst-gauge" role="img" aria-label={'평균 투자의견 '+score.toFixed(2)+'점, 1점 강력 매도부터 5점 강력 매수 중 '+meaning}><div className="analyst-gauge-track"/><i style={{left:(score-1)/4*100+'%'}}/></div>
 <div className="analyst-gauge-labels"><span>1<small>강력 매도</small></span><span>2<small>매도</small></span><span>3<small>중립</small></span><span>4<small>매수</small></span><span>5<small>강력 매수</small></span></div>
 </>:<p className="analyst-description">평균 투자의견 미제공</p>}
 {validTarget?<div className="analyst-target"><div><span>평균 목표주가</span><strong>{target.toLocaleString('ko-KR')}원</strong></div>{difference!==null?<><p>현재가 대비 목표주가 <b className={difference>0?'price-up':difference<0?'price-down':'price-flat'}>{difference>0?'+':''}{difference.toFixed(1)}%</b></p><div className="analyst-price-comparison" role="img" aria-label={'현재가 대비 평균 목표주가 '+(difference>0?'+':'')+difference.toFixed(1)+'%'}><div><span>현재가</span><i style={{width:currentPrice!/Math.max(currentPrice!,target)*100+'%'}}/></div><div><span>목표주가</span><i style={{width:target/Math.max(currentPrice!,target)*100+'%'}}/></div></div>{priceAsOf&&<small className="info-source">가격 비교: {priceAsOf} 기준</small>}</>:<small>현재가 미확인 · 비교 불가</small>}</div>:<p className="analyst-description">평균 목표주가 미제공</p>}
 <p className="analyst-note">1~5점 척도로, 점수가 높을수록 매수 성향이 강합니다. 목표주가는 증권사 추정치이며, 현재가와의 차이는 실현 수익률을 의미하지 않습니다.</p>
 <p className="info-source">투자의견 기준: {consensus?.date||'기준일 미제공'}</p>
 <a className="info-source" href={'https://comp.wisereport.co.kr/company/c1010001.aspx?cmp_cd='+code} target="_blank" rel="noreferrer">투자의견 등급·컨센서스 원문 ↗</a>
 </div>;
}
