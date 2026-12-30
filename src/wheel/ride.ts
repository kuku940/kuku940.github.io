const wheel=document.getElementById('wheel')!;
const rim=wheel.querySelector<HTMLElement>('.rim')!;
const cars=Array.from(rim.querySelectorAll('a'));
const button=wheel.querySelector('button')!;
const panel=wheel.querySelector<HTMLElement>('#recommend')!;
const destination=panel.querySelector('a')!;
const prefersStill=matchMedia('(prefers-reduced-motion: reduce)');
const size=cars.length;
let current=0;
let choices=cars.map((_,i)=>i).slice(1);
let flights:Animation[]=[];

function land(){
  for(const flight of flights)flight.cancel();
  flights=[];
}
function pick(next:number,distance:number){
  land();
  cars[current].removeAttribute('data-picked');
  const car=cars[next];
  const end=-next*360/size;
  const start=end-distance*360/size;
  current=next;
  choices=choices.filter(i=>i!==current);
  car.toggleAttribute('data-picked',true);
  destination.href=car.href;
  destination.querySelector('strong')!.textContent=car.textContent;
  panel.querySelector('span')!.textContent=car.dataset.hint!;
  const move=distance!==0&&!prefersStill.matches&&document.documentElement.dataset.motion!=='off'&&typeof rim.animate==='function';
  // Mirror the very same angular velocity about each suspension point.
  // Record the resting position first. Interruption always lands on a stop.
  for(const part of [rim,...cars]){
    const transform=(a:number)=>part===rim?'rotate('+a+'deg)':'translate(-50%,calc(-1*var(--pivot))) rotate('+(-a)+'deg)';
    part.style.transform=transform(end);
    if(move)flights.push(part.animate([{transform:transform(start)},{transform:transform(end)}],{
      duration:Math.abs(distance)===1?530:880+Math.abs(distance)*138,
      easing:'cubic-bezier(.32,.07,.18,1)'
    }));
  }
}
// Keep the itinerary on this history entry. Browsers may recreate the
// entire document on Back, especially after a memory-intensive destination.
function remember(e:MouseEvent){
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  try{history.replaceState({...history.state,nightWheel:{current,choices}},'')}catch{}
}
function restore(){
  const saved=history.state?.nightWheel;
  const valid=(n:number)=>Number.isInteger(n)&&n>=0&&n<size;
  if(!saved||!valid(saved.current)||!Array.isArray(saved.choices)||
    saved.choices.length>=size||!saved.choices.every(valid)||
    new Set(saved.choices).size!==saved.choices.length)return;
  choices=saved.choices;
  pick(saved.current,0);
}
destination.addEventListener('click',remember);
restore();
button.onclick=()=>{
  if(!choices.length)choices=cars.map((_,i)=>i).filter(i=>i!==current);
  const next=choices[Math.floor(Math.random()*choices.length)];
  const steps=(current-next+size)%size;
  pick(next,steps<3?steps+size:steps);
};
const direction=(e:KeyboardEvent)=>e.shiftKey||e.altKey||e.ctrlKey||e.metaKey?0:
  e.key==='ArrowRight'||e.key==='ArrowDown'?1:e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:0;
button.onkeydown=e=>{
  const step=direction(e);
  if(!step)return;
  e.preventDefault();
  pick((current+step+size)%size,-step);
};
cars.forEach((a,i)=>{
  a.onkeydown=e=>{
    const step=direction(e);
    if(!step)return;
    e.preventDefault();
    cars[(i+step+size)%size].focus();
  };
  a.onfocus=land;
  a.addEventListener('click',remember);
});
prefersStill.addEventListener('change',land);
new MutationObserver(land).observe(document.documentElement,{attributeFilter:['data-motion']});
window.addEventListener('pagehide',land);
panel.hidden=false;
button.hidden=false;
export {};
