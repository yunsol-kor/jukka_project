import {useEffect,useState} from 'react';
type Snapshot<T>={data?:T;updated?:number;failed:boolean};
type Subscriber<T>=(value:Snapshot<T>)=>void;
const feeds=new Map<string,ReturnType<typeof createFeed>>();
function createFeed(url:string,interval:number){
  const listeners=new Set<Subscriber<unknown>>();
  let state:Snapshot<unknown>={failed:false};
  let request:AbortController|undefined, timer:ReturnType<typeof setTimeout>, failures=0;
  function stop(){clearTimeout(timer);request?.abort();request=undefined;}
  async function refresh(){
    if(request||document.hidden||!listeners.size)return;
    const controller=new AbortController();
    request=controller;
    const deadline=setTimeout(()=>controller.abort(),8000);
    let retryAfter=0;
    try{
      const response=await fetch(url,{signal:controller.signal,cache:'no-store'});
      if(!response.ok){retryAfter=Number(response.headers.get('Retry-After'))*1000;throw Error();}
      const data=await response.json();
      if(url.includes('topic=rank')&&(!Array.isArray(data.rows)||!data.asOf))throw Error();
      if(url.endsWith('topic=quote')&&!Number.isFinite(data.price))throw Error();
      if(url.endsWith('topic=intraday')&&!data.bars?.length)throw Error();
      if(request!==controller)return;
      failures=0;state={data,updated:Date.now(),failed:false};
    }catch{
      if(request!==controller)return;
      failures++;state={...state,failed:true};
    }finally{
      clearTimeout(deadline);
      if(request===controller){
        request=undefined;
        listeners.forEach(fn=>fn(state));
        timer=setTimeout(refresh,Math.max(retryAfter||0,Math.min(120000,interval*2**Math.min(failures,7))));
      }
    }
  }
  function visibility(){stop();if(!document.hidden)void refresh();}
  return {subscribe(fn:Subscriber<unknown>){
    listeners.add(fn);fn(state);
    if(listeners.size===1){document.addEventListener('visibilitychange',visibility);void refresh();}
    return ()=>{listeners.delete(fn);if(!listeners.size){stop();document.removeEventListener('visibilitychange',visibility);feeds.delete(url);}};
  }};
}
export function useFeed<T>(url:string,interval:number){
  const [state,setState]=useState<{url:string;value:Snapshot<T>}>();
  useEffect(()=>{
    if(!url)return;
    const feed=feeds.get(url)??createFeed(url,interval);
    feeds.set(url,feed);
    return feed.subscribe(value=>setState({url,value:value as Snapshot<T>}));
  },[url,interval]);
  return state?.url===url?state.value:{failed:false} as Snapshot<T>;
}
