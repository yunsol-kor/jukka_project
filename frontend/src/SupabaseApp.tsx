import { useEffect, useRef, useState } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import App from './App';
import { ResearchContext, type ResearchData } from './researchContext';
import { changeWatchlist, loadResearch, loadWatchlist } from './lib/repository';

const message = (error: unknown) => error && typeof error === 'object' && 'message' in error ? String(error.message) : '요청을 완료하지 못했어요. 다시 시도해 주세요.';

export function SupabaseApp({ client }: { client: SupabaseClient }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [research, setResearch] = useState<ResearchData | null>(null);
  const [researchError, setResearchError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [watchlist, setWatchlist] = useState<{ owner: string; codes: string[] } | null>(null);
  const [watchReady, setWatchReady] = useState(false);
  const [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [authOpen, setAuthOpen] = useState(false), [signup, setSignup] = useState(false);
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const identity = useRef<string | undefined>(undefined);
  const userId = session?.user.id;
  identity.current = userId;
  const saved = userId && watchlist?.owner === userId ? watchlist.codes : [];

  useEffect(() => {
    let active = true;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, next) => {
      if (!active) return;
      setSession(next); setAuthReady(true); setError(''); setNotice('');
    });
    // Also surface session restoration errors rather than waiting indefinitely.
    void client.auth.getSession().then(({ error }) => {
      if (active && error) { setError(message(error)); setAuthReady(true); }
    }).catch(error => { if (active) { setError(message(error)); setAuthReady(true); } });
    return () => { active = false; subscription.unsubscribe(); };
  }, [client]);

  useEffect(() => {
    let active = true;
    setResearchError('');
    void loadResearch(client).then(data => { if (active) setResearch(data); })
      .catch(error => { if (active) setResearchError(message(error)); });
    return () => { active = false; };
  }, [client, attempt]);

  useEffect(() => {
    let active = true;
    setWatchlist(null); setWatchReady(false);
    if (userId) void loadWatchlist(client, userId)
      .then(codes => { if (active) { setWatchlist({ owner: userId, codes }); setWatchReady(true); } })
      .catch(error => { if (active) setError(message(error)); });
    return () => { active = false; };
  }, [client, userId, attempt, session?.access_token]);

  async function authenticate(event: React.FormEvent) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true; setBusy(true); setError(''); setNotice('');
    try {
      const result = signup
        ? await client.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
        : await client.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      setPassword('');
      if (signup && !result.data.session) setNotice('확인 메일을 보냈어요. 이메일 인증 후 로그인하세요.');
      else setAuthOpen(false);
    } catch (error) { setError(message(error)); }
    finally { pending.current = false; setBusy(false); }
  }

  async function toggle(code: string) {
    if (!userId) { setAuthOpen(true); setNotice('관심종목을 저장하려면 로그인해 주세요.'); return; }
    if (!watchReady || pending.current) return;
    const owner = userId;
    pending.current = true; setBusy(true); setError('');
    try {
      await changeWatchlist(client, owner, code, saved.includes(code));
      const codes = await loadWatchlist(client, owner);
      if (identity.current === owner) setWatchlist({ owner, codes });
    } catch (error) { if (identity.current === owner) setError(message(error)); }
    finally { pending.current = false; setBusy(false); }
  }

  const controls = <section className="account-panel" aria-label="계정">
    {!authReady ? <p role="status">로그인 확인 중…</p> : session ? <>
      <span>{session.user.email}</span>
      <button disabled={busy} onClick={async () => {
        setBusy(true);
        try { const { error } = await client.auth.signOut(); if (error) throw error; }
        catch (error) { setError(message(error)); }
        finally { setBusy(false); }
      }}>로그아웃</button>
    </> : <button onClick={() => setAuthOpen(!authOpen)}>로그인 / 회원가입</button>}
    {authOpen && !session && <form onSubmit={authenticate}>
      <h2>{signup ? '회원가입' : '로그인'}</h2>
      <label>이메일<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>비밀번호<input type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={e => setPassword(e.target.value)} /></label>
      <button className="primary-button" disabled={busy}>{signup ? '가입하기' : '로그인하기'}</button>
      <button type="button" disabled={busy} onClick={() => setSignup(!signup)}>{signup ? '기존 계정으로 로그인' : '새 계정 만들기'}</button>
    </form>}
    {notice && <p role="status">{notice}</p>}
    {error && <div role="alert">{error} <button onClick={() => setAttempt(v => v + 1)}>다시 불러오기</button></div>}
  </section>;

  if (!research) return <main className="simple-main">{controls}<p>예시 리서치 자료를 불러옵니다.</p>{researchError && <div role="alert">자료를 불러오지 못했어요: {researchError}<button onClick={() => setAttempt(v => v + 1)}>다시 시도</button></div>}</main>;
  return <ResearchContext.Provider value={research}>
    <App key={userId ?? 'visitor'} account={{ saved, busy: busy || !authReady || Boolean(userId && !watchReady), toggle: code => { void toggle(code); }, controls }} />
  </ResearchContext.Provider>;
}
