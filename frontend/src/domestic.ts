import rows from '../../shared/domestic.json';
import {stocks,type Stock} from './data';
export type Company=Pick<Stock,'code'|'name'|'initial'|'color'|'sector'> & {mic?:string};
export const directory=rows.map(row=>({...row,mic:row.market==='KOSDAQ'?'XKOS':'XKRX'}));
export const byCode=new Map(directory.map(row=>[row.code,row]));
export function company(row:{code:string;name:string;market:string;mic:string}):Company{
  return stocks.find(s=>s.code===row.code)??{code:row.code,name:row.name,mic:row.mic,color:'#e5f3ef',initial:row.name.slice(0,1),sector:byCode.get(row.code)?.industry||row.market};
}
