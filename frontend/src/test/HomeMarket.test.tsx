import {render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import App from '../App';
it('홈은 전체 시장 순위를 표시하고 검색 상세, 용어, 로그인 표기를 제공한다',async()=>{
 window.history.replaceState({},'','/');
 vi.spyOn(globalThis,'fetch').mockImplementation(async input=>String(input).includes('topic=rank')?Response.json({rows:[{code:'069540',name:'빛과전자',price:3500,change:2,volume:1000,value:3500000}],total:1,status:'OPEN',asOf:new Date().toISOString()}):Response.json({rows:[]}));
 const user=userEvent.setup();render(<App/>);
 expect(screen.getByRole('heading',{name:'국내 시장 순위'})).toBeVisible();
 expect(screen.queryByText('어떤 기업이 궁금하세요?')).toBeNull();
 await user.click(await within(await screen.findByRole('table')).findByRole('button',{name:/빛과전자/}));
 expect(screen.getByRole('heading',{name:'빛과전자'})).toBeVisible();
 await user.click(screen.getByRole('button',{name:'ROE 용어 설명'}));
 expect(screen.getByRole('dialog',{name:'ROE 쉽게 이해하기'})).toBeVisible();
 await user.keyboard('{Escape}');
 await user.click(screen.getByRole('button',{name:'로그인'}));
 expect(screen.getByRole('dialog',{name:'주까에 로그인'})).toBeVisible();
});
