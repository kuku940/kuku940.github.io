import {type Stage,clamp,rand,visible} from './stage';
import saucer from './saucer.svg?raw';
import cap from './cap.svg?raw';
const aircraft='<svg viewBox="0 0 112 78" fill="#fff9d0" stroke="#172756" stroke-width="3" stroke-linejoin="round"><path d="M4 23L106 4L68 71L48 46L27 63L29 39Z"/><path d="M29 39L106 4L45 45L27 63Z" fill="#ff8948"/><path d="M48 46L68 71L85 42" fill="#ffca6b"/><path d="M2 55L20 48M8 71L19 66" stroke="#ffdf72"/></svg>';
const spark = '<svg viewBox="0 0 36 42" fill="#ffdf65" stroke="#342c56" stroke-width="1.8"><path d="M18 1Q20 18 35 21Q20 23 18 41Q16 24 1 21Q16 18 18 1Z"/></svg>';
const crystal = '<svg viewBox="-17 -17 34 34" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none">' +
  [0,60,120].map(angle=>'<path transform="rotate('+angle+')" d="M0-15V15M-5-11L0-7L5-11M-5 11L0 7L5 11"/>').join('')+'</svg>';
const caps = '<svg viewBox="0 0 200 27" preserveAspectRatio="none"><path d="M1 20Q3 10 14 10Q23 0 39 8Q58 3 72 11Q83 6 99 10Q117-1 135 7Q153 0 168 10Q189 6 199 19Q180 14 171 18Q157 29 147 18Q118 13 101 18Q86 26 75 19Q59 14 31 19Q17 14 1 20Z" fill="#fff" stroke="#9ce3ff" stroke-width="1.6"/></svg>';

export function abduction(s:Stage){
  const {width:w,height:h,hero,frameBox}=s;
  const word=visible('.home .intro h1,.brand b').reverse().find(({box,element})=>
    element.textContent?.trim()==='不卜' && box.y>1 && box.bottom<h-8);
  const pos=word?.box;
  const side=!pos||pos.y<75;
  const size=Math.min(159,w*.31,h*.33);
  const letter=pos ? pos.x+pos.width*.75 : w*.64;
  const base=pos ? pos.y+pos.height*.5 : h*.53;
  const x=side?clamp(w*.45,95,w-68):clamp(letter+size*.57,size*.65,w-size*.57);
  const y=side?h*.14:Math.max(14,base-size*1.38);
  const ship=s.add('saucer',saucer+'<div class="tractor"><i></i><i></i><i></i></div>',x-size*.5,y,size);
  const dock=y+size*.53;
  const distance=side?Math.min(h*.29,184):base-dock;
  ship.style.setProperty('--distance',distance+'px');
  const glyphSize=word?parseFloat(getComputedStyle(word.element).fontSize):size*.27;
  const glyph=s.add('stolen',word?'卜':spark,letter-glyphSize*.5,base-glyphSize*.5,glyphSize);
  glyph.style.fontSize=glyphSize+'px';
  if(word){
    glyph.style.color=getComputedStyle(word.element).color;
    glyph.style.fontWeight=getComputedStyle(word.element).fontWeight;
    // Preserve the real heading, text metrics and accessible name.
    s.animate(word.element,[
      {clipPath:'inset(-18% -12%)'}, {clipPath:'inset(-18% -12%)',offset:.189},
      {clipPath:'inset(-18% 49% -18% -12%)',offset:.19},
      {clipPath:'inset(-18% 49% -18% -12%)',offset:.875},
      {clipPath:'inset(-18% -12%)',offset:.876},{clipPath:'inset(-18% -12%)'}
    ],7900);
  }
  const dx=x-letter,dy=dock-base;
  const move=(a:number,b:number,r:number,z:number)=>'translate('+a+'px,'+b+'px) rotate('+r+'deg) scale('+z+')';
  s.animate(glyph,[
    {opacity:0},{opacity:0,offset:.189},{opacity:1,transform:move(0,0,-4,1),offset:.19},
    {opacity:1,transform:move(dx*.8,dy+distance*.95,12,1),offset:.31},
    {opacity:1,transform:move(dx,dy+distance*.51,-18,.86),offset:.41},
    {opacity:0,transform:move(dx,dy-5,58,.1),offset:.49},
    {opacity:0,transform:move(dx,dy,38,.1),offset:.58},
    {opacity:1,transform:move(dx*.6,dy+distance*.24,-38,1.12),offset:.64},
    {opacity:1,transform:move(0,7,8,.88),offset:.71},
    {opacity:1,transform:move(0,-19,-13,1.06),offset:.76},
    {opacity:1,transform:move(0,4,4,.94),offset:.8},
    {opacity:1,transform:move(0,-6,0,1),offset:.835},
    {opacity:1,transform:move(0,0,-4,1),offset:.875},{opacity:0,offset:.876},{opacity:0}
  ],{duration:7900,fill:'both'});
  const plane=s.add('pursuit',aircraft,x-size*.32,y+size*.14,size*.64);
  const handX=frameBox?frameBox.x+frameBox.width*.63:w*.91;
  const handY=frameBox&&hero?frameBox.y+frameBox.height*.64:h*.76;
  s.animate(plane,[
    {transform:move(handX-x,handY-y,-154,.2),opacity:0},
    {transform:move((handX-x)*.8,(handY-y)*.7,-138,1),opacity:1,offset:.21},
    {transform:move(12,0,-156,1.08),opacity:1,offset:.53},
    {transform:move(-x-100,-y-60,-194,.6),opacity:1}
  ],{delay:3480,duration:1940,fill:'both'});
  for(let i=0;i<11;i++){
    const pop=s.add('impact',spark,x-7,y+size*.22,rand(9,21));
    s.animate(pop,[{opacity:0,transform:'scale(.1)'},{opacity:1,offset:.19},
      {opacity:0,transform:move(size*.8*Math.cos(i*2.4),size*.75*Math.sin(i*2.4),90,.8)}
    ],{duration:700,delay:4480,fill:'both'});
  }
  const bubble=s.add('oops','还你还你！',Math.min(w-105,x+size*.38),y+size*.26);
  s.animate(bubble,[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'rotate(9deg)',offset:.15},
    {opacity:1,transform:'rotate(5deg)',offset:.78},{opacity:0,transform:'translateY(-22px)'}
  ],{delay:4500,duration:1360,fill:'both'});
  let startled=-1;
  s.tap=(px,py)=>{
    const t=s.time();
    if(t<1.22||t>5.5||Math.hypot(px-x,py-y-size*.3)>size*.58)return false;
    if(t-startled>.48){
      startled=t;
      s.animate(ship.querySelector('.pilot')!,[
        {translate:'0 0'},{translate:'0 -12px',scale:1.12},{translate:'0 0'}
      ],470);
    }
    return true;
  };
  return 7900;
}

