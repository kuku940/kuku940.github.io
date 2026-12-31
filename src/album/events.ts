// No photo, text or record key crosses the channel. A signal only asks
// another open album to check its own catalogue after a successful commit.
let channel:BroadcastChannel|undefined;
function connect(){
  try{
    return channel??=new BroadcastChannel('bubu-park-album');
  }catch{return undefined}
}
export function changed(){
  try{connect()?.postMessage('refresh')}catch{}
}
export function listen(refresh:()=>void){
  function subscribe(){
    const bus=connect();
    if(bus)bus.onmessage=e=>{
      if(e.data==='refresh'&&!document.hidden)refresh();
    };
  }
  subscribe();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  window.addEventListener('pageshow',e=>{
    if(e.persisted){subscribe();refresh()}
  });
}
window.addEventListener('pagehide',()=>{channel?.close();channel=undefined});
