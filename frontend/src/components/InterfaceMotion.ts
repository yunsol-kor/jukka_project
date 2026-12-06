import {useLayoutEffect,useRef} from 'react';
import {useReducedMotion} from './MarketMotion';

/** Measure the real active control so the indicator also follows responsive tabs. */
export function useSlidingIndicator<T extends HTMLElement>(activeKey:string,selector:string) {
  const ref=useRef<T>(null);
  useLayoutEffect(()=>{
    const element=ref.current;
    if(!element)return;
    const update=()=>{
      const active=element.querySelector<HTMLElement>(selector);
      if(!active){element.removeAttribute('data-indicator-ready');return;}
      const bounds=element.getBoundingClientRect(),target=active.getBoundingClientRect();
      if(!target.width||!target.height)return;
      element.style.setProperty('--indicator-x',`${target.left-bounds.left+element.scrollLeft}px`);
      element.style.setProperty('--indicator-y',`${target.top-bounds.top+element.scrollTop}px`);
      element.style.setProperty('--indicator-width',`${target.width}px`);
      element.style.setProperty('--indicator-height',`${target.height}px`);
      element.setAttribute('data-indicator-ready','true');
    };
    update();
    if(typeof ResizeObserver==='undefined')return;
    const observer=new ResizeObserver(update);
    observer.observe(element);
    element.querySelectorAll('button').forEach(button=>observer.observe(button));
    return()=>observer.disconnect();
  },[activeKey,selector]);
  return ref;
}

/** Animate navigation without remounting content, resetting inputs or moving focus. */
export function usePageMotion(pageKey:string) {
  const ref=useRef<HTMLElement>(null),previous=useRef(pageKey),reduced=useReducedMotion();
  useLayoutEffect(()=>{
    const changed=previous.current!==pageKey;
    previous.current=pageKey;
    const element=ref.current;
    if(!changed||reduced||!element?.animate)return;
    const animation=element.animate([
      {opacity:.35,transform:'translateY(8px)'},
      {opacity:1,transform:'translateY(0)'},
    ],{duration:280,easing:'cubic-bezier(.22,1,.36,1)'});
    return()=>animation.cancel();
  },[pageKey,reduced]);
  return ref;
}

/** Keep sticky section navigation below the header when search wraps on small screens. */
export function useHeaderOffset() {
  const ref=useRef<HTMLElement>(null);
  useLayoutEffect(()=>{
    const header=ref.current;
    if(!header)return;
    const root=document.documentElement,old=root.style.getPropertyValue('--app-header-height');
    const update=()=>root.style.setProperty('--app-header-height',`${header.getBoundingClientRect().height}px`);
    update();
    const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(update);
    observer?.observe(header);
    return()=>{observer?.disconnect();if(old)root.style.setProperty('--app-header-height',old);else root.style.removeProperty('--app-header-height');};
  },[]);
  return ref;
}
