const tau=2*Math.PI;
const wrap=(value,span)=>((value%span)+span)%span;
export function handAngles({hour,minute,second,millis}){
  const seconds=second+millis/1000;
  const minutes=minute+seconds/60;
  return {hour:(hour%12+minutes/60)*tau/12,minute:minutes*tau/60,second:seconds*tau/60};
}

// Coordinates are relative to the spindle, in CSS pixels. A turn is twelve
// hours. Keep the fractional angle so slow drags don't lose whole minutes.
export function dial(){
  let start=0,total=0,hand=null;
  const minutes=()=>wrap(Math.round(start+total*720/tau),1440);
  function grab(x,y,radius,time){
    if(hand||radius<=0||!Number.isFinite(x+y+radius+time)||Math.hypot(x,y)>radius)return false;
    total=0;start=time;
    const hub=Math.max(9,radius*.2);
    hand={x,y,px:x,py:y,hub,center:Math.hypot(x,y)<hub,turned:false};
    return true;
  }
  function drag(x,y){
    if(!hand||!Number.isFinite(x+y))return;
    const {px,py,hub}=hand;
    if(!hand.turned&&Math.hypot(x-hand.x,y-hand.y)<5)return;
    hand.turned=true;
    hand.px=x;hand.py=y;
    if(Math.hypot(px,py)<hub||Math.hypot(x,y)<hub)return;
    const cross=px*y-py*x;
    const dot=px*x+py*y;
    // A dropped pointer sample can bridge the entire centre. Ignore that
    // chord instead of interpreting it as half a turn.
    if(dot<0&&Math.abs(cross)<hub*Math.hypot(x-px,y-py))return;
    total+=Math.atan2(cross,dot);
  }
  function drop(x,y){
    if(!hand)return {action:'none'};
    drag(x,y);
    const {turned,center}=hand;
    hand=null;
    if(turned)return {action:'turn'};
    if(center)return {action:'ring'};
    const hour=wrap(Math.round(Math.atan2(x,-y)*12/tau),12);
    start=Math.floor(start/720)*720+hour*60;
    return {action:'hour'};
  }
  function cancel(){
    hand=null;total=0;
  }
  return {grab,drag,drop,cancel,
    get active(){return !!hand},
    get moved(){return !!hand?.turned},
    get minutes(){return minutes()}
  };
}
