import {products} from './products';
import {reveal, lowMotion} from './effects';

const shop = document.querySelector<HTMLElement>('#vend')!;
const find = <T extends HTMLElement = HTMLElement>(selector:string) => shop.querySelector<T>(selector)!;
const action = find<HTMLButtonElement>('.vm-action');
const label = find('.vm-action span');
const message = find('.vm-message');
const led = find('.vm-led');
const slot = find<HTMLButtonElement>('.vm-slot');
const tray = find<HTMLButtonElement>('.vm-tray');
const can = find('.vm-tray i');
const knock = find<HTMLButtonElement>('.vm-knock');
const clerk = find<HTMLButtonElement>('.vm-clerk');
const undo = find<HTMLButtonElement>('.vm-undo');
const fx = find('.vm-fx');
const buttons = Array.from(shop.querySelectorAll<HTMLButtonElement>('.vm-good'));
const sound = find<HTMLButtonElement>('.vm-sound');

// A short resonant impact, with different materials for coin, cabinet, and latch.
let audio: AudioContext | undefined;
let ambience: AudioBufferSourceNode | undefined;
let noise: AudioBuffer | undefined;
function soundscape() {
  ambience?.stop();
  ambience=undefined;
  if (!audio || document.hidden || sound.getAttribute('aria-pressed')!=='true') return;
  const rain=shop.dataset.effect==='rain';
  if (!rain && !shop.querySelector('.vm-track:not(:empty):not(.vm-arrived)')) return;
  if(!noise){
    noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  }
  const at=audio.currentTime, source=audio.createBufferSource();
  const filter=audio.createBiquadFilter(), gain=audio.createGain();
  source.buffer=noise;
  source.loop=true;
  filter.type=rain?'bandpass':'lowpass';
  filter.frequency.value=rain?1450:180;
  gain.gain.setValueAtTime(0,at);
  gain.gain.linearRampToValueAtTime(rain ? .064 : .34,at+(rain ? .65 : 2.8));
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(at);
  if(!rain){
    gain.gain.linearRampToValueAtTime(0,at+3.8);
    source.stop(at+3.8);
  }
  ambience=source;
}
document.addEventListener('visibilitychange',soundscape);
window.addEventListener('pagehide',()=>ambience?.stop());
sound.onclick = () => {
  const on = sound.getAttribute('aria-pressed') !== 'true';
  if (on) {
    try {
      audio ??= new AudioContext();
      void audio.resume();
    } catch {
      message.textContent = '这台设备暂时无法播放音效';
      return;
    }
  }
  sound.setAttribute('aria-pressed', String(on));
  soundscape();
  hit(1300, .12);
};
function hit(hz:number, duration=.1, delay=0) {
  if (!audio || sound.getAttribute('aria-pressed') !== 'true') return;
  const at = audio.currentTime + delay;
  const source = audio.createOscillator(), gain = audio.createGain();
  source.type = hz > 500 ? 'sine' : 'triangle';
  source.frequency.setValueAtTime(hz, at);
  source.frequency.exponentialRampToValueAtTime(hz > 500 ? hz * .95 : hz * .35, at + duration);
  gain.gain.setValueAtTime(hz > 500 ? .055 : .16, at);
  gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
  source.connect(gain).connect(audio.destination);
  source.start(at);
  source.stop(at + duration);
}

