import {useEffect,useRef,useState} from 'react';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {RemoteAccount} from './App';
import {changeWatchlist,loadWatchlist} from './lib/repository';
export function useAccountWatchlist(client:SupabaseClient|undefined,userId:string|undefined,accessToken?:string):RemoteAccount|undefined{
 const [state,setState]=useState<{owner?:string;codes:string[];ready:boolean;busy:boolean;error:string}>({codes:[],ready:false,busy:false,error:''}),[attempt,retry]=useState(0),owner=useRef(userId),pending=useRef(false);owner.current=userId;
 useEffect(()=>{let active=true;pending.current=false;setState({owner:userId,codes:[],ready:false,busy:false,error:''});if(client&&userId){if(typeof client.from!=='function')return;void loadWatchlist(client,userId).then(codes=>{if(active)setState({owner:userId,codes,ready:true,busy:false,error:''});}).catch(()=>{if(active)setState({owner:userId,codes:[],ready:false,busy:false,error:'관심종목을 불러오지 못했습니다. 로그인 상태와 데이터 접근 권한을 확인해 주세요.'});});}return()=>{active=false;};},[client,userId,accessToken,attempt]);
 if(!client||!userId)return undefined;
 const ready=state.owner===userId&&state.ready;
 async function toggle(code:string){if(!ready||pending.current)return;const id=userId!;pending.current=true;setState(s=>({...s,busy:true,error:''}));try{await changeWatchlist(client!,id,code,state.codes.includes(code));const codes=await loadWatchlist(client!,id);if(owner.current===id)setState(s=>({...s,codes,ready:true}));}catch{if(owner.current===id)setState(s=>({...s,error:'관심종목을 저장하지 못했습니다. 다시 시도해 주세요.'}));}finally{if(owner.current===id){pending.current=false;setState(s=>({...s,busy:false}));}}}
 return {saved:state.owner===userId?state.codes:[],busy:!ready||state.busy,toggle:code=>void toggle(code),controls:state.owner===userId&&state.error?<div className="watchlist-feedback" role="alert">{state.error}<button onClick={()=>retry(n=>n+1)}>관심종목 다시 불러오기</button></div>:null};
}
