import lantern from './lantern.svg?raw';
import whale from './whale.svg?raw';
import saucer from './saucer.svg?raw';
import styles from './scenes.css?inline';

const spark = '<svg viewBox="0 0 36 42" fill="#ffdf65" stroke="#342c56" stroke-width="1.8"><path d="M18 1Q20 18 35 21Q20 23 18 41Q16 24 1 21Q16 18 18 1Z"/></svg>';
const crystal = '<svg viewBox="-17 -17 34 34" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none">' +
  [0,60,120].map(angle=>'<path transform="rotate('+angle+')" d="M0-15V15M-5-11L0-7L5-11M-5 11L0 7L5 11"/>').join('')+'</svg>';
const caps = '<svg viewBox="0 0 200 27" preserveAspectRatio="none"><path d="M1 20Q3 10 14 10Q23 0 39 8Q58 3 72 11Q83 6 99 10Q117-1 135 7Q153 0 168 10Q189 6 199 19Q180 14 171 18Q157 29 147 18Q118 13 101 18Q86 26 75 19Q59 14 31 19Q17 14 1 20Z" fill="#fff" stroke="#9ce3ff" stroke-width="1.6"/></svg>';
const clamp = (n:number,min:number,max:number) => Math.max(min, Math.min(max,n));
const rand = (min:number,max:number) => min+Math.random()*(max-min);

function visible(query:string){
  return [...document.querySelectorAll<HTMLElement | SVGElement>(query)].map(element => ({
    element, box:element.getBoundingClientRect()
  })).filter(({box})=>box.width && box.height && box.right>0 && box.x<innerWidth && box.bottom>0 && box.y<innerHeight);
}

export function play(name:string) {
  const layer = document.createElement('div');
  layer.id = 'flyby';
  layer.dataset.event = name;
  layer.setAttribute('aria-hidden','true');
  layer.inert = true;
  const style = document.createElement('style');
  style.textContent = styles;
  layer.append(style);
  const width = innerWidth, height = innerHeight;
  const motion:Animation[] = [];
  // Markup comes only from the bundled illustrations above.
  function add(className:string,art='',x=0,y=0,size=0){
    const piece = document.createElement('div');
    piece.className = className;
    piece.innerHTML = art;
    Object.assign(piece.style,{left:x+'px',top:y+'px',width:size?size+'px':''});
    layer.append(piece);
    return piece;
  }

  function blackout(){
    const size = Math.min(226,width*.41,height*.44);
    const cat = add('rescuer',lantern+'<span>谁踩到插头啦？</span>',width-size-Math.min(48,width*.04),height-size*.95+2,size);
    cat.querySelector('svg')!.style.overflow='visible';
    return 5900;
  }

  function migration(){
    const size = Math.min(285,width*.41,height*.33);
    const lead = clamp(height*.31,54,255);
    // Swim in formation; the two calves stay behind the parent even on narrow screens.
    for (const [index,scale,delay,alt] of [[0,1,0,0],[1,.49,920,-.38],[2,.64,1670,.53]]) {
      const body = whale.replaceAll('drifter-', 'drifter-'+index+'-');
      const pod = add('swimmer',body,0,lead+alt*size,size*scale);
      pod.style.animationDelay = delay+'ms';
      pod.style.setProperty('--beat', (3.1*scale+.9)+'s');
    }
    for(let i=0;i<23;i++){
      const x = rand(0,width);
      const mote = add('wake-spark',spark,x,lead+rand(-.38,.99)*size,rand(6,17));
      mote.style.animationDelay = (x/width*4600+rand(800,3000))+'ms';
    }
    return 10300;
  }

  function gravity(){
    const icons = visible('.brand img,.tools > a > svg,.tools > button:not(#display-settings) > svg,.home-links svg,.forecast button svg,.section svg,.launchpad span svg,.kicker svg,.browse button svg,.port h2 svg,.caption svg,.row button svg,.shore button svg,.shore-links svg,.sky-pin,.plane,.twinkle');
    const targets = icons.filter(({box})=>box.width<130 && box.y>4).slice(0,22);
    for(const [i,{element,box}] of targets.entries()){
      const lift = Math.min(box.top-3,rand(15,35));
      const tilt = i%2 ? -15 : 18;
      motion.push(element.animate([
        {translate:'0 0',rotate:'0deg'}, {translate:'0 3px',rotate:'0deg',offset:.09},
        {translate:'0 -'+lift+'px',rotate:tilt+'deg',offset:.36},
        {translate:'0 -'+lift*.61+'px',rotate:-tilt+'deg',offset:.55},
        {translate:'0 -'+lift*.88+'px',rotate:tilt*.6+'deg',offset:.73},
        {translate:'0 3px',rotate:'-4deg',offset:.92},{translate:'0 0',rotate:'0deg'}
      ],{duration:3950,delay:i*42,easing:'ease-in-out'}));
      const trail = add('orbit-speck',spark,box.x+box.width*.5-5,box.y+box.height*.6,10);
      trail.style.animationDelay = (i*42+550)+'ms';
    }
    // A few loose stars float up even where the page has very few icons.
    for(let i=0;i<10;i++){
      const dot=add('float-star',spark,rand(8,width-26),rand(height*.24,height*.92),rand(10,23));
      dot.style.animationDelay=rand(0,700)+'ms';
    }
    return 5100;
  }

  function abduction(){
    const hero = visible('.banner.home')[0]?.box;
    const size = Math.min(180,width*.32,height*.32);
    const x = hero ? hero.left+hero.width*.46 : width*.66;
    const y = hero ? Math.max(20,hero.top+hero.height*.13-size*.28) : Math.min(height*.18,150);
    const distance = Math.min(height*.29,200);
    const ship = add('saucer',saucer+'<div class="tractor"><i></i><i></i><i></i></div>',x-size/2,y,size);
    ship.style.setProperty('--distance',distance+'px');
    const top = y+size*.52;
    const loot = add('loot',spark,x-size*.12,top,size*.24);
    // Borrow the yellow star in the page margin. It twinkles back when the ship leaves.
    const source = visible('.margins .twinkle path:first-child')[0];
    const fromX = source ? source.box.left+source.box.width/2-x : 0;
    const fromY = source ? source.box.top+source.box.height/2-top : distance;
    if(source){
      motion.push(source.element.animate([
        {opacity:1},{opacity:0,offset:.09},{opacity:0,offset:.82},{opacity:1}
      ],6700));
    }
    loot.style.setProperty('--from-x',fromX+'px');
    loot.style.setProperty('--from-y',fromY+'px');
    loot.style.setProperty('--distance',distance+'px');
    return 6700;
  }

  function snow(){
    const banks = visible('.banner.home,.chapter,.gateway,.launchpad a,#haven .vista,.row .cover,.categories a,.shore')
      .map(({box})=>box).filter(b=>b.top>15 && b.width>84).slice(0,9);
    // Predetermine landing spots so the snowfall needs no frame loop or layout reads.
    const count = Math.round(clamp(width/20,34,62));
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
    return 9700;
  }

  const scenes:Record<string,()=>number> = {blackout,whales:migration,gravity,ufo:abduction,snow};
  const duration = scenes[name]();
  document.body.append(layer);
  return {duration, remove(){
    layer.remove();
    for(const effect of motion) effect.cancel();
  }};
}
