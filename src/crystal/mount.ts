import {centered,theatre} from './theatre';

export function mount(canvas:HTMLCanvasElement,shelf:HTMLElement){
  const bounds=canvas.getBoundingClientRect();
  const {width:w,height:h}=bounds;
  if(!w||!h)throw Error('empty stage');
  const size=shelf.getBoundingClientRect();
  const {x,y,s}=centered(size.width,size.height);
  const ratio=Math.min(devicePixelRatio||1,2.5,3072/w,3072/h,Math.sqrt(2090000/(w*h)));
  canvas.width=Math.round(w*ratio);
  canvas.height=Math.round(h*ratio);
  const c=canvas.getContext('2d',{alpha:false});
  if(!c)throw Error('no canvas');
  const paint=theatre(c,{x:(x+size.x-bounds.x)*ratio,y:(y+size.y-bounds.y)*ratio,s:s*ratio});
  return {paint,span:Math.max(120,s*354)};
}
