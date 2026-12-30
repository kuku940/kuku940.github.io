import {keepsakeKey} from './chance.mjs';

export function collect(id:string){
  let stored=false;
  try{localStorage.setItem(keepsakeKey+id,'1');stored=true}catch{}
  document.dispatchEvent(new CustomEvent('bubu:keepsake',{detail:id}));
  return stored;
}
