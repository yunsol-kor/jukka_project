import { useState } from 'react';
import { useIdentity } from '../account';
import { filingPeriod, type Filing } from '../companyFilings';
export function CompanyFilings({code,rows}:{code:string;rows:Filing[]}) {
  const {user,accessToken}=useIdentity();
  const [analysis,setAnalysis]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const endpoint='/api/market?code='+code+'&topic=';
  if(!rows.length)return null;
  async function explain() {
    setBusy(true);setError('');
    try {
      const r=await fetch(endpoint+'company',{method:'POST',headers:accessToken ? {Authorization:`Bearer ${accessToken}`} : undefined});
      if(!r.ok)throw Error();
      setAnalysis((await r.json()).summary);
    } catch {setError('기업 분석을 가져오지 못했어요. 다시 시도해 주세요.');}
    finally {setBusy(false);}
  }
  return <section className="filing-panel"><h3>공시로 확인하는 실적</h3><p>OpenDART 연결 재무제표 · 조 원</p>
    <table><thead><tr><th>출처</th><th>매출</th><th>영업이익</th></tr></thead><tbody>{rows.map((f,i)=><tr key={f.url+f.year+f.quarter}><th><a href={f.url} target="_blank" rel="noreferrer">[{i+1}] {filingPeriod(f)} ↗</a></th><td>{f.revenue.toFixed(2)}</td><td>{f.profit.toFixed(2)}</td></tr>)}</tbody></table>
    {user?<button disabled={busy} onClick={explain}>{busy?'공시 분석 중…':'AI 기업 분석'}</button>:<small>로그인하면 공시 수치의 변화와 판단 근거를 AI로 확인할 수 있어요.</small>}
    {analysis && <p className="research-note">{analysis}</p>}{error && <p role="status">{error}</p>}</section>;
}
