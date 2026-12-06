import {useState} from 'react';
import {Building2} from 'lucide-react';
import {byCode} from '../domestic';

// Resolve by KRX issue identity, never by company-name or domain search.
export function companyLogoUrl(code:string, mic?:string) {
  const issuer = byCode.get(code);
  if (!issuer || (mic && mic !== issuer.mic && mic !== 'XKRX')) return undefined;
  return 'https://ssl.pstatic.net/imgstock/fn/real/logo/stock/Stock'+issuer.code+'.svg';
}

export function CompanyLogo({code,mic,size='normal'}:{code:string;mic?:string;size?:'small'|'normal'|'large'}) {
  const url=companyLogoUrl(code,mic);
  const issuer=byCode.get(code);
  const initials=issuer&&(!mic||mic===issuer.mic||mic==='XKRX')?issuer.name.slice(0,/^[A-Za-z]/.test(issuer.name)?3:2):undefined;
  const [result,setResult]=useState<{url:string;loaded:boolean;failed:boolean}>();
  const current=result?.url===url?result:undefined;
  return <span className={'company-logo company-logo-'+size} aria-hidden="true" data-state={!url||current?.failed?'fallback':current?.loaded?'loaded':'loading'}>
    {initials?<span className="company-logo-fallback">{initials}</span>:<Building2 size={20}/>}
    {url&&!current?.failed&&<img key={url} src={url} alt="" width="40" height="40" loading={size==='large'?'eager':'lazy'} referrerPolicy="no-referrer"
      onLoad={()=>setResult({url,loaded:true,failed:false})} onError={()=>setResult({url,loaded:false,failed:true})}/>} 
  </span>;
}
