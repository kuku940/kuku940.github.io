import {draft} from './draft.mjs';
import {easel} from './easel';
import {miniature,type Design,type Mark} from './paint';
import {example} from './patterns.mjs';
import {brushes,validDesign} from './scales.mjs';
import type {Fish} from './drawer';

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const btn=(id:string)=>el<HTMLButtonElement>(id);
function documentFor(entry?:Fish){
  return {entry,pad:draft(entry?.work??example(3)),name:entry?.work.name??''};
}
type Submit=(work:Design,entry?:Fish)=>void;

export function desk(say:(s?:string)=>void,submit:Submit){
  const root=el('drawing'),name=el<HTMLInputElement>('fish-name');
  const back=btn('step-back'),next=btn('step-next'),wipe=btn('wipe');
  const papers=new Map<string,ReturnType<typeof documentFor>>();
  let doc=documentFor();
  const brush={tool:0,ink:1,size:1};
  const state=()=>doc.pad.get() as Design;
  const own=(key:string)=>Array.from(root.querySelectorAll<HTMLButtonElement>('[data-'+key+']'));
  const examples=own('pattern');
  const coats=own('coat');
  function pressed(list:HTMLButtonElement[],value:number){
    list.forEach((node,i)=>node.setAttribute('aria-pressed',String(value===i)));
  }
  function commit(mark?:Mark){
    if(!mark){say('试试在小鱼的身体上画');return}
    if(!doc.pad.add(mark)){say('这一笔放不下了，撤销几笔再试试');return}
    display();
  }
  const art=easel(el<HTMLCanvasElement>('paper'),{work:state,brush:()=>brush,commit});
  function hint(){
    const t=brush.tool;
    el('draw-help').textContent=doc.pad.full?'画纸已满，可撤销':
      t===0?'在鱼身上画一笔':t===4?'涂一涂，擦掉花纹':'点鱼身盖'+brushes[t];
  }
  function display(){
    back.disabled=!doc.pad.canUndo;next.disabled=!doc.pad.canRedo;
    const work=state();
    wipe.disabled=!work.strokes.length;
    name.placeholder=work.name||'给小鱼起名';
    pressed(coats,work.coat);
    pressed(examples,examples.findIndex(b=>b.title===work.name));
    hint();say();
  }
  function edit(fn:()=>void){
    fn();display();art.reset();
  }
  for(const key of ['tool','ink','size'] as const){
    const list=own(key);
    function select(i:number){
      brush[key]=i;pressed(list,i);
      if(key==='ink'&&brush.tool===4){
        brush.tool=0;pressed(own('tool'),0);
      }
      hint();say();
    }
    list.forEach((node,i)=>node.onclick=()=>select(i));
    pressed(list,brush[key]);
  }
  examples.forEach((node,i)=>{
    node.append(miniature(example(i),180));
    node.onclick=()=>edit(()=>doc.pad.set(example(i)));
  });
  coats.forEach((node,coat)=>node.onclick=()=>{
    if(coat!==state().coat)edit(()=>doc.pad.set({...state(),coat}));
  });
  back.onclick=()=>edit(()=>doc.pad.undo());
  next.onclick=()=>edit(()=>doc.pad.redo());
  wipe.onclick=()=>edit(()=>doc.pad.set({...state(),name:'',strokes:[]}));
  name.oninput=()=>{doc.name=name.value};
  function release(){
    const work={...state(),name:doc.name.trim()||state().name||'星星鱼'};
    if(!validDesign(work)){
      say('换一个简短的名字试试');name.focus();return;
    }
    submit(work,doc.entry);
  }
  name.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();release()}
  };
  btn('release').onclick=release;
  root.addEventListener('keydown',e=>{
    if(e.target===name||e.isComposing||e.altKey||!(e.ctrlKey||e.metaKey))return;
    const k=e.key.toLowerCase();
    if(k==='z'||k==='y'){
      e.preventDefault();
      if(k==='y'||e.shiftKey)next.click();
      else back.click();
    }
  });
  function refresh(){
    name.value=doc.name;
    btn('release').querySelector('span')!.textContent=doc.entry?'保存改画':'放进水里';
    display();art.reset();
  }
  function select(entry?:Fish){
    const key=entry?.revision??'';
    doc=papers.get(key)??documentFor(entry);
    papers.set(key,doc);
    refresh();
  }
  function forget(entry?:Fish){
    const key=entry?.revision??'';
    const same=doc.entry?.revision===entry?.revision;
    if(entry||papers.get(key)===doc)papers.delete(key);
    if(same)select();
  }
  function asNew(){
    if(doc.entry)papers.delete(doc.entry.revision);
    doc.entry=undefined;
    // Do not replace an unrelated draft already on the blank sheet.
    if(!papers.has(''))papers.set('',doc);
    refresh();
  }
  select();
  return {select,refresh,forget,asNew,
    get editing(){return doc.entry},
    get hasDraft(){return doc.pad.canUndo||doc.name.length>0}};
}
