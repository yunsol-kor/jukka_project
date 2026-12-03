import type {ReactNode} from 'react';
export function AnalysisMeta({createdAt,children}:{createdAt?:string;children:ReactNode}) {
  const valid=createdAt&&Number.isFinite(Date.parse(createdAt));
  return <div className="analysis-meta"><span>{children}</span>{valid&&<time dateTime={createdAt}>{new Date(createdAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})} 분석</time>}</div>;
}
