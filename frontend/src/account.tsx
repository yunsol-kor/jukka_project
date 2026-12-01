import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { ArrowRight, Sparkles, ChartNoAxesCombined, UserRound } from 'lucide-react';
import { Modal } from './components/Modal';
type Account = {enabled:boolean; loading?: boolean; shared:boolean; mail:boolean; user: {name:string; email:string} | null};
const offline:Account = { enabled:false,shared:false,mail:false,user:null };
const Context = createContext(offline);
export const useIdentity = () => useContext(Context);
export function IdentityProvider({children}:{children:ReactNode}) {
  const [account,setAccount] = useState<Account>({...offline, loading:true});
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/account',{signal:controller.signal})
      .then(async response => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!controller.signal.aborted) setAccount(typeof data.enabled === 'boolean' ? data : offline);
      })
      .catch(() => { if (!controller.signal.aborted) setAccount(offline); });
    return ()=>controller.abort();
  },[]);
  return <Context.Provider value={account}>{children}</Context.Provider>;
}
export function AccountMenu() {
  const {enabled,loading,user} = useIdentity();
  const [open,setOpen] = useState(new URLSearchParams(location.search).has('login'));
  const [message,setMessage] = useState(new URLSearchParams(location.search).has('login')?'로그인이 취소되었거나 만료됐어요. 다시 시도해 주세요.':'');
  const close = useCallback(()=>setOpen(false),[]);
  async function logout() {
    try { if (!(await fetch('/api/account?action=logout',{method:'POST'})).ok) throw new Error(); location.assign('/'); }
    catch {setMessage('로그아웃하지 못했어요. 다시 시도해 주세요.');}
  }
  const googleButtonText = <><img src="https://www.gstatic.com/images/branding/googleg/1x/googleg_standard_color_18dp.png" width="18" height="18" alt="" />Google 계정으로 계속하기</>;
  return <>
    <button className="account-entry" onClick={() => setOpen(true)}><UserRound size={16}/>{user?.name || '로그인'}</button>
    {open && <Modal onClose={close} className={'account-dialog '+(!user?'login-dialog':'')} title={user ? '내 계정' : '주까에 로그인'} icon={!user && <span className="login-wordmark" aria-hidden="true"><ChartNoAxesCombined size={20}/></span>}>
      <div className="login-sheet">
        {user ? <>
          <div className="account-avatar" aria-hidden="true"><UserRound size={28}/></div>
          <p className="account-name">{user.name}</p><p>{user.email}</p>
          <button className="account-secondary" onClick={logout}>로그아웃</button>
        </> : <>
          <div className="login-visual" aria-hidden="true">
            <div className="login-visual-orbit"/>
            <div className="login-chart-card"><span/><svg viewBox="0 0 160 64" fill="none"><path d="M2 55L27 42L48 47L73 22L96 30L122 10L155 5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><path d="M2 55L27 42L48 47L73 22L96 30L122 10L155 5V64H2Z" fill="currentColor" opacity=".07"/></svg><i/><i/></div>
            <span className="login-bookmark"><Sparkles size={29} strokeWidth={1.7}/></span>
          </div>
          <div className="login-intro"><h3>주식 정보부터<br/>AI 분석까지, 한눈에.</h3><p>시세와 기업 뉴스, AI가 짚어주는<br/>종목별 기대 요인과 위험을 살펴보세요.</p></div>
          {enabled
            ? <a className="google-button" href="/api/account?action=login">{googleButtonText}</a>
            : <button className="google-button" disabled>{googleButtonText}</button>}
          {loading ? <small role="status">로그인 연결을 확인 중이에요.</small>
            : !enabled && <small>이 환경에서는 Google 로그인을 사용할 수 없어요.</small>}
          <button className="account-secondary login-browse" onClick={close}>로그인 없이 둘러보기 <ArrowRight size={15}/></button>
        </>}
        {message && <p className="account-message" role="status">{message}</p>}
      </div>
    </Modal>}
  </>;
}
