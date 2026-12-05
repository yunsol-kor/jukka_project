import {render,screen,within,waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import App from '../App';

it('빛과전자 검색, 뉴스, 업종 비교, 관심 저장과 다시 열기',async()=>{
  const live=import.meta.env.VITE_TEST_LOCAL_MARKET==='1';
  const fetchReal=globalThis.fetch;
  vi.spyOn(globalThis,'fetch').mockImplementation(async(path,options)=>{
    if(live)return fetchReal(new URL(String(path),'http://127.0.0.1:5173').href);
    if(String(path).includes('code=069540')&&String(path).includes('topic=news'))
      return Response.json({rows:[{title:'빛과전자 관련 보도',publisher:'언론사',url:'https://news.example/item'}]});
    return Response.json({rows:[]});
  });
  const user=userEvent.setup();
  const view=render(<App/>);
  await user.type(screen.getByRole('combobox',{name:'종목 검색'}),'빛과전자');
  await user.click(await screen.findByRole('option',{name:/빛과전자/}));
  expect(screen.getByRole('heading',{name:'빛과전자'})).toBeVisible();
  expect(screen.getByRole('region',{name:'종합 분석'})).toBeVisible();
  await user.click(screen.getByText('자료 출처 · 뉴스·공시 원문'));
  expect(await screen.findByRole('link',{name:'빛과전자 관련 보도'})).toBeVisible();
  expect(within(screen.getByRole('region',{name:'관련 회사'})).getAllByText(/동일 업종/)).toHaveLength(6);
  await user.click(screen.getByRole('button',{name:'관심 종목에 추가'}));
  view.unmount();render(<App/>);
  await user.click(screen.getByRole('button',{name:'관심 종목 보기'}));
  await user.click(screen.getByRole('button',{name:'빛과전자 상세 보기'}));
  expect(screen.getByRole('heading',{name:'빛과전자'})).toBeVisible();
  expect(screen.getByRole('button',{name:'관심 종목에서 삭제'})).toBeVisible();
},20000);
