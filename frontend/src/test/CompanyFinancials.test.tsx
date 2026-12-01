import {act,renderHook,waitFor} from '@testing-library/react';
import {expect,it,vi} from 'vitest';
import {selectCompanyFilings,useCompanyFilings} from '../companyFilings';

it('재무 조회 실패를 알리고 재시도하며 종목 변경 때 이전 실적을 비운다',async()=>{
 const row={year:2025,revenue:.0318,profit:-.0165,source:'naver' as const,url:'https://example.com'};
 const fetcher=vi.spyOn(globalThis,'fetch')
  .mockResolvedValueOnce(new Response('',{status:502}))
  .mockResolvedValueOnce(Response.json({rows:[row]}))
  .mockImplementation(()=>new Promise(()=>{}));
 const {result,rerender,unmount}=renderHook(({code})=>useCompanyFilings(code),{initialProps:{code:'069540'}});
 await waitFor(()=>expect(result.current.error).not.toBe(''));
 act(()=>result.current.retry());
 await waitFor(()=>expect(result.current.rows).toHaveLength(1));
 expect(result.current.error).toBe('');
 expect(selectCompanyFilings('069540',result.current.rows)[0].source).toBe('naver');
 rerender({code:'035720'});
 expect(result.current.rows).toHaveLength(0);
 expect(result.current.loading).toBe(true);
 unmount();
 expect(fetcher.mock.calls.at(-1)?.[1]?.signal?.aborted).toBe(true);
});

it('같은 해의 4분기와 연간 재무 실적을 별개로 보존한다',()=>{
 const report={year:2025,revenue:1,profit:0,url:'https://example.com',source:'naver' as const};
 expect(selectCompanyFilings('069540',[report,{...report,quarter:4}])).toHaveLength(2);
});
