import {authErrorMessage} from './lib/authConfig';
import {WeeklyReport} from './components/WeeklyReport';
import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { ArrowRight, Sparkles, ChartNoAxesCombined, UserRound, Settings2, LogOut } from 'lucide-react';
import { Modal } from './components/Modal';
type Account = {enabled:boolean; loading?: boolean; shared:boolean; mail:boolean; user: {id?:string; name:string; email:string} | null};
type Identity = Account & {
  accessToken?: string;
  client?: SupabaseClient;
  authError?: string;
  signIn?: () => Promise<void>;
  signOut?: () => Promise<void>;
};
const offline:Account = { enabled:false,shared:false,mail:false,user:null };
const Context = createContext<Identity>(offline);
export const useIdentity = () => useContext(Context);
export function IdentityProvider({children, client,configurationError=''}:{children:ReactNode; client?:SupabaseClient | null;configurationError?:string}) {
  const [account,setAccount] = useState<Account>({...offline, loading:true});
  const [session,setSession] = useState<Session | null>(null);
  const [restoring,setRestoring] = useState(Boolean(client));
  const [authError,setAuthError]=useState(configurationError);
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
  useEffect(()=>{
    if(!client)return;let active=true,version=0;setRestoring(true);
    const deadline=setTimeout(()=>{if(active){setRestoring(false);setAuthError('로그인 연결이 지연되고 있습니다. 새로고침 후 다시 시도해 주세요.');}},12000);
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,next)=>{if(!active)return;version++;setSession(next);setRestoring(false);if(next)setAuthError('');clearTimeout(deadline);});
    const before=version;
    if(typeof client.auth.getSession==='function')void client.auth.getSession().then(({data,error})=>{if(!active)return;if(error)setAuthError(authErrorMessage(error));if(version===before)setSession(data?.session||null);setRestoring(false);clearTimeout(deadline);}).catch(error=>{if(active){setAuthError(authErrorMessage(error));setRestoring(false);clearTimeout(deadline);}});
    return()=>{active=false;clearTimeout(deadline);subscription.unsubscribe();};
  },[client]);

  if (!client) return <Context.Provider value={{...account,authError:configurationError||authError}}>{children}</Context.Provider>;

  const email = session?.user.email;
  const name = session?.user.user_metadata.full_name;
  const identity: Identity = {
    ...account,
    client,
    authError,
    enabled: !restoring,
    loading: restoring,
    user: email ? { id:session?.user.id, email, name: typeof name === 'string' && name.trim() ? name : email } : null,
    accessToken: session?.access_token,
    async signIn() {
      setAuthError('');
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: new URL('/',location.origin).href, queryParams: { prompt: 'select_account' } },
      });
      if (error) throw error;
    },
    async signOut() {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
    },
  };
  return <Context.Provider value={identity}>{children}</Context.Provider>;
}

function failedLogin() {
  const query = new URLSearchParams(location.search);
  const fragment = new URLSearchParams(location.hash.slice(1));
  return query.get('login')==='failed' || query.has('error') || query.has('error_code') || fragment.has('error') || fragment.has('error_code');
}

export function AccountMenu() {
  const {enabled,loading,user,signIn,signOut,authError} = useIdentity();
  const [open,setOpen] = useState(()=>failedLogin()||new URLSearchParams(location.search).has("account"));
  const [message,setMessage] = useState(() => failedLogin()?'로그인이 취소되었거나 만료됐어요. 다시 시도해 주세요.':'');
  const [busy,setBusy] = useState(false);
  const close = useCallback(()=>setOpen(false),[]);
  useEffect(()=>{setBusy(false);if(user)setMessage('');},[user?.email]);
  useEffect(()=>{if(authError&&new URLSearchParams(location.search).has('code'))setOpen(true);},[authError]);
  async function login() {
    if (!signIn) return;
    setBusy(true);
    setMessage('');
    try { await signIn(); }
    catch(error) {
      setMessage(authErrorMessage(error));
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    setMessage('');
    try {
      if (signOut) {
        await signOut();
        close();
      } else {
        if (!(await fetch('/api/account?action=logout',{method:'POST'})).ok) throw new Error();
        location.assign('/');
      }
    }
    catch {setMessage('로그아웃하지 못했어요. 다시 시도해 주세요.');}
    finally {setBusy(false);}
  }
  const googleButtonText = <><img src="https://www.gstatic.com/images/branding/googleg/1x/googleg_standard_color_18dp.png" width="18" height="18" alt="" />Google 계정으로 계속하기</>;
  return <>
    <button className="account-entry" onClick={() => setOpen(true)}><UserRound size={16}/><span>{user?.name || '로그인'}</span></button>
    <button className="account-entry" onClick={()=>setOpen(true)}><Settings2 size={16} aria-hidden="true"/>내 정보</button>
    {open && <Modal onClose={close} className={'account-dialog '+(!user?'login-dialog':'')} title={user ? '내 정보' : '주까에 로그인'} icon={!user && <span className="login-wordmark" aria-hidden="true"><ChartNoAxesCombined size={20}/></span>}>
      <div className={user ? 'profile-sheet' : 'login-sheet'}>
        {user ? <>
          <div className="account-profile">
            <div className="account-avatar" aria-hidden="true"><UserRound size={25}/></div>
            <div className="account-profile-details"><p className="account-name">{user.name}</p><p className="account-email">{user.email}</p><span className="account-provider">Google 계정으로 로그인됨</span></div>
          </div>
          <WeeklyReport key={user.email}/>
          <div className="account-footer"><button className="account-logout" disabled={busy} onClick={logout}><LogOut size={16}/>{busy ? '로그아웃 중…' : '로그아웃'}</button></div>
        </> : <>
          <div className="login-visual" aria-hidden="true">
            <div className="login-visual-orbit"/>
            <div className="login-chart-card"><span/><svg viewBox="0 0 160 64" fill="none"><path d="M2 55L27 42L48 47L73 22L96 30L122 10L155 5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><path d="M2 55L27 42L48 47L73 22L96 30L122 10L155 5V64H2Z" fill="currentColor" opacity=".07"/></svg><i/><i/></div>
            <span className="login-bookmark"><Sparkles size={29} strokeWidth={1.7}/></span>
          </div>
          <div className="login-intro"><p>Google 계정으로 주까에 로그인하세요.</p></div>
          {signIn
            ? <button className="google-button" disabled={!enabled || busy} onClick={login}>{googleButtonText}</button>
            : enabled
            ? <a className="google-button" href="/api/account?action=login">{googleButtonText}</a>
            : <button className="google-button" disabled>{googleButtonText}</button>}
          {loading ? <small role="status">로그인 연결을 확인 중이에요.</small>
            : !enabled && <small>이 환경에서는 Google 로그인을 사용할 수 없어요.</small>}
          <button className="account-secondary login-browse" onClick={close}>로그인 없이 둘러보기 <ArrowRight size={15}/></button>
        </>}
        {(message||authError)&&<p className="account-message" role="alert">{message||authError}</p>}
      </div>
    </Modal>}
  </>;
}
