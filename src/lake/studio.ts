import {keeper} from '../album/keeper';
import {type Brush,at,layer,spot,stroke,tau} from './brush';

type Shutter={source:HTMLCanvasElement;place:string;paint:(c:Brush)=>void};
const greetings:Record<string,string>={
  '观星台':'宇宙给我眨了眨眼',
  '篝火营地':'在星湖边坐一会儿',
  '灯塔湾':'海风把星星吹到了岸上'
};

function stamp(c:Brush,x:number,y:number,s:number){
  const red='#c44b31';
  at(c,x,y,s,-.24,()=>{
    for(const radius of [30,25]){
      c.lineWidth=radius===30?2:1;
      c.strokeStyle=red;c.beginPath();c.arc(0,0,radius,0,tau);c.stroke();
    }
    spot(c,0,6,10,red,8);
    for(const [x,y] of [[-13,-3],[-5,-10],[5,-10],[13,-3]])spot(c,x,y,3.4,red,4.6);
    stroke(c,'M-27 -5Q-16 -11 -31 -4M26 -5Q47 -10 60 -1T91 -3M26 2Q47 -3 60 6T91 4M26 9Q47 4 60 13T91 11',red,1.8);
  });
}

// Keep the snapshot separate from the moving view. Compositing the border,
// inscription or a second export must never advance the spectacle.
export function studio(dialog:HTMLDialogElement,returnToLake:()=>void){
  const canvas=dialog.querySelector<HTMLCanvasElement>('#print')!;
  const c=canvas.getContext('2d')!;
  const caption=dialog.querySelector<HTMLInputElement>('#caption')!;
  const status=dialog.querySelector<HTMLElement>('[role=status]')!;
  const store=keeper('lake',dialog,status);
  const keep=dialog.querySelector<HTMLButtonElement>('#keep-photo')!;
  const options=Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-finish]'));
  const sameDevice='照片和文字只在这台设备上生成。';
  let frame:HTMLCanvasElement|undefined;
  let text='',when='',place='',plain=false;
  let session=0;
  function project(){
    if(!frame)return;
    const {width:w,height:h}=frame;
    const border=plain?0:Math.round(Math.min(w,h)*.044);
    const foot=plain?0:Math.round(Math.min(w*.23,Math.max(152,w*.119)));
    const W=w+border*2,H=h+border+foot;
    if(canvas.width!==W)canvas.width=W;
    if(canvas.height!==H)canvas.height=H;
    c.fillStyle='#fff6df';c.fillRect(0,0,W,H);
    c.drawImage(frame,border,border);
    store(canvas);
    if(plain)return;
    const pad=border+w*.016;
    c.fillStyle='#142046';c.textAlign='left';
    const words=caption.value.trim()||text;
    const max=w*.7;
    const size=Math.min(.34*foot,70);
    c.font='850 '+size+'px system-ui,sans-serif';
    // Fit long titles with the font size first, preserving glyph proportions.
    const len=c.measureText(words).width;
    if(len>max)c.font='850 '+Math.max(16,size*max/len)+'px system-ui,sans-serif';
    c.fillText(words,pad,H-foot*.46,max);
    c.fillStyle='#746454';
    c.font='650 '+Math.min(34,foot*.17)+'px system-ui,sans-serif';
    c.fillText('不卜   /   '+place+'     ✦     '+when,pad,H-foot*.17,max);
    c.save();
    c.lineCap='round';
    stamp(c,W-w*.171,H-foot*.5,Math.min(w*.0018,foot*.011));
    c.restore();
  }
  function choose(value:boolean){
    plain=value;
    options.forEach(b=>b.setAttribute('aria-pressed',String(plain===(b.dataset.finish==='plain'))));
    caption.disabled=plain;
    status.textContent=sameDevice;
    project();
  }
  for(const b of options)b.onclick=()=>choose(b.dataset.finish==='plain');
  caption.oninput=()=>{status.textContent=sameDevice;project()};
  dialog.querySelector<HTMLButtonElement>('#leave-studio')!.onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  function release(){
    store();
    session++;
    caption.value='';
    canvas.width=canvas.height=1;
    if(frame)frame.width=frame.height=1;
    frame=undefined;
  }
  dialog.onclose=()=>{
    if(dialog.open)return;
    release();
    returnToLake();
  };
  keep.onclick=()=>{
    if(!frame)return;
    const id=session,{width,height}=canvas;
    keep.disabled=true;
    function receive(blob:Blob|null){
      if(id!==session||!dialog.open)return;
      keep.disabled=false;
      if(!blob){status.textContent='没有生成照片，请再拍一次。';return}
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download='星湖-'+place+'-'+when+'.png';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),15000);
      status.textContent='已生成 '+width+' × '+height+' 的 PNG 照片。';
    }
    try{canvas.toBlob(receive,'image/png')}catch{receive(null)}
  };
  return ({source,place:current,paint}:Shutter)=>{
    session++;
    const d=new Date();
    when=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(v=>String(v).padStart(2,'0')).join('.');
    place=current;
    text=greetings[place]??'星湖之夜';
    caption.placeholder=text;
    caption.value='';
    keep.disabled=false;
    const scale=2048/Math.max(source.width,source.height);
    const image=layer(Math.max(1,Math.round(source.width*scale)),Math.max(1,Math.round(source.height*scale)));
    paint(image);
    frame=image.canvas;
    try{
      choose(false);
      dialog.showModal();
      dialog.scrollTop=0;
    }catch(error){
      release();
      throw error;
    }
  };
}
