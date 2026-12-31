import {neighbor,stops,wrap} from './stops.mjs';
import {nearest,wrapTurn} from './ride.mjs';

const headings=[.12,.223,-.21,0,.142,-.15,.121,-.17,-.184];
const valid=(n,lo,hi)=>typeof n==='number'&&Number.isFinite(n)&&n>=lo&&n<=hi;

// State is local to this history entry. A link with a station name alone
// opens its regular close-up. A return also restores the visitor's angle.
export function journey(quiet,initial=-1,saved){
  let selected=-1,mode='map',heading=0,time=0,position=.058,remaining=0;
  let paused=quiet,afterRide=quiet;
  let ready=valid(saved?.position,0,1)&&saved.selected===initial;
  function arrange(track){
    if(ready)return;
    // On the first frame the train sits between the two nearest islands.
    position=(track.marks[1]*.5+.746)/track.length;
    ready=true;
  }
  function leave(){
    if(mode==='ride')paused=afterRide;
    remaining=0;
  }
  function choose(i){
    if(!Number.isInteger(i)||!stops[i])return;
    leave();
    selected=i;mode='stop';heading=headings[i];
  }
  function home(){
    leave();
    mode='map';selected=-1;heading=0;
  }
  if(initial!==-1)choose(initial);
  if(saved?.selected===selected){
    if(valid(saved.position,0,1))position=saved.position;
    if(valid(saved.time,0,1e6))time=saved.time;
    if(selected!==-1&&valid(saved.heading,-Math.PI,Math.PI))heading=saved.heading;
  }
  function board(map){
    if(mode==='ride')return;
    afterRide=paused;paused=false;
    remaining=1;mode='ride';selected=nearest(map.track,position*map.track.length);
  }
  function advance(dt,map){
    if(paused||!(dt>0))return false;
    const delta=Math.min(dt,.096);
    time+=delta;
    const step=delta*1.5/map.track.length;
    if(mode!=='ride'){
      position=wrapTurn(position+step);
      return false;
    }
    position=wrapTurn(position+Math.min(step,remaining));
    remaining-=step;
    if(remaining<=1e-8){home();return true}
    const next=nearest(map.track,position*map.track.length);
    if(selected===next)return false;
    selected=next;
    return true;
  }
  function pause(value){
    paused=!!value;
    if(mode!=='ride')afterRide=paused;
  }
  function turn(angle){
    if(mode!=='stop'||!Number.isFinite(angle))return;
    heading=Math.atan2(Math.sin(angle),Math.cos(angle));
  }
  function step(direction){
    const i=selected<0?8:selected;
    choose(typeof direction==='string'?neighbor(i,direction):wrap(i+direction));
  }
  return {
    get paused(){return paused},get selected(){return selected},get heading(){return heading},
    get mode(){return mode},get position(){return position},get time(){return time},
    get fragment(){return selected===-1?'':'#'+stops[selected].key},
    snapshot:()=>({selected,position,time,heading}),
    arrange,advance,step,turn,choose,home,pause,board
  };
}
