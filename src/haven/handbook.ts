import {films} from '../surprises/films';
import {stops,gifts} from './world.mjs';
import {launchUrl} from '../play/catalog';
import {lens} from './lens';
import type {Scene} from './paint';
import {pin} from './pins';
import styles from './handbook.css?inline';

type Entry={id:string;name:string;action:string;href:string;hint:string;note:string};
const trips:Entry[]=[
  ['star-rail','星轨特快','画条铁轨','画好轨道，和小猫一起坐上星轨特快。','列车每天从云海出发，绕过星球背面，准时把一缕白烟送到家门口。'],
  ['whale','山谷隧道','去捏星球','在小星球上捏出一座山，或坐一趟环星列车。','向洞口喊一声。听见了吗？山谷那头的小猫回了三声汽笛。'],
  ['moon','口袋月亮','去钓月亮','拍下一束光，去月海钓起一轮月亮。只拍照还不够哦。','这轮月亮和你在月海边钓起的那轮一样，连颜色也没变。'],
  ['particles','烟花丛','去放烟花','去粒子沙盒，点一下夜空，放一场烟花。','最后一朵烟花没有散开。它落进草地，长出了三种颜色的花。'],
  ['radio','星际天线','去听电台','在星际电台转动旋钮，换一个频道。','每晚十一点，天线都会收到一句极小声的晚安。'],
  ['galaxy','小卫星','去创造星系','在创造星系里，试着发射一颗行星。','卫星拿到第一张值班表，决定先绕着你的小星球散个步。'],
  ['binary','双星邮局','去双星邮局','借两颗太阳的引力，送一架纸飞机到终点。','屋顶上多了一只信封。邮差就算闭着眼睛也能找到这里。'],
  ['race','小红车','去兜风','进入霓虹超车，开一趟夜车。','小红车在山坡上停了下来。一路带回的霓虹还亮在车灯里。'],
  ['hole','喷泉小鲸','去追黑洞','进入黑洞吞噬，拖动黑洞追一追星星。','这只小鲸鱼从黑洞里游了出来。每次喷水，星球上就多一小片彩虹。']
].map(([id,name,action,hint,note])=>({
  id,name,action,hint,note,href:launchUrl(stops.find(stop=>stop[0]===id)![1])
}));
const encounters:Entry[]=films.map(f=>({
  id:'gift-'+f.id,name:f.gift,action:'去放映室',href:'/map/?film='+f.id+'#cinema',
  hint:'放映《'+f.title+'》。'+f.hint,note:f.story
}));
const pressed:Record<string,string>={
  cloud:'棉花港寄来了一棵云朵树。下次午睡，记得来树下领枕头。',
  light:'守灯人留了一点晚霞。天再黑，也能找到回家那条路。',
  rain:'小蘑菇喜欢听雨。雨停时，靠近一点，能听见它们在练鼓。',
  plane:'邮差把纸飞机的航线绣在了旗子上。风一吹，它就指向双星。'
};
const mail:Entry[]=Object.entries(gifts).map(([id,gift])=>({
  id,name:gift.keepsake,note:pressed[id],
  hint:id==='plane'?'当天还没寄信时，去双星邮局送达纸飞机。次日回来拆信。':
    '在信箱里寄出「'+gift.label+'」，次日再来拆开回信。',
  action:id==='plane'?'去双星邮局':'打开信箱',
  href:id==='plane'?launchUrl('/binary/'):'#inbox'
}));
const chapters=[trips,encounters,mail];
const names=['游园','奇遇','回信'];
const colors=['#ffd054','#57dec6','#fcaaaf'];
const check='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8L6.5 12L13 4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.5"/></svg>';
const arrow='<svg width="17" height="17" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13L13 3M4 3H13V12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>';

