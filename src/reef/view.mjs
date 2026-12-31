// Right-handed world with Y up. The eye looks down -Z through a fixed
// window at Z=0. A small off-axis shift reveals depth without moving
// a point already touching the front plane of the display.
export const distance=7.5;
export function windowAt(width,height,pan=0,lift=0){
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
  const aspect=width/height;
  const hy=Math.max(2.55,Math.min(4.4,3.15/Math.pow(aspect,.27)));
  const hx=hy*aspect;
  return {width,height,hx,hy,px:Math.max(-1,Math.min(1,pan))*Math.min(1.65,.377*hx),
    py:Math.max(-1,Math.min(1,lift))*.79,d:distance};
}

export function onGlass(view,point){
  const {x,y,z}=point;
  if(!(z<view.d))return null;
  const k=view.d/(view.d-z);
  return {x:(1+(x-view.px*z/view.d)*k/view.hx)*view.width*.5,
    y:(1-(y-view.py*z/view.d)*k/view.hy)*view.height*.5,
    scale:k*view.height/(2*view.hy)};
}

export function atDepth(view,x,y,z){
  const t=z/view.d;
  return {x:(2*x/view.width-1)*view.hx*(1-t)+view.px*t,
    y:(1-2*y/view.height)*view.hy*(1-t)+view.py*t,z};
}

// Keep the drawing buffer independent of CSS coordinates and cap both
// the device scale and the total fragment count on high-density screens.
export function surface(w,h,dpr,light=false){
  const ratio=Math.min(Math.max(.5,dpr||1),light?1.4:2.5,4096/Math.max(w,h),
    Math.sqrt((light?782000:2100000)/(w*h)));
  return {width:Math.max(1,Math.floor(w*ratio)),height:Math.max(1,Math.floor(h*ratio))};
}

// Keep the angle of view from the shutter press. The separate limit
// also bounds allocations for extreme ultrawide and square windows.
export function exposure(view){
  const {width:w,height:h}=view;
  const scale=Math.min(2160/Math.max(w,h),Math.sqrt(2700000/(w*h)));
  return {width:Math.max(1,Math.floor(w*scale)),height:Math.max(1,Math.floor(h*scale))};
}
