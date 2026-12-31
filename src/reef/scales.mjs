import {hull} from './fish.mjs';

// The editor and both sides of the swimming body share a plate, with
// the nose facing right. Keep strokes in plate coordinates through resize.
export const sheet={w:960,h:576,unit:600,x:552,y:288};
export const brushes=['画笔','星星','爱心','泡泡','橡皮'];
export const paints=['#fff7d8','#ffe242','#ff7626','#ff3d68','#b44cfa','#313bda',
  '#191548','#095c93','#16dcde','#67ee90'];
export const coats=[
  ['珊瑚橙','#e75733','#ffd170'],['薄荷青','#067e96','#85ffca'],
  ['莓果粉','#c13179','#ffa8cd'],['星空蓝','#183790','#4cd4ff'],
  ['葡萄紫','#4f1eaa','#cb8ffa'],['珍珠白','#90b3d5','#fffbea']
];
export const quota={strokes:48,points:1280,name:16};
export function texture(z,y){
  return [Math.round(sheet.x+z*sheet.unit),Math.round(sheet.y-y*sheet.unit)];
}
export const outline=Array.from({length:18},(_,i)=>{
  const [,y,z]=hull(i/17,0,1);
  return texture(z,y);
});
export function onBody(x,y,pad=0){
  if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  const dy=Math.abs(y-sheet.y);
  if(x<outline[0][0]-pad||x>outline.at(-1)[0]+pad)return false;
  for(let i=1;i<outline.length;i++){
    const [l,h]=outline[i-1],[r,k]=outline[i];
    if(x>r+pad||x<l-pad)continue;
    const t=Math.max(0,Math.min(1,(x-l)/(r-l)));
    if(dy<=sheet.y-(h+(k-h)*t)+pad)return true;
  }
  return false;
}
export const cost=work=>work.strokes.reduce((n,s)=>n+s.points.length/2,0);
const code=(k,length)=>Number.isInteger(k)&&k>=0&&k<length;
export function validDesign(work){
  if(!work||typeof work!=='object'||Array.isArray(work)||!code(work.coat,coats.length)||
      typeof work.name!=='string'||work.name.length>quota.name||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(work.name)||
      !Array.isArray(work.strokes)||work.strokes.length>quota.strokes)return false;
  let total=0;
  for(const s of work.strokes){
    if(!s||!code(s.ink,paints.length)||!code(s.tool,brushes.length)||!code(s.size,3))return false;
    const p=s.points;
    if(!Array.isArray(p)||p.length<2||p.length%2||((s.tool>0&&s.tool<4)&&p.length!==2))return false;
    if((total+=p.length/2)>quota.points)return false;
    for(let i=0;i<p.length;i+=2){
      if(!code(p[i],sheet.w+1)||!code(p[i+1],sheet.h+1))return false;
    }
  }
  return true;
}