export function handbook(root:HTMLElement,openMail:()=>void,current:()=>Scene){
  // Only local, authored artwork and copy go into the markup. The visitor's
  // inventory is a set of ids and controls checkmarks, never HTML.
  root.innerHTML=`
    <style>${styles}</style>
    <div class="field-pages">
      <div class="index-page">
        <div class="chapters" role="group" aria-label="图鉴分类">
          ${names.map((name,i)=>`<button type="button" style="--tab:${colors[i]}">${name}<b></b></button>`).join('')}
        </div>
        <div class="slots" role="group" aria-label="选择纪念物"></div>
        <div class="finder" hidden>
          <canvas role="img"></canvas>
          <div class="sights" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          <span aria-hidden="true">✦ 星球特写</span>
          <div role="group" aria-label="浏览已带回的纪念物">
            <button type="button" aria-label="上一件纪念物"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5L8 12L15 19" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            <button type="button">返回图鉴</button>
            <button type="button" aria-label="下一件纪念物"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5L16 12L9 19" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          </div>
        </div>
      </div>
      <div class="specimen">
        <div class="showcase" aria-hidden="true">
          <div class="orbit-cut"></div><div class="enamel"></div>
          <i>✦</i><i>✦</i><i>✧</i>
        </div>
        <div class="field-copy" role="status" aria-atomic="true">
          <div><small></small><b></b></div>
          <h3></h3><p></p>
        </div>
        <div class="piece-actions">
          <button type="button" class="inspect" hidden>
            <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6.5"/><path d="M13 13L18 18M5 8H11M8 5V11"/></svg>看特写
          </button>
          <a class="find-piece"></a>
        </div>
      </div>
    </div>
    <p class="guide-note"></p>`;
  const get=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
  const tabs=Array.from(root.querySelectorAll<HTMLButtonElement>('.chapters button'));
  const slots=get('.slots');
  const link=get<HTMLAnchorElement>('.find-piece');
  const page=get('.field-pages');
  let entries=trips,owned=new Set<string>(),stored=true;
  let selected=-1,buttons:HTMLButtonElement[]=[];
  const picked=chapters.map(()=>-1);
  const finder=get('.finder'),inspect=get<HTMLButtonElement>('.inspect');
  const [prev,back,next]=finder.querySelectorAll('button');
  const canvas=get<HTMLCanvasElement>('.finder canvas');
  const camera=lens(canvas,current);
  const collection=()=>chapters.flat().filter(item=>owned.has(item.id));

  function close(){
    if(finder.hidden)return;
    finder.hidden=true;
    camera.close();
    inspect.hidden=!owned.has(entries[selected].id);
  }
  function look(){
    const item=entries[selected];
    if(!owned.has(item.id)){
      close();
      buttons[selected].focus({preventScroll:true});
      return;
    }
    const many=collection().length>1;
    if(!many&&finder.contains(document.activeElement))back.focus({preventScroll:true});
    prev.hidden=next.hidden=!many;
    finder.hidden=false;
    inspect.hidden=true;
    canvas.setAttribute('aria-label',current().model?.naturalWidth?'手捏星球上的'+item.name:'小宇宙里的'+item.name);
    camera.show(item.id);
  }
  function step(offset:number){
    const items=collection();
    if(items.length<2)return;
    const pos=items.indexOf(entries[selected]);
    const entry=items[(pos+offset+items.length)%items.length];
    const chapter=chapters.findIndex(list=>list.includes(entry));
    picked[chapter]=chapters[chapter].indexOf(entry);
    openPage(chapter);
  }
  inspect.onclick=()=>{
    look();
    if(!finder.hidden)back.focus({preventScroll:true});
  };
  prev.onclick=()=>step(-1);
  next.onclick=()=>step(1);
  back.onclick=()=>{
    close();
    inspect.focus({preventScroll:true});
  };
  const dialog=root.closest('dialog')!;
  // Native cancel can become non-cancelable after repeated Escape presses.
  dialog.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!finder.hidden){e.preventDefault();back.click()}
  });
  dialog.addEventListener('cancel',e=>{
    if(e.cancelable&&!finder.hidden){e.preventDefault();back.click()}
  });
  let touch:{id:number,x:number,y:number}|undefined;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    touch={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  canvas.onpointerup=e=>{
    if(touch?.id!==e.pointerId)return;
    const dx=e.clientX-touch.x,dy=e.clientY-touch.y;
    if(Math.abs(dx)>Math.max(34,Math.abs(dy)*1.5))step(dx<0?1:-1);
  };
  canvas.onlostpointercapture=()=>{touch=undefined};
  finder.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    step(e.key==='ArrowLeft'?-1:1);
  };

  function choose(i:number){
    selected=i;
    const chapter=chapters.indexOf(entries);
    picked[chapter]=i;
    const item=entries[i],found=owned.has(item.id);
    buttons.forEach((b,j)=>{
      b.setAttribute('aria-pressed',String(i===j));
      b.tabIndex=i===j?0:-1;
    });
    get('.enamel').innerHTML=pin(item.id);
    get('.field-copy small').textContent='№ '+String(chapters.flat().indexOf(item)+1).padStart(2,'0');
    get('.field-copy b').textContent=found?'已带回':'待发现';
    get('.field-copy h3').textContent=item.name;
    get('.field-copy p').textContent=found?item.note:item.hint;
    const disabled=!stored&&item.href==='#inbox';
    if(disabled)link.removeAttribute('href');else link.href=item.href;
    link.innerHTML=disabled?'信箱需要本地存储':item.action+arrow;
    page.toggleAttribute('data-found',found);
    if(finder.hidden)inspect.hidden=!found;else look();
  }
  link.onclick=e=>{
    if(link.getAttribute('href')==='#inbox'){
      e.preventDefault();
      openMail();
    }
  };
  function openPage(index:number){
    entries=chapters[index];
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    page.style.setProperty('--page-color',colors[index]);
    slots.dataset.group=String(index);
    buttons=entries.map((item,i)=>{
      const b=document.createElement('button'),found=owned.has(item.id);
      b.type='button';b.dataset.pin=item.id;
      b.setAttribute('aria-label',item.name+'，'+(found?'已带回':'待发现'));
      b.innerHTML='<span>'+pin(item.id)+'</span><b>'+item.name+'</b>'+(found?'<i>'+check+'</i>':'');
      b.onclick=()=>choose(i);
      return b;
    });
    slots.replaceChildren(...buttons);
    const first=entries.findIndex(x=>owned.has(x.id));
    choose(picked[index]>=0?picked[index]:Math.max(0,first));
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>openPage(i));
  slots.onkeydown=e=>{
    const step=entries===mail?2:3;
    const next={ArrowLeft:selected-1,ArrowRight:selected+1,ArrowUp:selected-step,ArrowDown:selected+step,Home:0,End:entries.length-1};
    if(!Object.hasOwn(next,e.key)||e.ctrlKey||e.altKey||e.metaKey)return;
    e.preventDefault();
    const j=Math.min(entries.length-1,Math.max(0,next[e.key as keyof typeof next]));
    choose(j);
    buttons[j].focus();
  };
  function update(collected:Set<string>,persistent:boolean){
    owned=collected;stored=persistent;
    const focused=slots.contains(document.activeElement)||document.activeElement===inspect&&!collected.has(entries[selected].id);
    tabs.forEach((b,i)=>{
      const items=chapters[i];
      b.querySelector('b')!.textContent=items.filter(x=>owned.has(x.id)).length+'/'+items.length;
    });
    get('.guide-note').textContent=stored?'足迹和纪念物只保存在当前浏览器。':'存储不可用，可翻阅图鉴，无法保存新足迹。';
    openPage(chapters.indexOf(entries));
    if(focused)buttons[selected].focus({preventScroll:true});
  }
  return {update,close,refresh:camera.refresh};
}
