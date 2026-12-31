import {drawer,type Fish} from './drawer';
import type {Costume} from './gl';
import type {stage} from './stage';
import type {workshop} from './workshop';

type Tank=ReturnType<typeof stage>;
export function painting(tank:Tank,announce:(text:string)=>void,together:()=>void){
  const button=document.getElementById('brush')!;
  const loading=drawer();
  let room:ReturnType<typeof workshop>|undefined;
  let changes:BroadcastChannel|undefined;
  let visuals=new Map<string,Costume>();
  let generation=0,pending=false;
  async function stock(fish?:Fish){
    const stamp=++generation;
    const box=await loading;
    if(!fish&&box.list.length===visuals.size&&box.list.every(f=>visuals.has(f.revision)))return;
    const make=box.list.length?(await import('./paint')).costume:null;
    if(stamp!==generation)return;
    const next=new Map<string,Costume>();
    for(const {work,revision} of box.list)next.set(revision,visuals.get(revision)??make!(work));
    const index=fish?box.list.findIndex(f=>f.revision===fish.revision):-1;
    visuals=next;
    tank.clock.stock(Array.from(next.values()),index);
    tank.action();
  }
  async function receive(){
    const box=await loading;
    if(box.temporary)return;
    if(room?.busy){pending=true;return}
    try{
      await box.update();
      room?.updated();
      // Keep the scene current behind a frozen print. The next uncover
      // draws the new school without re-rendering the captured photo.
      await stock();
    }catch{/* Keep the last usable list while another tab holds the database. */}
  }
  function changed(){
    try{changes?.postMessage('update')}catch{}
  }
  async function leave(fish?:Fish,pose=false){
    try{
      if(pending){pending=false;await receive()}
      await stock(fish);
      const box=await loading;
      if(fish){
        const title=Array.from(fish.work.name).slice(0,8).join('');
        announce(box.temporary?'这条小鱼只在本页停留':title+' 游过来啦');
        tank.expire();
      }
    }catch{announce('暂时没能显示小鱼，请重新打开画室')}
    finally{
      tank.cover(false);
      button.focus({preventScroll:true});
      if(location.hash==='#paint')history.replaceState(history.state,'',location.pathname+location.search);
      if(pose)together();
    }
  }
  async function open(){
    if(tank.failed||tank.covered)return;
    tank.cover(true);
    try{
      if(!room){
        const [box,{workshop}]=await Promise.all([loading,import('./workshop')]);
        room=workshop(box,{returnToWater:leave,changed});
      }
      room.open();
    }catch{
      tank.cover(false);
      announce('画室暂时打不开，稍后再试');
    }
  }
  try{
    changes=new BroadcastChannel('bubu-reef');
    changes.onmessage=()=>void receive();
  }catch{}
  addEventListener('pageshow',e=>{if(e.persisted)void receive()});
  addEventListener('hashchange',()=>{if(location.hash==='#paint')void open()});
  button.addEventListener('click',open);
  void stock().catch(()=>announce('小鱼还没游回来，试试打开画室'));
  if(location.hash==='#paint')void open();
  return open;
}
