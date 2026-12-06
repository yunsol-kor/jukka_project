import {parseFragment} from 'parse5';

// Feed titles can contain HTML formatting and numeric entities such as &#039;.
// Decode as text; never return or execute publisher markup in the UI.
export function newsText(value){
 let text=typeof value==='string'?value:'';
 const collect=node=>node.nodeName==='#text'?node.value:['script','style','template'].includes(node.tagName)?'':(node.childNodes||[]).map(collect).join('');
 for(let pass=0;pass<2;pass++){
  const plain=collect(parseFragment(text));
  if(plain===text)break;
  text=plain;
 }
 return text.replace(/[\s\u00a0]+/g,' ').trim();
}
