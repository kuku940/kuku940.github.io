import {limits,field} from './starline.mjs';

const prefix='#sky=1.';
const validText=(s,n)=>typeof s==='string'&&s.length<=n&&!/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(s);
const validInk=n=>Number.isInteger(n)&&n>=0&&n<=2;
const base64url=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');

// A gift is public to anyone with the link. It contains only the artwork
// and greeting, never an album key, timestamp, browser history or other art.
// v1: ink, point count, UTF-8 byte lengths, text, then three bytes per point.
// The first byte of each triple marks pen lifts and the high bit of x.
export function wrapSky(work,message=''){
  const {name,ink,lines}=work??{};
  if(!validInk(ink)||!validText(name,12)||!validText(message,32)||
    !Array.isArray(lines)||!lines.length||lines.length>limits.lines)return null;
  const encoder=new TextEncoder(),label=encoder.encode(name),note=encoder.encode(message);
  const bytes=[ink,0,label.length,note.length,...label,...note];
  for(const line of lines){
    if(!Array.isArray(line)||!line.length||bytes[1]+line.length>limits.points)return null;
    bytes[1]+=line.length;
    for(const [i,p] of line.entries()){
      if(!Array.isArray(p)||p.length!==2||!Number.isInteger(p[0])||!Number.isInteger(p[1])||
        Math.abs(p[0])>field.x||Math.abs(p[1])>field.y)return null;
      const x=p[0]+field.x;
      bytes.push((i?0:128)|(x>>8),x&255,p[1]+field.y);
    }
  }
  return prefix+base64url(bytes);
}

export function openSky(hash){
  if(typeof hash!=='string'||hash.length>480||!hash.startsWith(prefix))return null;
  const token=hash.slice(prefix.length);
  if(!/^[A-Za-z0-9_-]+$/.test(token))return null;
  try{
    const bytes=Uint8Array.from(atob(token.replaceAll('-','+').replaceAll('_','/')),s=>s.charCodeAt(0));
    const [ink,n,label,note]=bytes;
    const offset=4+label+note;
    if(!validInk(ink)||!n||n>limits.points||bytes.length!==offset+n*3||base64url(bytes)!==token)return null;
    const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
    const name=decoder.decode(bytes.subarray(4,4+label));
    const message=decoder.decode(bytes.subarray(4+label,offset));
    if(!validText(name,12)||!validText(message,32))return null;
    const lines=[];
    for(let i=offset;i<bytes.length;i+=3){
      if(bytes[i]&128)lines.push([]);
      const x=((bytes[i]&127)<<8)+bytes[i+1]-field.x,y=bytes[i+2]-field.y;
      if(!lines.length||lines.length>limits.lines||Math.abs(x)>field.x||Math.abs(y)>field.y)return null;
      lines.at(-1).push([x,y]);
    }
    return {work:{name,ink,lines},message};
  }catch{return null}
}