let chosen = 0, taps = 0, sales = 0;
let tipTimer:number;
let nextJam = 2 + Math.floor(Math.random() * 4);
let stop: (() => void) | undefined;
type Phase = 'idle'|'paying'|'ready'|'sending'|'jam'|'drop'|'delivered'|'opening'|'active';
function show(phase:Phase, display:string, cta:string, hint:string) {
  clearTimeout(tipTimer);
  shop.classList.remove('vm-tip');
  shop.dataset.phase = phase;
  led.textContent = display;
  label.textContent = cta;
  message.textContent = hint;
  undo.hidden = phase !== 'active';
  knock.hidden = phase !== 'jam';
  tray.disabled = phase !== 'delivered';
  slot.disabled = phase !== 'idle' && phase !== 'active';
  action.setAttribute('aria-disabled', String(['paying','sending','drop','opening'].includes(phase)));
  find('.vm-action i').dataset.art = ['idle','paying','ready','active'].includes(phase) ? '7' : String(chosen);
  buttons.forEach(btn => btn.disabled = !['idle','ready','active'].includes(phase));
}
function clear() {
  stop?.();
  stop = undefined;
  fx.replaceChildren();
  delete shop.dataset.effect;
  soundscape();
  show('idle','请投币','投一枚星币','星币免费，想玩几次都行');
}
function focus(el:HTMLElement) {
  el.focus({preventScroll:true});
  const box = el.getBoundingClientRect();
  if (box.bottom > innerHeight || box.top < 0) el.scrollIntoView({block:'center'});
}
function animate(node:HTMLElement, frames:Keyframe[], duration:number, easing='linear'){
  if (lowMotion()) return Promise.resolve();
  return node.animate(frames,{duration,easing}).finished.catch(()=>{});
}
function sprite(art:number, size:number) {
  const el = document.createElement('i');
  el.dataset.art = String(art);
  el.className = 'vm-item vm-flight';
  el.style.width = size+'px';
  fx.append(el);
  return el;
}
function middle(el:HTMLElement) {
  const box = el.getBoundingClientRect();
  return {x:box.x+box.width/2,y:box.y+box.height/2};
}
function pos(x:number,y:number,extra='') {
  return 'translate('+x+'px,'+y+'px) translate(-50%,-50%) '+extra;
}
async function insert(keyboard:boolean) {
  clear();
  find('.vm-clerk b').hidden = true;
  show('paying','验币中','投币中…','叮！星币到账');
  hit(2100,.18);
  const coin = sprite(7,54);
  const a = middle(find('.vm-action i')), b = middle(slot);
  await animate(coin,[
    {transform:pos(a.x,a.y)},
    {transform:pos((a.x+b.x)/2,Math.min(a.y,b.y)-85,'rotateY(360deg) rotate(-20deg) scale(1.3)'),offset:.46},
    {transform:pos(b.x,b.y,'rotateY(720deg) rotateX(60deg)'),offset:.85},
    {transform:pos(b.x,b.y,'rotateY(720deg) rotateX(90deg) scale(.5)')}
  ],630,'ease-in-out');
  coin.remove();
  hit(1730,.21);
  hit(290,.11,.06);
  show('ready','请选择','帮我随机选','点亮起的商品按钮，挑一件吧');
  if (keyboard) focus(buttons[0]);
}

async function select(index:number, keyboard:boolean) {
  if (shop.dataset.phase !== 'ready') {
    clearTimeout(tipTimer);
    shop.classList.add('vm-tip');
    message.textContent = products[index].name + ' · 先投一枚星币吧';
    tipTimer=window.setTimeout(()=>shop.classList.remove('vm-tip'),3000);
    void animate(action,[{translate:'0'},{translate:'0 -6px'},{translate:'0'}],280);
    return;
  }
  chosen = index;
  can.dataset.art = String(index);
  const button = buttons[index];
  const item = button.querySelector<HTMLElement>('i')!;
  show('sending','出货中','出货中…',products[index].name + ' 正在穿过传送带');
  hit(220);
  button.classList.add('vm-picked');
  await animate(item,[{transform:'none'},{transform:'translateY(-8%) rotate(10deg)'},{transform:'translateY(38%) scale(.45)',opacity:0}],300,'ease-in');
  button.classList.remove('vm-picked');
  const from = middle(item), to = middle(tray);
  const moving = sprite(index, item.offsetWidth);
  await animate(moving,[
    {transform:pos(from.x,from.y,'scale(.6)'),opacity:.2},
    {transform:pos(from.x,from.y+28,'rotate(35deg)'),opacity:1,offset:.25},
    {transform:pos(to.x,to.y-40,'rotate(90deg) scale(.85)')}
  ],380,'cubic-bezier(.35,0,.8,.5)');
  moving.remove();
  sales++;
  if (sales === nextJam) {
    nextJam += 4 + Math.floor(Math.random()*4);
    taps = 0;
    hit(90,.3);
    show('jam','卡住啦','拍两下机身','咔哒…别急，拍两下就好');
    knock.querySelector('span')!.textContent = '拍两下机身';
    if (keyboard) focus(knock);
    return;
  }
  await dispense(keyboard);
}
function tap(keyboard:boolean) {
  hit(140,.17);
  const sign = ++taps===1 ? 1 : -1;
  void animate(find('.vm-world'),[0,1,-.7,.3,0].map(t=>({transform:'scale(1.02) translateX('+sign*t*.6+'%)'})),240);
  if (taps===1) {
    led.textContent = '再拍一下';
    label.textContent = '再拍一下';
    knock.querySelector('span')!.textContent = '再拍一下';
    message.textContent = '松动了，再来一下！';
  } else void dispense(keyboard);
}
async function dispense(keyboard:boolean) {
  show('drop','出货中','出货中…','听见了吗？');
  hit(160,.17);
  await animate(can,[
    {transform:'translateY(-115%) rotate(49deg)',easing:'ease-in'},
    {transform:'translateY(4%) rotate(97deg)',offset:.5,easing:'ease-out'},
    {transform:'translateY(-19%) rotate(83deg)',offset:.72,easing:'ease-in'},
    {transform:'rotate(90deg)'}
  ],360);
  hit(240,.12);
  show('delivered','请取货','取出并打开','「'+products[chosen].name+'」掉进了取物口');
  if (keyboard) focus(tray);
}

