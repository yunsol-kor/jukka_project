import {render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import {AccountMenu,IdentityProvider} from '../account';

function mockSubscription(status:number) {
  let subscriptionStatus=status;
  vi.spyOn(globalThis,'fetch').mockImplementation(async input=>String(input)==='/api/account'
    ? Response.json({enabled:true,shared:true,mail:true,user:{name:'테스트 사용자',email:'profile@example.com'}})
    : Response.json({subscribed:false,available:true},{status:subscriptionStatus}));
  return (status:number)=>{subscriptionStatus=status;};
}

it('발송 서비스가 준비되지 않았을 때 로딩 대신 준비 중을 표시한다',async()=>{
  mockSubscription(503);
  render(<IdentityProvider><AccountMenu/></IdentityProvider>);
  await screen.findByRole('button',{name:'테스트 사용자'});
  await userEvent.click(screen.getByRole('button',{name:'내 정보'}));
  const dialog=screen.getByRole('dialog',{name:'내 정보'});
  expect(await within(dialog).findByText('구독 상태: 준비 중')).toBeVisible();
  expect(within(dialog).getByText('현재 이메일 발송 설정을 준비 중이에요.')).toBeVisible();
  expect(within(dialog).queryByText('구독 상태: 확인 중')).toBeNull();
  expect(within(dialog).queryByRole('button',{name:'구독 상태 다시 조회'})).toBeNull();
});

it('일시적인 구독 조회 실패를 표시하고 재조회하면 복구한다',async()=>{
  const setStatus=mockSubscription(502);
  render(<IdentityProvider><AccountMenu/></IdentityProvider>);
  await screen.findByRole('button',{name:'테스트 사용자'});
  await userEvent.click(screen.getByRole('button',{name:'내 정보'}));
  expect(await screen.findByText('구독 상태: 조회 실패')).toBeVisible();
  expect(screen.queryByText('구독 상태: 확인 중')).toBeNull();
  setStatus(200);
  await userEvent.click(screen.getByRole('button',{name:'구독 상태 다시 조회'}));
  expect(await screen.findByText('구독 상태: 미구독')).toBeVisible();
  expect(screen.getByRole('button',{name:'주간 리포트 신청'})).toBeEnabled();
  expect(screen.queryByText('구독 상태를 불러오지 못했어요.')).toBeNull();
});
