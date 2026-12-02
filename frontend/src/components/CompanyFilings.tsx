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
  return <section className="filing-panel"><h3>공시 원문과 기업 분석</h3>
    <details><summary>기간별 공시 원문</summary><ul>{rows.map(f=><li key={f.url+f.year+f.quarter}><a href={f.url} target="_blank" rel="noreferrer">{filingPeriod(f)}</a></li>)}</ul></details>
    {user?<button disabled={busy} onClick={explain}>{busy?'공시 분석 중…':'AI 기업 분석'}</button>:<small>로그인하면 공시 수치의 변화와 판단 근거를 AI로 확인할 수 있어요.</small>}
    {analysis && <p className="research-note">{analysis}</p>}{error && <p role="status">{error}</p>}</section>;
}
