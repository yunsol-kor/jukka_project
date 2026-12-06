import {CircleHelp} from 'lucide-react';
import {useCallback,useId,useState} from 'react';
import {Modal} from './Modal';
import {TermExplanation} from './TermExplanation';
import {financeTerms,metricTermKeys} from '../financeTerms';
export function MetricHelp({metric,label}:{metric:string;label:string}) {
  const [open,setOpen]=useState(false),id=useId();
  const close=useCallback(()=>setOpen(false),[]);
  const term=financeTerms[metricTermKeys[metric]];
  if(!term)return null;
  return <>
    <button type="button" className="metric-help-button" aria-label={label+' 지표 설명'} aria-haspopup="dialog" aria-expanded={open} aria-controls={open?id:undefined} onClick={()=>setOpen(value=>!value)}><CircleHelp size={15} aria-hidden="true"/></button>
    {open&&<Modal title={label+' 용어 설명'} className="term-dialog" onClose={close}><TermExplanation term={term} id={id}/></Modal>}
  </>;
}
