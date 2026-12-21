const key='bubu:reading:v1';
type Position={path:string,ratio:number};

export function lastRead():Position|undefined{
  try{
    const value=JSON.parse(localStorage.getItem(key)??'null');
    if(typeof value?.path==='string' && Number.isFinite(value.ratio) && value.ratio>0 && value.ratio<1)return value;
  }catch{}
}

export function forget(){
  try{localStorage.removeItem(key)}catch{}
}

export function trackReading(content:HTMLElement,progress:HTMLElement){
  const path=location.pathname;
  const length=()=>Math.max(1,content.getBoundingClientRect().bottom+scrollY-innerHeight);
  const previous=lastRead();
  if(location.hash==='#resume' && previous?.path===path){
    history.replaceState(history.state,'',path+location.search);
    const restore=()=>scrollTo({top:length()*previous.ratio,behavior:'instant'});
    if(document.readyState==='complete')restore();
    else addEventListener('load',restore,{once:true});
  }
  let pending=0;
  const ratio=()=>Math.max(0,Math.min(1,scrollY/length()));
  function paint(){
    progress.style.transform='scaleX('+ratio()+')';
  }
  function save(){
    clearTimeout(pending);
    pending=0;
    const value=ratio();
    if(value>=.99){
      if(lastRead()?.path===path)forget();
    }else if(value>.02){
      try{localStorage.setItem(key,JSON.stringify({path,ratio:value}))}catch{}
    }
  }
  paint();
  addEventListener('resize',paint);
  addEventListener('scroll',()=>{
    paint();
    clearTimeout(pending);
    pending=window.setTimeout(save,250);
  },{passive:true});
  addEventListener('pagehide',()=>{if(pending)save()});
  new ResizeObserver(paint).observe(content);
}
