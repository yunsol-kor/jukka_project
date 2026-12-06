import {useEffect,useState} from 'react';
import {Mail,Clock3} from 'lucide-react';
import {useIdentity} from '../account';
import type {Stock} from '../data';
export function WeeklyReport({stock:_stock}:{stock?:Pick<Stock,'code'|'name'>}){
 const {user,accessToken}=useIdentity();
 const [state,setState]=useState<{subscribed:boolean;available:boolean}|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[attempt,retry]=useState(0);
 const [failed,setFailed]=useState(false),[unavailable,setUnavailable]=useState(false);
 useEffect(()=>{setState(null);setMessage('');setFailed(false);setUnavailable(false);if(!user)return;const ctl=new AbortController();fetch('/api/subscription',{headers:accessToken?{Authorization:'Bearer '+accessToken}:{},signal:ctl.signal}).then(async r=>{if(ctl.signal.aborted)return;if(r.status===503){setUnavailable(true);return;}if(!r.ok)throw Error();const v=await r.json();if(!ctl.signal.aborted)setState(v);}).catch(()=>{if(!ctl.signal.aborted){setFailed(true);setMessage('구독 상태를 불러오지 못했어요.');}});return()=>ctl.abort();},[user?.email,accessToken,attempt]);
 async function change(){if(!state||busy)return;setBusy(true);setMessage('');const owner=user?.email;try{let codes:string[]=[];try{const raw=JSON.parse(localStorage.getItem('jukka-watchlist:'+owner)||'[]');if(Array.isArray(raw))codes=raw;}catch{}const r=await fetch('/api/subscription',{method:'POST',headers:{'Content-Type':'application/json',...(accessToken?{Authorization:'Bearer '+accessToken}:{})},body:JSON.stringify({subscribe:!state.subscribed,codes})});if(!r.ok)throw Error();const result=await r.json();setState(result);setMessage(result.subscribed?'주간 리포트를 신청했어요.':'구독을 해지했어요.');}catch{setMessage('설정을 저장하지 못했어요. 다시 시도해 주세요.');}finally{setBusy(false);}}
 const status=unavailable?'준비 중':failed?'조회 실패':state?(state.subscribed?'구독 중':'미구독'):'확인 중';
 return <section className="weekly-settings" aria-label="주간 리포트 구독">
  <div className="weekly-heading"><h3><Mail size={18} aria-hidden="true"/>주간 리포트</h3>{user&&<span className={'weekly-badge'+(state?.subscribed?' is-subscribed':'')} role="status">구독 상태: {status}</span>}</div>
  <p className="weekly-schedule"><Clock3 size={14} aria-hidden="true"/>매주 월요일 오전 9시 (한국 시간)</p>
  <p className="weekly-description">관심종목의 주간 주가 변화, 주요 뉴스, AI 분석 요약과 주까 상세 링크를 보내드려요.</p>
  <small>관심종목이 없으면 주요 기업 3곳의 주간 소식을 보내드려요. 자료를 확인하지 못한 항목은 미확인으로 표시합니다.</small>
  {user?<>
   <p className="weekly-recipient">수신 이메일: <strong>{user.email}</strong></p>
   {state&&<button className="weekly-action" disabled={busy||(!state.subscribed&&!state.available)} aria-pressed={state.subscribed} onClick={change}>{busy?'저장 중':state.subscribed?'구독 해지':'주간 리포트 신청'}</button>}
   {(unavailable||(state&&!state.available))&&<small className="weekly-unavailable">현재 이메일 발송 설정을 준비 중이에요.</small>}
   {failed&&<button className="weekly-action" onClick={()=>retry(n=>n+1)}>구독 상태 다시 조회</button>}
  </>:<p>로그인 후 내 정보에서 신청할 수 있어요.</p>}
  {message&&<p className="weekly-message" role="status">{message}</p>}
 </section>;
}
