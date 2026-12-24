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

export function showJourney(el:HTMLElement,ratio:number){
  const percent=ratio===1?100:Math.floor(ratio*100);
  el.style.setProperty('--distance',ratio*100+'%');
  if(el.getAttribute('aria-valuenow')!==String(percent)){
    el.setAttribute('aria-valuenow',String(percent));
    el.querySelector('small')!.textContent=percent+'%';
  }
}

export function trackReading(content:HTMLElement,progress:HTMLElement){
  const path=location.pathname;
  const length=()=>Math.max(1,content.getBoundingClientRect().bottom+scrollY-innerHeight);
  const headings=Array.from(content.querySelectorAll('h2'));
  const stops=Array.from(progress.querySelectorAll('i'));
  let distance=1;
  let stations:number[]=[];
  const previous=lastRead();
  if(location.hash==='#resume' && previous?.path===path){
    history.replaceState(history.state,'',path+location.search);
    const restore=()=>scrollTo({top:length()*previous.ratio,behavior:'instant'});
    if(document.readyState==='complete')restore();
    else addEventListener('load',restore,{once:true});
  }
  let pending=0;
  const ratio=()=>Math.max(0,Math.min(1,scrollY/distance));
  function paint(){
    const value=ratio();
    progress.toggleAttribute('data-visible',scrollY>60);
    showJourney(progress,value);
    stops.forEach((stop,i)=>stop.classList.toggle('reached',stations[i]<=value));
  }
  function measure(){
    distance=length();
    stations=headings.map(h=>(h.getBoundingClientRect().top+scrollY-28)/distance);
    stops.forEach((stop,i)=>{
      const pos=stations[i];
      stop.hidden=!(pos>0 && pos<1);
      if(!stop.hidden)stop.style.left=pos*100+'%';
    });
    paint();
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
  measure();
  addEventListener('resize',measure);
  addEventListener('pageshow',measure);
  addEventListener('scroll',()=>{
    paint();
    clearTimeout(pending);
    pending=window.setTimeout(save,250);
  },{passive:true});
  addEventListener('pagehide',()=>{if(pending)save()});
  const observer=new ResizeObserver(measure);
  observer.observe(content);
  observer.observe(content.closest('.reader')!);
}
