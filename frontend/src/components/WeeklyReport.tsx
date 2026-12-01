import { useEffect, useState } from 'react';
import { useIdentity } from '../account';
import type { Stock } from '../data';

export function WeeklyReport({stock}: {stock: Pick<Stock,'code'|'name'>}) {
  const [subscribed,setSubscribed] = useState(false);
  const [message,setMessage] = useState('');
  const {user,mail,accessToken} = useIdentity();
  const endpoint='/api/market?topic=weekly&code='+stock.code;
  const [ready,setReady]=useState(false);
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    if(!mail || !user)return;
    let active=true;
    fetch(endpoint,{headers:accessToken ? {Authorization:`Bearer ${accessToken}`} : undefined}).then(async r=>{if(!r.ok)throw Error();return r.json();}).then(v=>{if(active){setSubscribed(v.subscribed);setReady(true);}}).catch(()=>{if(active)setMessage('구독 정보를 불러오지 못했어요.');});
    return ()=>{active=false;};
  },[mail,user?.email,accessToken,endpoint]);
  async function change() {
    if (!mail || !user || !ready) return;
      setBusy(true);
      try {
        const headers = new Headers({'Content-Type':'application/json'});
        if (accessToken) headers.set('Authorization',`Bearer ${accessToken}`);
        const r=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({subscribe:!subscribed})});
        if(!r.ok)throw Error();
        setSubscribed((await r.json()).subscribed);setMessage('구독 설정을 저장했어요.');
      } catch {setMessage('구독 설정을 저장하지 못했어요.');}
      finally {setBusy(false);}
  }
  return <><h4>주간 AI 리포트</h4>
    <p>{mail ? (user ? user.email+' · 매주 월요일 오전 9시 발송' : 'Google 로그인 후 이메일로 받아볼 수 있어요.') : '현재 이메일 구독을 사용할 수 없어요.'}</p>
    {mail && user && <button disabled={busy || !ready} aria-pressed={subscribed} onClick={change}>{subscribed ? '이메일 구독 해지' : '이메일 구독'}</button>}
    {message && <p role="status">{message}</p>}</>;
}
