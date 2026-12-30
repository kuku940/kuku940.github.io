import {giftPanel} from './wrap';
import {folio} from './folio';
import {pigments,type Artwork} from './pigments';
import {count,field,limits,sample,sketch,trace} from './starline.mjs';
import {glow,random,spark,spot,tau,type Brush} from './brush';

type Point=number[];
function plate(c:Brush){
  const rand=random(473);
  const night=c.createLinearGradient(0,-130,60,130);
  night.addColorStop(0,'#071336');night.addColorStop(.56,'#172c61');night.addColorStop(1,'#274a80');
  c.fillStyle=night;c.fillRect(-190,-130,380,260);
  glow(c,154,-117,165,'#3762ae99');
  glow(c,-115,116,149,'#64d7c94a');
  for(let i=0;i<320;i++){
    const x=rand()*380-190,y=rand()*260-130;
    spot(c,x,y,.16+rand()*.57,i%2?'#fff6dc83':'#90c7e688');
  }
  c.strokeStyle='#9dd2ff25';c.lineWidth=.55;
  c.beginPath();
  for(let i=-9;i<=9;i++){c.moveTo(i*20,-122);c.lineTo(i*20,122)}
  for(let i=-6;i<=6;i++){c.moveTo(-182,i*20);c.lineTo(182,i*20)}
  c.stroke();
  c.beginPath();
  for(let i=0;i<4;i++){
    c.moveTo(30+30*i,0);
    c.arc(0,0,30+30*i,0,tau);
  }
  c.strokeStyle='#f1c66f36';c.stroke();
  c.lineWidth=.7;c.beginPath();
  for(const d of [-1,1]){
    for(let i=-35;i<=35;i++){
      c.moveTo(i*5,d*127);c.lineTo(i*5,d*(i%4?125:122));
    }
    for(let i=-23;i<=23;i++){
      c.moveTo(d*187,i*5);c.lineTo(d*(i%4?185:182),i*5);
    }
  }
  c.strokeStyle='#ffe49c80';c.stroke();
}
function line(c:Brush,stroke:Point[],color:string){
  c.beginPath();
  for(const [x,y] of stroke)c.lineTo(x,y);
  c.lineWidth=5;c.strokeStyle='#7abfff33';c.stroke();
  c.lineWidth=1.4;c.strokeStyle=color;c.stroke();
  for(const [i,[x,y]] of stroke.entries()){
    glow(c,x,y,15,color+'aa');
    spark(c,x,y,i?5:7,color);
    spot(c,x,y,1.65,'#fffef2');
  }
}
export function observatory(dialog:HTMLDialogElement,hang:(work:Artwork)=>void){
  const get=<T extends HTMLElement=HTMLButtonElement>(s:string)=>dialog.querySelector<T>(s)!;
  const board=get<HTMLCanvasElement>('#slate');
  const c=board.getContext('2d')!;
  const bg=document.createElement('canvas');
  bg.width=board.width;bg.height=board.height;
  const backdrop=bg.getContext('2d')!;
  backdrop.setTransform(3,0,0,3,570,390);
  plate(backdrop);
  const book=sketch();
  const name=get<HTMLInputElement>('#star-name');
  const colors=Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-ink]'));
  let ink=0;
  function color(i:number){
    ink=i;
    colors.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    refresh();
  }
  colors.forEach((b,i)=>b.onclick=()=>color(i));
  const status=get<HTMLElement>('#drawing-status'),hint=get<HTMLElement>('#pen-hint');
  const help=hint.textContent;
  const undo=get('#step-back'),redo=get('#step-forward'),wipe=get('#wipe'),send=get('#hang');
  let trail:Point[]=[],pointer:number|null=null,frame=0;
  let cursor:Point|null=null;
  function render(){
    frame=0;
    if(!dialog.open)return;
    c.resetTransform();c.drawImage(bg,0,0);
    c.setTransform(3,0,0,3,570,390);
    c.lineCap=c.lineJoin='round';
    for(const path of book.lines)line(c,path,pigments[ink].thread);
    if(trail.length)line(c,trace(trail,book.lines),'#82f5ff');
    if(cursor){
      const [x,y]=cursor;
      c.beginPath();c.arc(x,y,7,0,tau);
      c.lineWidth=1.5;c.strokeStyle='#fff';c.stroke();
      spot(c,x,y,1.5,'#fff');
    }
  }
  function refresh(){
    if(!frame)frame=requestAnimationFrame(render);
  }
  function update(message=''){
    const n=count(book.lines);
    get<HTMLElement>('#balance').textContent=n+' / '+limits.points;
    undo.disabled=!book.canUndo;redo.disabled=!book.canRedo;
    get('#give').disabled=send.disabled=wipe.disabled=!n;
    status.textContent=message||(n?'点礼物送星座，点星图册存到本机。':
      matchMedia('(max-height:385px) and (min-width:405px)').matches?'轻点落星，拖动画线。':'可在星图册中保存作品。');
    refresh();
  }
  function cancel(){
    pointer=null;trail=[];
    refresh();
  }
  function finish(){
    const accepted=book.add(trail);
    cancel();
    update(accepted?'':'星图放不下了，撤销一笔试试。');
  }
  function collect(e:PointerEvent){
    const rect=board.getBoundingClientRect();
    sample(trail,(e.clientX-rect.left)*380/rect.width-190,(e.clientY-rect.top)*260/rect.height-130);
    refresh();
  }
  board.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||pointer!==null)return;
    board.setPointerCapture(e.pointerId);
    cursor=null;trail=[];pointer=e.pointerId;
    hint.textContent=help;
    collect(e);
  };
  board.onpointermove=e=>{if(e.pointerId===pointer)collect(e)};
  board.onpointerup=e=>{
    if(e.pointerId!==pointer)return;
    collect(e);finish();
  };
  board.onlostpointercapture=e=>{if(pointer===e.pointerId)cancel()};
  board.onpointercancel=cancel;
  const current=():Artwork=>({lines:book.lines,ink,name:name.value.trim()});
  // An imported sky is a single reversible edit, including the label and ink.
  const imports=new WeakMap<number[][][],{before:Artwork,after:Artwork}>();
  function style(work?:Artwork){
    if(work){name.value=work.name;color(work.ink)}
  }
  function load(work:Artwork){
    cancel();
    const before=current();
    book.replace(work.lines);
    imports.set(book.lines,{before,after:work});
    style(work);
    update('已放回画板。撤销可找回上一幅。');
  }
  function miniature(canvas:HTMLCanvasElement,work:Artwork){
    const ctx=canvas.getContext('2d')!;
    ctx.resetTransform();
    ctx.drawImage(bg,0,0,canvas.width,canvas.height);
    ctx.translate(190,130);
    for(const path of work.lines)line(ctx,path,pigments[work.ink].thread);
  }
  folio(dialog,{current,load,miniature});
  giftPanel(dialog,current,miniature);
  undo.onclick=()=>{
    cancel();
    const previous=imports.get(book.lines)?.before;
    book.undo();style(previous);update();
  };
  redo.onclick=()=>{
    cancel();book.redo();style(imports.get(book.lines)?.after);update();
  };
  wipe.onclick=()=>{cancel();book.clear();update('已清空，可以撤销。')};
  get('#leave-desk').onclick=()=>dialog.close();
  send.onclick=()=>{
    if(!book.lines.length)return;
    hang(current());
    dialog.close();
  };
  board.onfocus=()=>{
    if(board.matches(':focus-visible')){
      cursor=[0,0];hint.textContent='方向键移动，空格开始或结束一笔。';refresh();
    }
  };
  board.onblur=()=>{if(cursor){cursor=null;cancel();hint.textContent=help}};
  board.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||pointer!==null)return;
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Enter'].includes(e.key))return;
    e.preventDefault();
    cursor??=[0,0];
    if(e.key===' '||e.key==='Enter'){
      if(e.repeat)return;
      if(trail.length){finish();return}
      trail=[cursor.slice()];
    }else{
      const step=e.shiftKey?3:12;
      const dx=e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0;
      const dy=e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0;
      cursor=[Math.max(-field.x,Math.min(field.x,cursor[0]+dx)),Math.max(-field.y,Math.min(field.y,cursor[1]+dy))];
      if(trail.length)sample(trail,cursor[0],cursor[1]);
    }
    refresh();
  };
  dialog.onkeydown=e=>{
    if(e.target===name||e.isComposing||board.closest('[hidden]'))return;
    if(e.key==='Escape'&&trail.length){e.preventDefault();cancel();return}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
      e.preventDefault();
      if(trail.length)cancel();else (e.shiftKey?redo:undo).click();
    }
  };
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  dialog.addEventListener('close',()=>{
    cursor=null;trail=[];pointer=null;
    cancelAnimationFrame(frame);frame=0;
    hint.textContent=help;
  });
  return (work?:Artwork)=>{
    dialog.showModal();
    if(work)load(work);
    else update();
  };
}
