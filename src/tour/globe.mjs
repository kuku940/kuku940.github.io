import {miniature,gold,brass,ivory,navy,bulb} from './isles.mjs';
import {turn,light} from './model.mjs';
import {fir,star} from './props.mjs';

const vermilion=0xdd4237,ice=0xb8f5ff;

function rotor(m){
  for(let i=0;i<4;i++)m.local(0,0,0,[0,0,i*turn/4],()=>{
    m.box(brass,0,.293,0,.034,.611,.031);
    m.box(ivory,.074,.402,0,.161,.401,.023);
    m.box(vermilion,.074,.559,.016,.158,.074,.018);
    m.box(0x239bb1,.074,.225,.016,.158,.046,.018);
  });
  m.ball(gold,0,0,.012,.109,.109,.074);
  m.ball(navy,0,0,.081,.052,.052,.034);
}

// Keep each flake on a vertical chord within the glass. Dissolve at
// both tips so wrapping never causes a flash through the windmill.
export function snow(t,emit,density){
  const count=density<74?42:148;
  for(let i=0;i<count;i++){
    const r=.896*Math.sqrt((i*.61803398875)%1);
    const a=i*2.546+.131*Math.sin(t*.763+i);
    const span=Math.sqrt(.95**2-r*r);
    const floor=Math.min(.644,span);
    const u=(i*.33517+t*(.114+(i%9)*.009))%1;
    const light=.85*Math.min(1,u*8,(1-u)*8);
    emit(r*Math.cos(a),1.212+span-u*(span+floor),r*Math.sin(a),.052+.024*(i%4),0xf0ffff,light);
  }
}

export function globe(){
  const {m,move,finish}=miniature(0x7465af);
  const {drum,ball,hoop,box,local}=m;
  drum(navy,0,.205,0,1.115,.41,.941,48);
  for(const [r,y] of [[1.108,.044],[1.057,.187],[.99,.324],[.93,.45]])hoop(gold,0,y,0,r,.043,44);
  for(let i=0;i<18;i++)local(0,0,0,[i*turn/18],()=>{
    star(m,0,.26,1.03,.059,i%3?bulb:light(ice));
  });
  drum(0x317295,0,.417,0,.915,.135,.85,42);
  ball(0xeaf9ff,0,.443,0,.872,.146,.872,32);
  const x=.068,z=-.102;
  drum(0x77b7c9,x,.943,z,.349,.931,.244,22);
  drum(vermilion,x,1.563,z,.371,.38,.024,14);
  hoop(gold,x,1.389,z,.351,.029);
  ball(bulb,x,1.761,z,.068);
  box(navy,x,.746,.225,.172,.324,.066);
  box(bulb,x,.809,.268,.114,.147,.026);
  for(let i=1;i<8;i++)local(x,1.123,z,[i*turn/8],()=>{
    box(navy,0,0,.273,.135,.179,.041);
    box(bulb,0,0,.301,.092,.127,.032);
  });
  local(0,.487,0,[],()=>{
    fir(m,-.549,-.24,.965);
    fir(m,.652,-.093,.752);
    fir(m,.477,-.418,.925);
    fir(m,-.528,.234,.396);
  });
  move(rotor,t=>({pos:[x,1.371,.301],angles:[0,0,.731+t*.79]}));
  move(p=>p.ball(ice,0,0,0,1.033,1.033,1.033,64),()=>({pos:[0,1.212,0]}),true);
  return finish(snow);
}
