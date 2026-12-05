import {CircleHelp} from 'lucide-react';
import {useId,useState} from 'react';
const explanations:Record<string,string>={
 marketValue:'시가총액 = 주가 × 상장주식 수. 시장에서 평가하는 기업의 전체 주식 가치입니다. 기업 규모를 비교할 때 활용하며, 실적이나 부채를 직접 나타내지는 않습니다.',
 accumulatedTradingVolume:'거래량은 해당 거래일에 체결된 주식 수입니다. 최근 평균과 비교해 거래 참여가 늘었는지 확인합니다. 거래량 증가만으로 상승을 의미하지는 않습니다.',
 accumulatedTradingValue:'거래대금은 체결 가격 × 체결 수량을 합산한 금액입니다. 해당 종목에 거래가 얼마나 집중됐는지 보여주며, 순유입 금액과는 다릅니다.',
 foreignRate:'외인소진율 = 외국인 보유주식 수 ÷ 외국인 취득 가능 한도 × 100. 전체 발행주식 대비 보유율과 다를 수 있으며, 높다는 이유만으로 긍정적으로 판단하기 어렵습니다.',
 highPriceOf52Weeks:'최근 52주 동안의 최고 거래가격입니다. 현재 주가의 과거 범위 내 위치를 볼 때 사용하며, 향후 목표주가를 뜻하지 않습니다.',
 lowPriceOf52Weeks:'최근 52주 동안의 최저 거래가격입니다. 낮은 가격에 근접했다고 반드시 저평가는 아니며, 실적과 하락 배경을 함께 확인합니다.',
 per:'PER(주가수익비율) = 주가 ÷ 주당순이익(EPS). 이익 대비 주가 수준을 나타냅니다. 동종업계·과거 수준과 비교하며, 낮은 PER만으로 저평가를 판단하지 않습니다. 적자일 때는 해석이 제한됩니다.',
 pbr:'PBR(주가순자산비율) = 주가 ÷ 주당순자산(BPS). 장부상 순자산 대비 주가 수준을 나타냅니다. 1배 미만이어도 수익성 저하나 자산가치 하락 가능성을 함께 확인해야 합니다.',
 eps:'EPS(주당순이익)는 보통주 1주에 귀속되는 순이익입니다. 수익성 추이를 비교할 때 활용합니다. 일회성 이익이나 주식 수 변동으로 달라질 수 있습니다.',
 bps:'BPS(주당순자산)는 보통주 1주에 해당하는 장부상 순자산입니다. 실제 매각가치나 청산 시 받을 금액과 일치하지 않을 수 있습니다.',
 dividendYieldRatio:'배당수익률 = 주당배당금 ÷ 기준 주가 × 100. 주가 대비 현금배당 수준입니다. 과거 배당을 기준으로 하며, 향후 동일한 배당을 보장하지 않습니다.',
 dividend:'주당배당금은 1주당 지급되는 배당액입니다. 표시된 결산기간을 확인하고, 배당 지속성은 이익과 현금흐름을 함께 검토합니다.',
 cnsPer:'추정 PER = 주가 ÷ 증권사 추정 주당순이익. 미래 이익 전망을 반영하며, 확정 실적 기준 PER과 구분합니다. 추정치가 바뀌면 배율도 달라집니다.',
 cnsEps:'추정 EPS는 증권사가 예상한 주당순이익의 컨센서스입니다. 확정 이익이 아니며, 실적 발표와 전망 수정에 따라 달라질 수 있습니다.'
};
export function MetricHelp({metric,label}:{metric:string;label:string}){const [open,setOpen]=useState(false),id=useId();const text=explanations[metric];if(!text)return null;return <><button type="button" className="metric-help-button" aria-label={label+' 지표 설명'} aria-expanded={open} aria-controls={id} onClick={()=>setOpen(!open)}><CircleHelp size={15} aria-hidden="true"/></button>{open&&<span className="metric-help-content" id={id} role="note">{text}<a href="https://kind.krx.co.kr/external/dst/guidebook/Investment_Indicators_KOR.pdf" target="_blank" rel="noreferrer">KRX 투자지표 안내 ↗</a></span>}</>;}
