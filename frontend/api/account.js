import { randomBytes } from 'node:crypto';
import { cookie, readCookie, session, sign, shared, canMail, supabaseAuthConfigured } from '../server/services.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control','private, no-store');
  const env = process.env;
  const supabase = supabaseAuthConfigured();
  const enabled = !supabase && Boolean(env.APP_ORIGIN && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.SESSION_SECRET?.length >= 32);
  const action = req.query.action;
  if (action === 'logout' && req.method === 'POST' && req.headers.origin === env.APP_ORIGIN) {
    res.setHeader('Set-Cookie',cookie('jukka_session','',0));
    return res.json({ok:true});
  }
  if (req.method !== 'GET') return res.status(405).end();
  if (!action) {
    const user = supabase ? null : session(req);
    return res.json({ enabled, shared:shared(), mail:canMail(), user:user && {name:user.name,email:user.email} });
  }
  if (!enabled) return res.status(503).json({error:'Google 로그인 설정이 필요해요.'});
  const redirect_uri = env.APP_ORIGIN + '/api/account?action=callback';
  if (action === 'login') {
    const state = randomBytes(32).toString('hex');
    res.setHeader('Set-Cookie',cookie('jukka_state',state,600));
    const params = new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,redirect_uri,response_type:'code',scope:'openid email profile',prompt:'select_account',state});
    return res.redirect(302,'https://accounts.google.com/o/oauth2/v2/auth?' + params);
  }
  if (action !== 'callback') return res.status(404).end();
  res.setHeader('Set-Cookie',cookie('jukka_state','',0));
  try {
    if (!req.query.code || !req.query.state || req.query.state !== readCookie(req,'jukka_state')) throw new Error();
    const response = await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({code:req.query.code,client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,redirect_uri,grant_type:'authorization_code'})});
    if (!response.ok) throw new Error();
    const token = await response.json();
    const info = await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+token.access_token}});
    const user = await info.json();
    if (!info.ok || !user.sub || !user.email_verified || !user.email) throw new Error();
    const age = 60*60*24*7;
    res.setHeader('Set-Cookie',[cookie('jukka_state','',0),cookie('jukka_session',sign({sub:user.sub,email:user.email,name:user.given_name || user.name,exp:Date.now()+age*1000}),age)]);
    return res.redirect(302,'/');
  } catch { return res.redirect(302,'/?login=failed'); }
}
