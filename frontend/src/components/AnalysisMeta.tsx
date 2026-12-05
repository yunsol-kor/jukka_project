import type {ReactNode} from 'react';
import {formatUpdate} from './formatUpdate';
export function AnalysisMeta({createdAt,children}:{createdAt?:string;children:ReactNode}){return <div className="analysis-meta">{createdAt&&formatUpdate(createdAt)&&<time dateTime={createdAt}>{formatUpdate(createdAt)} 업데이트</time>}<span>{children}</span></div>;}