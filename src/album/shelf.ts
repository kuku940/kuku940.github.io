import {changed} from './events';
import {places,valid} from './manifest.mjs';

export type Place=keyof typeof places;
export type Photo={
  id:number;place:Place;added:number;token:string;size:number;width:number;height:number;star:boolean;
};
export type Print={place:Place;original:Blob;thumbnail:Blob;width:number;height:number};
const database='bubu-park-album';
const entries='entries',images='images',previews='previews';
const stores=[entries,images,previews];
const tokenPattern=/^[0-9a-f]{64}$/;
const usable=(row:Photo)=>valid(row)&&typeof row.token==='string'&&tokenPattern.test(row.token);

function open():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(database,1);
    let blocked=false;
    request.onblocked=()=>{
      blocked=true;
      reject(new Error('Album busy'));
    };
    request.onupgradeneeded=()=>{
      const db=request.result;
      const catalog=db.createObjectStore(entries,{keyPath:'id',autoIncrement:true});
      catalog.createIndex('token','token',{unique:true});
      db.createObjectStore(images);
      db.createObjectStore(previews);
    };
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result;
      if(blocked){db.close();return}
      db.onversionchange=()=>db.close();
      resolve(db);
    };
  });
}

// Resolve only after the entire transaction commits. An interrupted write or
// quota error must leave neither a dangling thumbnail nor an invisible image.
async function transaction<T>(names:string[],mode:IDBTransactionMode,
  run:(tx:IDBTransaction,finish:(v:T)=>void)=>void):Promise<T>{
  const db=await open();
  try{
    return await new Promise<T>((resolve,reject)=>{
      const tx=db.transaction(names,mode);
      let result:T;
      tx.oncomplete=()=>resolve(result);
      tx.onabort=()=>reject(tx.error??new Error('Album transaction aborted'));
      try{run(tx,value=>result=value)}catch(error){tx.abort();reject(error)}
    });
  }finally{db.close()}
}

export async function list(){
  return transaction<Photo[]>([entries],'readonly',(tx,done)=>{
    const req=tx.objectStore(entries).getAll();
    req.onsuccess=()=>done(req.result.filter(usable));
  });
}

export async function load(row:Photo,small=false){
  const store=small?previews:images;
  return transaction<Blob|null>([entries,store],'readonly',(tx,done)=>{
    const entry=tx.objectStore(entries).get(row.id);
    entry.onsuccess=()=>{
      if(entry.result?.token!==row.token){done(null);return}
      const file=tx.objectStore(store).get(row.id);
      file.onsuccess=()=>{
        const b=file.result;
        const format=small?/^image\/(webp|png|jpeg)$/:/^image\/png$/;
        done(b instanceof Blob&&b.size>0&&format.test(b.type)?b:null);
      };
    };
  });
}

async function fingerprint(blob:Blob){
  const result=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
  return Array.from(new Uint8Array(result),n=>n.toString(16).padStart(2,'0')).join('');
}

export async function collect({place,width,height,original,thumbnail}:Print){
  const added=Date.now(),size=original.size;
  if(!valid({id:1,place,added,size,width,height,star:false})||original.type!=='image/png'
    ||!thumbnail.size||!/^image\/(webp|jpeg|png)$/.test(thumbnail.type))throw Error('Invalid photo');
  const token=await fingerprint(original);
  const result=await transaction<{row:Photo;fresh:boolean}>(stores,'readwrite',(tx,done)=>{
    const catalog=tx.objectStore(entries);
    const existing=catalog.index('token').get(token);
    existing.onsuccess=()=>{
      const old=existing.result;
      if(old&&usable(old)){done({row:old,fresh:false});return}
      const entry={place,width,height,size,added,star:false,token};
      const addedRow=catalog.add(entry);
      addedRow.onsuccess=()=>{
        const id=Number(addedRow.result);
        tx.objectStore(images).add(original,id);
        tx.objectStore(previews).add(thumbnail,id);
        done({row:{id,...entry},fresh:true});
      };
    };
  });
  if(result.fresh)changed();
  return result;
}

export async function update(row:Photo,action:'remove'|'star'|'unstar'){
  const result=await transaction<boolean>(action==='remove'?stores:[entries],'readwrite',(tx,done)=>{
    const catalog=tx.objectStore(entries),req=catalog.get(row.id);
    req.onsuccess=()=>{
      if(!req.result||req.result.token!==row.token){done(false);return}
      if(action==='remove'){
        for(const name of stores)tx.objectStore(name).delete(row.id);
      }else catalog.put({...req.result,star:action==='star'});
      done(true);
    };
  });
  if(result)changed();
  return result;
}
