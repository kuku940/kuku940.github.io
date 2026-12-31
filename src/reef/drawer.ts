import {capacity} from './friends.mjs';
import {validDesign} from './scales.mjs';
import type {Design} from './paint';

export type Fish={id:number;revision:string;work:Design};
type Change={entry?:Fish;work?:Design};
type Result={state:'ok'|'full'|'conflict'|'invalid';list:Fish[];id?:number};
const database='bubu-reef',table='fish';
function open():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(database,1);
    let blocked=false;
    req.onblocked=()=>{blocked=true;reject(new Error('Busy'))};
    req.onerror=()=>reject(req.error);
    req.onupgradeneeded=()=>req.result.createObjectStore(table,{keyPath:'id'});
    req.onsuccess=()=>{
      const db=req.result;
      if(blocked){db.close();return}
      db.onversionchange=()=>db.close();
      resolve(db);
    };
  });
}
function usable(f:Fish){
  return Number.isSafeInteger(f?.id)&&f.id>0&&typeof f.revision==='string'&&validDesign(f.work);
}

// Use the same rules in memory and on disk. A stale tab cannot overwrite
// a newer drawing or delete the next occupant of a recycled slot.
function change(rows:Fish[],edit?:Change,store?:IDBObjectStore):Result{
  const list=rows.filter(usable);
  if(!edit)return {state:'ok',list};
  const {entry,work}=edit;
  if((!entry&&!work)||(work&&!validDesign(work)))return {state:'invalid',list};
  const i=entry?list.findIndex(f=>f.id===entry.id&&f.revision===entry.revision):-1;
  if(entry&&i===-1)return {state:'conflict',list};
  if(!entry&&rows.length>=capacity)return {state:'full',list};
  const id=entry?.id??1+(rows.at(-1)?.id??0);
  if(work){
    const next={id,work,revision:crypto.getRandomValues(new Uint32Array(4)).join('-')};
    store?.put(next);
    if(i===-1)list.push(next);
    else list[i]=next;
  }else{
    store?.delete(id);
    list.splice(i,1);
  }
  return {state:'ok',list,id};
}

async function transaction(edit?:Change){
  const db=await open();
  try{
    return await new Promise<Result>((resolve,reject)=>{
      const tx=db.transaction(table,edit?'readwrite':'readonly');
      const store=tx.objectStore(table),read=store.getAll();
      let result:Result;
      read.onsuccess=()=>{
        try{result=change(read.result,edit,store)}catch(error){tx.abort();reject(error)}
      };
      tx.onabort=()=>reject(tx.error??new Error('Aborted'));
      tx.oncomplete=()=>resolve(result);
    });
  }finally{db.close()}
}

export async function drawer(){
  let memory=false,items:Fish[]=[];
  // Do not create a database on a first visit when enumeration is supported.
  try{
    if(!indexedDB.databases||(await indexedDB.databases()).some(db=>db.name===database)){
      items=(await transaction()).list;
    }
  }catch{memory=true}
  async function update(edit?:Change){
    let result:Result;
    try{
      result=memory?change(items,edit):await transaction(edit);
    }catch(error){
      // With no previously loaded work we can still offer a session sketch.
      // A failed edit to an existing drawing must keep the draft on screen.
      if(items.length||!edit?.work||edit.entry)throw error;
      memory=true;
      result=change(items,edit);
    }
    items=result.list;
    return result;
  }
  return {update,get list(){return items},get temporary(){return memory}};
}
export type Drawer=Awaited<ReturnType<typeof drawer>>;