async function openPackage(keyboard:boolean) {
  const {id,name,hint} = products[chosen];
  const start = middle(can);
  show('opening','正在拆封','拆封中…',name);
  const width = Math.min(innerWidth*.5, innerHeight*.34, 235);
  const pack = sprite(chosen,width);
  const x = innerWidth/2, y = innerHeight*.47;
  fx.classList.add('vm-opening');
  pack.style.transform = pos(x,y);
  await animate(pack,[
    {transform:pos(start.x,start.y,'rotate(90deg) scale('+can.offsetWidth/width+')')},
    {transform:pos(x,y,'rotate(-12deg) scale(1.08)'),offset:.62},
    {transform:pos(x,y,'rotate(6deg)'),offset:.79},
    {transform:pos(x,y)}
  ],500,'ease-out');
  hit(360,.18);
  hit(980,.06,.04);
  const cut = chosen===4 ? 31 : chosen===3 ? 24 : 15;
  const lid = sprite(chosen,width);
  lid.style.clipPath = 'inset(0 0 '+(100-cut)+'% 0)';
  pack.style.clipPath = 'inset('+cut+'% 0 0 0)';
  void animate(lid,[{transform:pos(x,y)},{transform:pos(x+width*.76,y-width*.6,'rotate(120deg)'),opacity:0}],430,'ease-out');
  if (!lowMotion()) {
    for(let i=0;i<24;i++){
      const bubble = document.createElement('i');
      bubble.className = 'vm-spark';
      fx.append(bubble);
      const a = Math.PI*2*i/24, r=width*(.5+Math.random()*.75);
      void animate(bubble,[
        {transform:pos(x,y-width*.3)},
        {transform:pos(x+Math.cos(a)*r,y-width*.3+Math.sin(a)*r,'rotate(210deg) scale(.2)'),opacity:0}
      ],420,'ease-out');
    }
  }
  await animate(pack,[{transform:pos(x,y)},{transform:pos(x,y+16,'rotate(9deg)'),offset:.5},{transform:pos(x,y+30,'scale(1.15)'),opacity:0}],440);
  fx.replaceChildren();
  fx.classList.remove('vm-opening');
  show('active',name,'再投一枚',hint);
  find('.vm-leftover').dataset.art=String(chosen);
  stop = reveal(shop,fx,id,message,hit);
  soundscape();
  if (keyboard) focus(action);
}
action.onclick = e => {
  const keyboard = e.detail===0;
  switch(shop.dataset.phase){
    case 'idle': case 'active': void insert(keyboard); break;
    case 'ready': void select(Math.floor(Math.random()*products.length), keyboard); break;
    case 'jam': tap(keyboard); break;
    case 'delivered': void openPackage(keyboard); break;
  }
};
slot.onclick = e => void insert(e.detail===0);
buttons.forEach((button,i)=> button.onclick = e => void select(i,e.detail===0));
tray.onclick = e => void openPackage(e.detail===0);
knock.onclick = e => tap(e.detail===0);
undo.onclick = () => { clear(); focus(action); };
document.addEventListener('keydown',e=>{
  if (e.key==='Escape' && stop && !document.querySelector('dialog[open],#choices:not([hidden]),[aria-controls="nav"][aria-expanded=true]')) undo.click();
});
let sleepyTimer:number, pets=0;
clerk.onclick = () => {
  const note = find('.vm-clerk b');
  const lines = ['喵…星币随便拿。','我没睡，我在值班。','罐头？哪儿有罐头？','呼噜呼噜…'];
  note.textContent = shop.dataset.effect==='rain' ? '伞下还能挤一个你。' : lines[pets++%lines.length];
  note.hidden = false;
  clearTimeout(sleepyTimer);
  sleepyTimer = window.setTimeout(()=>note.hidden=true,2200);
};
