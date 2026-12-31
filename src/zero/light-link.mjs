// Deliberately narrow wire format. No gesture, visit log or device id.
export const prefix='#light=';
export const messageLimit=60;
export function sentence(raw){
  if(typeof raw!=='string'||raw.length>512)return null;
  const text=raw.replace(/[\r\n\t\u2028\u2029]+/g,' ').trim().normalize('NFC');
  if(!text||Array.from(text).length>messageLimit)return null;
  if(/[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(text))return null;
  if(!/[^\s\p{Cf}]/u.test(text))return null;
  return text;
}
export function token(tint,raw){
  const text=sentence(raw);
  if(!text||!Number.isInteger(tint)||tint<0||tint>3)return null;
  const bytes=new TextEncoder().encode(text);
  const data=btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  return prefix+'1.'+tint+'.'+data;
}
export function letter(hash){
  if(typeof hash!=='string'||hash.length>350)return null;
  const parts=/^#light=1\.([0-3])\.([A-Za-z0-9_-]+)$/.exec(hash);
  if(!parts)return null;
  try{
    const tint=Number(parts[1]);
    const raw=atob(parts[2].replace(/-/g,'+').replace(/_/g,'/'));
    const text=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0)));
    if(token(tint,text)!==hash)return null;
    return {tint,text};
  }catch{return null}
}
export function link(href,tint,text){
  const hash=token(tint,text);if(!hash)return null;
  const url=new URL(href);
  return url.origin+url.pathname+hash;
}
