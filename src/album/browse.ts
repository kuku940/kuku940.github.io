import {listen} from './events';
import {discard} from './discard';
import {viewer} from './viewer';
import {list,update,type Photo} from './shelf';
import {choose,book,dated,places,printName} from './manifest.mjs';
import {frame} from './frame';

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const opening=get('guide'),album=get('photos');
const guideButtons=document.querySelectorAll<HTMLButtonElement>('.to-guide');
const toPhotos=get('to-photos');
const map=document.querySelector<HTMLAnchorElement>('header a:last-child')!;
const file=get<HTMLAnchorElement>('download'),large=get<HTMLImageElement>('original');
const back=get<HTMLAnchorElement>('return-spot'),when=get<HTMLTimeElement>('saved-on');
const prev=get<HTMLButtonElement>('older'),next=get<HTMLButtonElement>('newer');
const counter=get('counter'),message=get('message');
const filter=get<HTMLSelectElement>('filter'),order=get<HTMLButtonElement>('order');
const star=get<HTMLButtonElement>('star'),feedback=get('feedback');
const original=frame(large,false);
const lightbox=viewer(by=>turn(index+by));
const proofs=[...document.querySelectorAll<HTMLButtonElement>('.thumb')].map(button=>({
  button,display:frame(button.querySelector('img')!),label:button.querySelector('strong')!
}));
const defaultTip=get('tip').cloneNode(true);
const defaultGreeting=get('greeting').textContent;
let validateDraft:((rows:Photo[])=>void)|undefined;
const compose=get<HTMLButtonElement>('compose');
compose.onclick=async()=>{
  const id=active;
  if(compose.hasAttribute('aria-busy'))return;
  compose.setAttribute('aria-busy','true');
  try{
    const {edit}=await import('./editor');
    if(active===id&&!album.hidden)validateDraft=edit(rows,id);
  }catch{
    feedback.textContent='未能打开画报，仍可下载原图。';
  }finally{compose.removeAttribute('aria-busy')}
};
let refreshId=0,needsRefresh=false;
const confirm=get<HTMLDialogElement>('confirm');
let records:Photo[]=[],oldest=false;
let rows:Photo[]=[],index=0,version=0;
let active=Number(/^#p-(\d+)$/.exec(location.hash)?.[1])||0;

function arrange(){
  rows=choose(records,filter.value,oldest);
  if(records.length&&!rows.length){
    filter.value='all';
    rows=choose(records,'all',oldest);
    feedback.textContent='这个分类已清空，已显示全部照片。';
  }
  const available=new Set<string>(records.map(row=>row.place));
  if(records.some(row=>row.star))available.add('star');
  for(const option of filter.options){
    option.disabled=option.value!=='all'&&!available.has(option.value);
  }
}

function guide(show:boolean){
  opening.hidden=!show;
  album.hidden=show;
  map.hidden=rows.length>0;
  toPhotos.hidden=!show||!rows.length;
  guideButtons.forEach(el=>el.hidden=show);
  if(show){
    feedback.textContent='';
    ++version;
    lightbox.close();
    original.clear();
    for(const slot of proofs)slot.display.clear();
    file.removeAttribute('href');
  }
}

function turn(at:number){
  if(!rows.length)return;
  feedback.textContent='';
  active=rows[(at+rows.length)%rows.length].id;
  draw();
}

function draw(){
  if(!rows.length){
    filter.value='all';
    guide(true);
    get('greeting').textContent=defaultGreeting;
    return;
  }
  const spread=book(rows,active,index,proofs.length);
  const selected:Photo=spread.selected;
  active=selected.id;
  index=spread.index;
  const current=++version;
  if(location.hash&&location.hash!=='#p-'+active){
    try{history.replaceState(history.state,'','#p-'+active)}catch{}
  }
  const place=places[selected.place],date=dated(selected.added);
  guide(false);
  star.setAttribute('aria-pressed',String(selected.star));
  star.title=selected.star?'取消星标':'加星标';
  when.dateTime=date;when.textContent=date.replaceAll('-','.');
  back.href=place.href;
  back.querySelector('span')!.textContent=place.title;
  back.setAttribute('aria-label','回到'+place.title);
  counter.textContent=(index+1)+' / '+rows.length;
  counter.setAttribute('aria-label','第 '+(index+1)+' 张，共 '+rows.length+' 张');
  prev.disabled=next.disabled=rows.length<2;
  file.removeAttribute('href');file.setAttribute('aria-disabled','true');
  message.hidden=false;message.textContent='正在展开照片…';
  large.alt=place.title+'，'+date+' 存入，第 '+(index+1)+' 张';
  lightbox.select(place.title+' · '+(index+1)+' / '+rows.length+' · '+selected.width+' × '+selected.height,large.alt,rows.length===1,selected.token);
  original.show(selected).then(url=>{
    if(!url||current!==version)return;
    lightbox.ready(url);
    file.href=url;file.download=printName(selected);
    file.removeAttribute('aria-disabled');
    message.hidden=true;
  }).catch(()=>{
    if(current!==version)return;
    lightbox.ready('');
    message.textContent='未能读取原图，请刷新相册。';
  });
  get('encourage').hidden=spread.items.length>2;
  proofs.forEach(({button,display,label},slot)=>{
    const photo:Photo|undefined=spread.items[slot];
    button.hidden=!photo;
    button.removeAttribute('data-missing');
    if(!photo){display.clear();button.onclick=null;return}
    const offset=spread.page*proofs.length+slot;
    button.onclick=()=>turn(offset);
    button.setAttribute('aria-pressed',String(photo.id===active));
    button.toggleAttribute('data-star',photo.star);
    label.textContent=places[photo.place].title;
    button.setAttribute('aria-label','第 '+(offset+1)+' 张，'+label.textContent+'，'+dated(photo.added)+(photo.star?'，已加星标':''));
    display.show(photo).catch(()=>{
      if(current===version)button.dataset.missing='';
    });
  });
}

discard(()=>rows[index],row=>{
  ++refreshId;
  records=records.filter(item=>item.id!==row.id||item.token!==row.token);
  feedback.textContent='';
  arrange();draw();
  if(!rows.length)opening.querySelector('a')!.focus();
});

filter.onchange=()=>{
  feedback.textContent='';
  index=0;arrange();draw();
};
order.onclick=()=>{
  feedback.textContent='';
  oldest=!oldest;
  order.setAttribute('aria-pressed',String(oldest));
  order.title=oldest?'改为最新在前':'改为最早在前';
  arrange();draw();
};
star.onclick=async()=>{
  const row=rows[index];
  if(!row||star.hasAttribute('aria-busy'))return;
  star.setAttribute('aria-busy','true');
  feedback.textContent='';
  const mark=!row.star;
  try{
    if(!await update(row,mark?'star':'unstar'))throw Error('Missing photo');
    const updated=records.find(item=>item.id===row.id&&item.token===row.token);
    if(!updated)return;
    ++refreshId;
    updated.star=mark;
    arrange();
    if(!album.hidden)draw();
  }catch{
    feedback.textContent='未能更新星标，请刷新相册再试。';
  }finally{star.removeAttribute('aria-busy');resume()}
};

prev.onclick=()=>turn(index-1);
next.onclick=()=>turn(index+1);
document.addEventListener('keydown',event=>{
  if(album.hidden||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  if((event.target as Element)?.closest('input,select,textarea,dialog'))return;
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    event.preventDefault();
    turn(index+(event.key==='ArrowLeft'?-1:1));
  }
});
guideButtons.forEach(button=>button.onclick=()=>{
  get('greeting').textContent='下一张，去哪里？';
  guide(true);toPhotos.focus();
});
toPhotos.onclick=()=>{
  draw();
  if(!album.hidden)guideButtons[0].focus();
};

// Finish a pending confirmation or star change on its original record.
// An event arriving during it is coalesced into one fresh read afterward.
function busy(){
  return confirm.open||star.hasAttribute('aria-busy');
}
function resume(){
  if(needsRefresh)refresh();
}
async function refresh(){
  if(busy()){needsRefresh=true;return}
  needsRefresh=false;
  const id=++refreshId;
  try{
    const items=await list();
    if(busy()){needsRefresh=true;return}
    if(id!==refreshId)return;
    if(records.length&&items.length===records.length&&items.every((item,i)=>{
      const prev=records[i];
      return prev.id===item.id&&prev.token===item.token&&prev.star===item.star;
    }))return;
    const picking=album.hidden&&records.length>0;
    if(!records.length)get('tip').replaceWith(defaultTip.cloneNode(true));
    records=items;arrange();
    validateDraft?.(items);
    if(!picking||!rows.length)draw();
  }catch{
    if(id!==refreshId)return;
    if(records.length){feedback.textContent='未能刷新相册，请稍后再试。';return}
    guide(true);
    get('greeting').textContent='暂时读不到相册';
    get('tip').textContent='请检查浏览器存储设置。仍可去景点拍照并下载。';
  }
}

confirm.addEventListener('close',resume);
listen(refresh);
refresh();
