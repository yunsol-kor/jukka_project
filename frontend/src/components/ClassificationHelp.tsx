import {useId,useState} from 'react';
import {CircleHelp} from 'lucide-react';
import {recommendationLabel,recommendationHelp} from '../lib/recommendationLabels';
export function ClassificationHelp({label}:{label:'관심 후보'|'관망'|'주의 필요'}) {
  const [open,setOpen]=useState(false),id=useId();
  return <span className="classification-help" onPointerEnter={event=>{if(event.pointerType!=='touch')setOpen(true);}} onPointerLeave={()=>setOpen(false)}>
    <button aria-label={recommendationLabel(label)+' 설명'} aria-expanded={open} aria-controls={id} onBlur={()=>setOpen(false)} onClick={()=>setOpen(!open)}><CircleHelp size={13} aria-hidden="true"/></button>
    {open&&<span role="tooltip" id={id}>{recommendationHelp[label]}</span>}
  </span>;
}
