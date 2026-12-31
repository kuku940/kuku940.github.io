import {mix,fade,starAngle} from './time.mjs';

export function format(w,h){
  const blend=fade(.74,1.41,w/h);
  const m=(tall,wide)=>mix(tall,wide,blend);
  const unit=Math.min(w,h);
  const x=w*m(.5,.6),y=h*m(.364,.445);
  const radius=Math.min(w*.391,h*.362);
  const seed=[x,h*m(.447,.438)];
  return {w,h,unit,blend,m,x,y,radius,seed};
}

export function frame(box,u){
  const {w,h,x,y,m,radius:r,unit,seed}=box;
  const turn=fade(.125,.392,u);
  const river=fade(.224,.421,u)*(1-fade(.71,.961,u));
  const vanish=fade(.765,.994,u);
  const scatter=fade(.02,.32,u);
  const a=starAngle(u)-m(.268,0);
  const hand=[w*m(.232,.363),h*m(.572,.663)];
  const star=[x+Math.cos(a)*r*1.032,y+Math.sin(a)*r*1.032];
  const target=[w*m(.562,.437),h*m(.639,.57)];
  const rise=fade(.196,.446,u);
  const fall=fade(.684,.98,u);
  for(let i=0;i<2;i++){
    star[i]=mix(mix(star[i],target[i],rise),seed[i],fall);
    hand[i]=mix(mix(hand[i],[w*m(.739,.327),h*m(.718,.786)][i],rise),
      [w*m(.275,.319),h*m(.703,.659)][i],fall);
  }
  const scale=unit*m(.248,.295)*(1-.453*rise+.286*fall);
  const ring={
    x:mix(x,w*m(.514,.6),turn),y:mix(y,h*m(.142,.162),turn),
    width:mix(r,Math.min(w*.413,h*.588),turn),
    height:mix(r,m(Math.min(w*.078,h*.056),h*.088),turn),
    roll:mix(-.314,-.141,turn)
  };
  return {turn,river,vanish,scatter,star,hand,scale,ring,u};
}

// Witnesses in the current, from the faintest traveller to the nearest.
// Using time rather than an accumulating velocity makes the scene reversible.
export function pod(box,u){
  const {w,h,m}=box;
  const step=u-.551;
  const dancers=[
    [.112,.261,.164,.46,.21],[.91,Math.max(.348,.51-.137*w/h),.14,.52,.27],
    [.877,.566,.216,.63,.31],[.411,.225,.214,.56,.42],
    [.191,.348,.346,.554,.54],[.498,.506,1.134,.735,1]
  ];
  return dancers.map(([x,y,width,angle,depth],id)=>{
    const wideX=[.219,.853,.855,.516,.293,.564][id],wideY=[.324,.349,.621,.298,.487,.535][id];
    const stride=step*(1+depth*.683);
    const size=Math.min(w*.962,h*.849)*width;
    return {
      id,depth,
      x:w*(m(x,wideX)+stride*.429),
      y:h*(m(y,wideY)-stride*.804)+size*.034*Math.sin(step*29+id),
      width:size,angle:m(angle,angle-.149)+.03*Math.sin(id+step*28),
      beat:step*37+id*1.267
    };
  });
}

export function whaleAt(box,u,x,y){
  if(frame(box,u).river<.27)return -1;
  const whales=pod(box,u);
  let pick=-1,best=1;
  for(let i=whales.length-1;i>=0;i--){
    const a=whales[i],c=Math.cos(a.angle),s=Math.sin(a.angle);
    const dx=x-a.x,dy=y-a.y;
    const along=(dx*c-dy*s)/a.width,across=(dx*s+dy*c)/a.width;
    const d=Math.hypot(along/Math.max(.52,21/a.width),across/Math.max(.151,21/a.width));
    if(d<best){pick=i;best=d}
  }
  return pick;
}

export function pen(box,x,y){
  const radius=.424*box.unit;
  return [Math.max(-3,Math.min(3,(x-box.seed[0])/radius)),
    Math.max(-3,Math.min(3,(y-box.seed[1])/radius))];
}