const paw='<svg viewBox="0 0 40 36" fill="#5384b8" stroke="#edffff" stroke-width="1.4"><ellipse cx="6" cy="14" rx="4" ry="6"/><ellipse cx="15" cy="7" rx="4" ry="6"/><ellipse cx="25" cy="7" rx="4" ry="6"/><ellipse cx="34" cy="14" rx="4" ry="6"/><path d="M9 27Q20 4 31 27C37 41 22 29 18 33Q4 37 9 27"/></svg>';

export function snow(s:Stage){
  const {width,height,add,frameBox:box,hero}=s;
  if(hero && box){
    const unit=box.width/2041;
    add('wool',cap,box.x+1113*unit,box.y-72*unit,540*unit);
    for(let i=0;i<3;i++){
      const breath=add('breath','',box.x+1328*unit,box.y+300*unit,88*unit);
      breath.style.animationDelay=(1.6+i*2.1)+'s';
    }
  }
  const ground=visible('.launchpad a,.port .cover,.chapter')[0]?.box;
  const floor=ground?Math.min(height-36,ground.bottom-4):height*.81;
  const step=Math.min(41,width*.077);
  for(let i=0;i<10;i++){
    const left=width*.5+(i-4.5)*step;
    const print=add('snow-print',paw,left-step*.28,floor+Math.sin(i*.6)*10+(i%2?6:-6),step*.63);
    print.style.animationDelay=(3.7+.245*i)+'s';
    print.style.rotate=(i%2?78:98)+'deg';
  }
  const shore=visible('.shore')[0]?.box;
  if(shore)add('ember','',width*.53-65,shore.y+shore.height*.7-65,130);
  const banks = visible('.banner.home,.chapter,.gateway,.launchpad a,#haven .vista,.row .cover,.categories a,.shore,.top .brand,#nav a')
    .map(({box})=>box).filter(b=>b.top>10 && b.width>26).slice(0,14);
  // Predetermine landing spots so the snowfall needs no frame loop or layout reads.
  const count = Math.round(clamp(width/20,34,s.reducedPower?38:62));
  let landing = 0;
  for(let i=0;i<count;i++){
    const bank = !banks.length || i%3===0 ? undefined : banks[landing++%banks.length];
    const x = bank ? rand(bank.left+10,bank.right-12) : rand(0,width);
    const y = bank ? bank.top : height+24;
    const size = rand(10,22);
    const flake = add('flake',spark+crystal,x-size/2,-26,size);
    flake.style.setProperty('--fall',y+24-size*.52+'px');
    flake.style.setProperty('--drift',rand(-54,54)+'px');
    flake.style.setProperty('--time',(rand(1.6,2.8)+y/height*1.8)+'s');
    flake.style.setProperty('--wait',rand(0,4.1)+'s');
  }
  for (const box of banks){
    const bank = add('powder',caps,box.left+5,box.top-10,box.width-10);
    bank.style.animationDelay=(1.9+box.y/height*1.8)+'s';
  }
  // A footprint where the visitor taps the snow. Never take over links or buttons.
  let previous=-1;
  s.tap=(x,y)=>{
    if(s.time()-previous<.21)return true;
    previous=s.time();
    const track=add('snow-print',paw,x-18,y-16,36);
    track.style.rotate=rand(-28,28)+'deg';
    track.onanimationend=()=>track.remove();
    return true;
  };
  return 9700;
}
