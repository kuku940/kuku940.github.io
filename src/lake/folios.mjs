import {field,limits,count} from './starline.mjs';

export const prefix='bubu:sky-drawing:v1:';
export const pinKey='bubu:haven-drawing:v1';
export const capacity=6;
function point(p){
  return Array.isArray(p)&&p.length===2&&Number.isInteger(p[0])&&Number.isInteger(p[1])&&
    Math.abs(p[0])<=field.x&&Math.abs(p[1])<=field.y;
}
function read(raw){
  if(!raw||raw.length>4096)return null;
  try{
    const {at,name,ink,lines}=JSON.parse(raw);
    if(!Number.isSafeInteger(at)||at<1||typeof name!=='string'||name.length>12||
        !Number.isInteger(ink)||ink<0||ink>2||!Array.isArray(lines)||!lines.length||lines.length>limits.lines||
        !lines.every(l=>Array.isArray(l)&&l.length&&l.every(point))||count(lines)>limits.points)return null;
    return {at,work:{name,ink,lines}};
  }catch{return null}
}

function entry(store,key){
  if(typeof key!=='string'||!key.startsWith(prefix))return null;
  const raw=store.getItem(key);
  const item=read(raw);
  return item?{...item,raw,key}:null;
}
// Keep only a reference, so deleting a drawing removes it from the sky too.
export function pinned(store){
  return entry(store,store.getItem(pinKey));
}
export function pin(store,next,previous){
  const current=pinned(store);
  if(current?.key!==previous?.key||current?.raw!==previous?.raw)return false;
  if(next){
    const saved=entry(store,next.key);
    if(!saved||saved.raw!==next.raw)return false;
    store.setItem(pinKey,next.key);
  }else store.removeItem(pinKey);
  return true;
}

// Each drawing has its own key. Saving or removing one never rewrites the
// rest of the album or a different tab's work.
export function drawings(store){
  const entries=[];
  for(let i=0;i<store.length;i++){
    const item=entry(store,store.key(i));
    if(item)entries.push(item);
  }
  return entries.sort((a,b)=>b.at-a.at);
}
export function sameDrawing(a,b){
  return a.name===b.name&&a.ink===b.ink&&JSON.stringify(a.lines)===JSON.stringify(b.lines);
}
export function keep(store,work){
  const all=drawings(store);
  if(all.some(item=>sameDrawing(item.work,work)))return 'duplicate';
  if(all.length>=capacity)return 'full';
  const at=Date.now();
  const raw=JSON.stringify({at,name:work.name,ink:work.ink,lines:work.lines});
  if(!read(raw))return 'invalid';
  const key=prefix+at+'-'+Math.random().toString(36).slice(2);
  if(store.getItem(key)!==null)return 'conflict';
  store.setItem(key,raw);
  return 'saved';
}
export function forget(store,record){
  if(!record.key.startsWith(prefix)||store.getItem(record.key)!==record.raw)return false;
  if(store.getItem(pinKey)===record.key)store.removeItem(pinKey);
  store.removeItem(record.key);
  return true;
}
