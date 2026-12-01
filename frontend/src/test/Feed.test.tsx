import {render,act,screen} from '@testing-library/react';
import {expect,it,vi} from 'vitest';
import {useCurrentQuote} from '../marketPrices';
function Reader({code}:{code:string}){
 const {data,failed}=useCurrentQuote(code);
 return <output>{data?.price||'없음'} {failed?'지연':''}</output>;
}
it('현재가 구독을 공유하고 느린 요청, 숨김, 실패 및 종목 변경을 정리한다',async()=>{
 vi.useFakeTimers();
 try{
 let finish:(r:Response)=>void=()=>{};
 const fetcher=vi.spyOn(globalThis,'fetch').mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
 const view=render(<><Reader code="069540"/><Reader code="069540"/></>);
 await act(()=>vi.advanceTimersByTimeAsync(4000));expect(fetcher).toHaveBeenCalledTimes(1);
 await act(async()=>finish(Response.json({price:3210})));expect(screen.getAllByText('3210')).toHaveLength(2);
 await act(()=>vi.advanceTimersByTimeAsync(1000));expect(fetcher).toHaveBeenCalledTimes(2);
 await act(async()=>finish(new Response(null,{status:429,headers:{'Retry-After':'5'}})));
 expect(screen.getAllByText('3210 지연')).toHaveLength(2);
 await act(()=>vi.advanceTimersByTimeAsync(4000));expect(fetcher).toHaveBeenCalledTimes(2);
 const hidden=vi.spyOn(document,'hidden','get').mockReturnValue(true);
 act(()=>document.dispatchEvent(new Event('visibilitychange')));
 await act(()=>vi.advanceTimersByTimeAsync(9000));expect(fetcher).toHaveBeenCalledTimes(2);
 hidden.mockReturnValue(false);act(()=>document.dispatchEvent(new Event('visibilitychange')));
 expect(fetcher).toHaveBeenCalledTimes(3);
 const previous=finish;
 view.rerender(<Reader code="035720"/>);
 await act(async()=>previous(Response.json({price:9999})));
 expect(screen.queryByText('9999')).toBeNull();
 expect(screen.getByText('없음')).toBeVisible();
 view.unmount();
 }finally{vi.useRealTimers();}
});
