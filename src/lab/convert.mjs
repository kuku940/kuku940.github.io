import {createScanner,format,applyEdits} from 'jsonc-parser';
import {bytes64,un64} from '../github.mjs';
import {catalog} from './catalog.mjs';

export const limit=128*1024;
const encoder=new TextEncoder();

function jsonText(text,compact,indent){
  JSON.parse(text);
  // Never reserialize: keep long integers, decimal precision and duplicate keys intact.
  const scanner=createScanner(text,true);
  const tokens=[];
  let depth=0;
  while(scanner.scan()!==17){ // SyntaxKind.EOF
    const token=text.slice(scanner.getTokenOffset(),scanner.getTokenOffset()+scanner.getTokenLength());
    if(token==='{'||token==='[')depth++;
    if(token==='}'||token===']')depth--;
    if(depth>80)throw new Error('JSON 嵌套超过 80 层');
    tokens.push(token);
  }
  if(compact)return tokens.join('');
  const raw=tokens.join('');
  const edits=format(raw,undefined,{tabSize:indent,insertSpaces:true,eol:'\n'});
  if(edits.reduce((n,e)=>n+e.content.length,raw.length)>limit*4)throw new Error('缩进后内容过大');
  return applyEdits(raw,edits);
}

export function timeValue(stamp,mode){
  if(mode===0)return String(Math.floor(stamp/1000));
  if(mode===1)return String(stamp);
  return new Date(stamp+28800000).toISOString().slice(0,-1).replace('T',' ');
}

function timestamp(value,mode){
  const text=value.trim();
  let stamp;
  if(mode===2){
    const match=/^(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d)(?::(\d\d)(?:\.(\d{1,3}))?)?)?$/.exec(text);
    if(!match)throw new Error('北京时间格式：YYYY-MM-DD HH:mm:ss');
    const normalized=match[1]+' '+(match[2]||'00:00')+':'+(match[3]||'00')+'.'+(match[4]||'').padEnd(3,'0');
    stamp=Date.parse(normalized.replace(' ','T')+'+08:00');
    if(!Number.isFinite(stamp)||timeValue(stamp,2)!==normalized)throw new Error('日期或时间无效');
  }else{
    if(!/^-?\d+$/.test(text))throw new Error('时间戳必须为整数');
    stamp=Number(text)*(mode===0?1000:1);
  }
  if(!Number.isFinite(stamp)||stamp< -62135596800000||stamp>253402271999999)throw new Error('时间超出范围，请检查单位');
  return {stamp,text:['北京时间  '+timeValue(stamp,2),'UTC      '+new Date(stamp).toISOString(),'秒       '+timeValue(stamp,0),'毫秒     '+stamp].join('\n')};
}

function safeNumber(key,value){
  if(typeof value==='bigint')value=Number(value);
  if(typeof value==='number'&&(!Number.isFinite(value)||Number.isInteger(value)&&!Number.isSafeInteger(value))){
    throw new Error('包含超出安全范围的数字，请将其改为字符串');
  }
  return value;
}

export async function convert(key,input,{mode=0,indent=2,second='',count=5,variant=false}={}){
  if(input.length>limit||second.length>limit)throw new Error('单栏内容不能超过 128 K 个字符');
  if(key==='uuid'){
    if(!Number.isInteger(count)||count<1||count>500)throw new Error('生成数量应为 1 至 500 的整数');
    const ids=Array.from({length:count},()=>crypto.randomUUID()).join('\n');
    return {text:mode?ids.toUpperCase():ids};
  }
  if(!input&&key!=='hash'&&key!=='diff')return {text:''};
  switch(key){
    case 'json':return {text:jsonText(input,mode,indent)};
    case 'yaml':{
      const yaml=await import('yaml');
      if(mode)return {text:yaml.stringify(JSON.parse(input,safeNumber),{indent,lineWidth:0})};
      const value=yaml.parse(input,{maxAliasCount:0,intAsBigInt:true});
      return {text:JSON.stringify(value,safeNumber,indent)};
    }
    case 'diff':{
      const {diffLines,diffChars}=await import('diff');
      const parts=(mode?diffChars:diffLines)(input,second,{timeout:300,maxEditLength:3000});
      if(!parts||parts.length>4000)throw new Error('差异过多，请缩短文本或选择按行对比');
      const rows=mode?parts:parts.map((p,i)=>({
        ...p,value:p.value+(i<parts.length-1&&!p.value.endsWith('\n')?'\n':'')
      }));
      const text=rows.map(p=>{
        if(mode)return p.added?'{+'+p.value+'+}':p.removed?'[-'+p.value+'-]':p.value;
        return p.value.split(/(?<=\n)/).map(v=>(p.added?'+ ':p.removed?'- ':'  ')+v).join('');
      }).join('');
      return {parts:rows,text};
    }
    case 'base64':{
      if(!mode){
        const encoded=bytes64(encoder.encode(input));
        return {text:variant?encoded.replaceAll('+','-').replaceAll('/','_').replace(/=+$/,''):encoded};
      }
      const raw=input.replace(/\s/g,'');
      if(variant?/[+/]/.test(raw):/[-_]/.test(raw))throw new Error('请检查 Base64 编码类型');
      try{
        const bytes=un64(raw.replaceAll('-','+').replaceAll('_','/'));
        return {text:new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)};
      }catch{throw new Error('不是有效的 Base64 或 UTF-8 文本')}
    }
    case 'url':{
      const transform=variant?(mode?decodeURI:encodeURI):(mode?decodeURIComponent:encodeURIComponent);
      try{return {text:transform(input)}}catch{throw new Error('URL 编码无效，请检查百分号及 UTF-8 字符')}
    }
    case 'hash':{
      const bytes=await crypto.subtle.digest(catalog.hash.modes[mode],encoder.encode(input));
      return {text:Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')};
    }
    case 'time':return timestamp(input,mode);
    case 'qr':{
      if(encoder.encode(input).length>2300)throw new Error('二维码内容超过 2300 字节');
      const {default:qr}=await import('qrcode');
      const image=await qr.toDataURL(input,{width:parseInt(catalog.qr.modes[mode]),margin:4,errorCorrectionLevel:'M'});
      return {image,text:''};
    }
    default:throw new Error('工具不存在');
  }
}
