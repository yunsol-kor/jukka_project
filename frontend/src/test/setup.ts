import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

beforeEach(() => { localStorage.clear(); window.history.replaceState({},'', '/?stock=005930'); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

// jsdom has no scrolling implementation; app navigation scrolls in real browsers.
Object.defineProperty(window, 'scrollTo', { value: vi.fn(), writable: true });

// Node 25 exposes an incomplete global storage object without a storage file.
if (typeof globalThis.localStorage?.clear !== 'function') {
  const storage = new Map<string,string>();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    clear:()=>storage.clear(),getItem:(key:string)=>storage.get(key) ?? null,
    setItem:(key:string,value:string)=>storage.set(key,String(value)),removeItem:(key:string)=>storage.delete(key),
    key:(index:number)=>Array.from(storage.keys())[index] ?? null,get length(){return storage.size;}
  }});
}
