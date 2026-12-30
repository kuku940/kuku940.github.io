import {type Moment,expose} from './exposure';
import {names,scenePrint,ticket} from './ticket';

const paper=document.querySelector<HTMLButtonElement>('#paper')!;
const plain=document.querySelector<HTMLButtonElement>('#photo')!;
const title=document.querySelector<HTMLInputElement>('#inscription')!;
const text=document.querySelector<HTMLElement>('#developed')!;
const detail=document.querySelector<HTMLElement>('#detail')!;
const keep=document.querySelector<HTMLButtonElement>('#download')!;
const canvas=document.querySelector<HTMLCanvasElement>('#sample')!;
const privacy='照片和题字只在这台设备上生成。';

export function develop(moment:Moment,day:string,aspect:number){
  const c=canvas.getContext('2d');
  if(!c)throw Error('no canvas');
  const place=names[moment.route],number=names.filter((_,i)=>moment.lights&(1<<i)).length;
  const picture=scenePrint(moment);
  let landscape=false,open=true;
  const project=()=>ticket(c,picture,moment,day,title.value);
  function render(view:boolean){
    landscape=view;
    paper.setAttribute('aria-pressed',String(!view));
    plain.setAttribute('aria-pressed',String(view));
    title.closest('label')!.hidden=view;
    if(view){
      canvas.width=Math.round(Math.min(1,aspect)*2048);
      canvas.height=Math.round(Math.min(1,1/aspect)*2048);
      expose(c,moment);
    }else project();
    canvas.setAttribute('aria-label',place+(view?'夜航照片':'纪念票，已点亮 '+number+' 座岛'));
    detail.textContent=view?place+' · '+canvas.width+' × '+canvas.height+' 像素':
      (number===3?'三枚图章都收齐了。':'已收集 '+number+' 枚图章，点亮岛屿就能盖章。');
    text.textContent=privacy;
    keep.querySelector('span')!.textContent=view?'保存照片':'保存纪念票';
  }
  title.value='';
  render(false);
  keep.disabled=false;
  paper.onclick=()=>render(false);
  plain.onclick=()=>render(true);
  title.oninput=()=>{if(!landscape){text.textContent=privacy;project()}};
  keep.onclick=()=>{
    keep.disabled=paper.disabled=plain.disabled=title.disabled=true;
    const filename='云鲸夜航-'+place+'-'+(landscape?'照片':'纪念票')+'-'+day+'.png';
    const done=(img:Blob|null)=>{
      if(!open)return;
      keep.disabled=paper.disabled=plain.disabled=title.disabled=false;
      if(!img){text.textContent='这张没有生成，请再试一次。';return}
      const link=document.createElement('a');
      link.href=URL.createObjectURL(img);
      link.download=filename;
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),15000);
      text.textContent='已生成 '+canvas.width+' × '+canvas.height+' 的 PNG 图片。';
    };
    try{canvas.toBlob(done,'image/png')}catch{done(null)}
  };
  return ()=>{
    open=false;
    picture.width=picture.height=canvas.width=canvas.height=1;
    paper.onclick=plain.onclick=keep.onclick=title.oninput=null;
    title.value='';
    keep.disabled=true;
    paper.disabled=plain.disabled=title.disabled=false;
    detail.textContent='';
    text.textContent='正在准备相纸…';
  };
}
