import {bytes64,un64} from './github.mjs';

const encode=value=>new TextEncoder().encode(value);
async function derive(password,salt){
  const material=await crypto.subtle.importKey('raw',encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,hash:'SHA-256',iterations:600000},
    material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function lock(data,password){
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const body=await crypto.subtle.encrypt({name:'AES-GCM',iv},await derive(password,salt),encode(JSON.stringify(data)));
  return JSON.stringify({v:1,salt:bytes64(salt),iv:bytes64(iv),body:bytes64(new Uint8Array(body))});
}
export async function unlock(content,password){
  const {salt,iv,body,v}=JSON.parse(content);
  if(v!==1)throw new Error('无法识别的同步版本');
  try{
    const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(iv)},await derive(password,un64(salt)),un64(body));
    return JSON.parse(new TextDecoder().decode(bytes));
  }catch{throw new Error('同步口令错误或数据已损坏')}
}
function draftText(doc){
  if(doc.deleted)return 'deleted';
  return JSON.stringify([doc.body,doc.meta,doc.remote,doc.format,doc.assets]);
}
async function digest(doc){
  return bytes64(new Uint8Array(await crypto.subtle.digest('SHA-256',encode(draftText(doc)))));
}

export function merge(primary,incoming,kind){
  const result={...primary};
  for(const [key,value] of Object.entries(incoming)){
    const same=result[key];
    if(kind==='favorites'){
      if(!key.startsWith('/')||!Number.isSafeInteger(value))throw new Error('收藏格式无效');
      if(!same||Math.abs(value)>Math.abs(same)) result[key]=value;
      continue;
    }
    if(!/^[a-f0-9-]{36}$/.test(key)||value.id!==key||
       (value.deleted!==true && (typeof value.body!=='string'||!value.meta)))throw new Error('草稿格式无效');
    if(same && (same.deleted||value.deleted)){
      result[key]=same.deleted?same:value;
      const live=same.deleted?value:same;
      if(!live.deleted && !Object.values(result).some(d=>d.conflictOf===key&&draftText(d)===draftText(live))){
        const id=crypto.randomUUID();
        result[id]={...live,id,conflict:true,conflictOf:key};
      }
      continue;
    }
    if(!same)result[key]=value;
    else if(draftText(same)!==draftText(value)){
      const origin=value.conflictOf||key;
      if(Object.values(incoming).some(copy=>copy.conflictOf===origin&&copy.id!==key&&draftText(copy)===draftText(same))){
        result[key]=value;
        continue;
      }
      const duplicate=Object.values(result).some(copy=>
        (copy.id===origin||copy.conflictOf===origin||(!copy.conflictOf&&copy.conflict)) &&
        draftText(copy)===draftText(value));
      if(duplicate)continue;
      const id=crypto.randomUUID();
      result[id]={...value,id,conflict:true,conflictOf:origin};
    }
  }
  return result;
}

async function mergeDevice(cloud,local,kind){
  if(kind==='favorites')return merge(cloud,local,kind);
  const incoming={};
  for(const [key,doc] of Object.entries(local)){
    const {syncHash,...value}=doc;
    if(cloud[key]&&syncHash){
      // Only a two-sided edit since this device's last sync needs a copy.
      if(!value.deleted && syncHash===await digest(value))continue;
      if(syncHash===await digest(cloud[key]))delete cloud[key];
    }
    incoming[key]=value;
  }
  return merge(cloud,incoming,kind);
}

async function snapshots(api,kind){
  const pattern=new RegExp('^bubu-'+kind+'(?:-[a-f0-9-]{36})?\\.enc$');
  const ids=new Set();
  for(let page=1;;page++){
    const rows=await api('/gists?per_page=100&page='+page);
    for(const row of rows){
      if(!row.public&&Object.keys(row.files).some(name=>pattern.test(name)))ids.add(row.id);
    }
    if(rows.length<100)break;
  }
  const versions=[];
  for(const id of [...ids].sort()){
    const gist=await api('/gists/'+id);
    if(gist.public||gist.truncated)throw new Error('云端备份不可用，请检查 Gist');
    for(const [name,file] of Object.entries(gist.files)){
      if(!pattern.test(name))continue;
      if(file.truncated)throw new Error('云端数据过大，请先备份');
      versions.push({id,name,content:file.content});
    }
  }
  return versions;
}

export async function exchange(api,kind,password,local){
  if(!['drafts','favorites'].includes(kind))throw new Error('同步类型无效');
  const versions=await snapshots(api,kind);
  const root=versions[0]?.id;
  let cloud={};
  const absorbed=[];
  for(const {id,name,content} of versions){
    // Concurrent first uploads can create separate Gists. Import each sibling once.
    const key=id+'/'+name;
    if(id!==root&&absorbed.includes(key))continue;
    const data=await unlock(content,password);
    const records=data.schema===2?data.records:data;
    cloud=merge(cloud,records,kind);
    if(id===root&&data.schema===2)absorbed.push(...data.absorbed);
    if(id!==root)absorbed.push(key);
  }
  const merged=await mergeDevice(cloud,local,kind);
  const content=await lock({schema:2,records:merged,absorbed:[...new Set(absorbed)]},password);
  if(content.length>900000)throw new Error('同步内容超过 900 KB，请减少草稿数量');

  // Never overwrite a shared filename. Retire only files read by this operation.
  const name='bubu-'+kind+'-'+crypto.randomUUID()+'.enc';
  const files={[name]:{content}};
  for(const old of versions)if(old.id===root)files[old.name]=null;
  const gist=root?await api('/gists/'+root,'PATCH',{files})
    :await api('/gists','POST',{public:false,description:'不卜 · 加密同步 '+kind,files});
  const latest=await snapshots(api,kind);
  if(!latest.some(v=>v.id===gist.id&&v.name===name&&v.content===content) ||
    latest.some(v=>v.name!==name&&!absorbed.includes(v.id+'/'+v.name))){
    throw new Error('检测到并发同步，本机内容已保留，请再次同步合并');
  }
  if(kind==='drafts'){
    for(const doc of Object.values(merged))doc.syncHash=await digest(doc);
  }
  return merged;
}
