import {cost,onBody,quota,sheet,validDesign} from './scales.mjs';

// Keep the first and last points and any turn that changes the painted
// contour. A long swipe on a high-rate stylus must still fit in a draft.
function reduce(p,limit){
  const keep=new Uint8Array(p.length/2);
  keep[0]=keep[keep.length-1]=1;
  const todo=[[0,p.length-2]];
  while(todo.length){
    const [a,b]=todo.pop();
    const x=p[a],y=p[a+1],dx=p[b]-x,dy=p[b+1]-y,length=dx*dx+dy*dy;
    let worst=limit*limit,pivot=0;
    for(let i=a+2;i<b;i+=2){
      const u=p[i]-x,v=p[i+1]-y;
      const t=length?Math.min(1,Math.max(0,(u*dx+v*dy)/length)):0;
      const d=(u-dx*t)**2+(v-dy*t)**2;
      if(d>worst){worst=d;pivot=i}
    }
    if(pivot){
      keep[pivot/2]=1;todo.push([a,pivot],[pivot,b]);
    }
  }
  // The brush uses quadratic midpoints. Preserve the samples beside a
  // sharp corner so lifting the pen cannot turn a zigzag into a wave.
  const pivots=[];
  for(let i=0;i<keep.length;i++)if(keep[i])pivots.push(i);
  for(let k=1;k<pivots.length-1;k++){
    const prev=pivots[k-1],i=pivots[k],j=pivots[k+1];
    const x=p[2*i],y=p[2*i+1];
    const a=x-p[2*prev],b=y-p[2*prev+1],c=p[2*j]-x,d=p[2*j+1]-y;
    if(a*c+b*d<.86*Math.hypot(a,b)*Math.hypot(c,d)){
      keep[i-1]=1;keep[i+1]=1;
    }
  }
  return p.filter((_,i)=>keep[i>>1]);
}
function intersects(points,pad){
  for(let i=0;i<points.length;i+=2){
    const x=points[i],y=points[i+1];
    if(onBody(x,y,pad))return true;
    if(!i)continue;
    const dx=points[i-2]-x,dy=points[i-1]-y;
    const steps=Math.ceil(Math.hypot(dx,dy)/10);
    for(let j=1;j<steps;j++)if(onBody(x+dx*j/steps,y+dy*j/steps,pad))return true;
  }
  return false;
}

export function trace(tool,ink,size){
  const points=[];
  const stamp=tool>0&&tool<4;
  function add(u,v,final=false){
    if(!Number.isFinite(u)||!Number.isFinite(v))return;
    const x=Math.round(Math.min(sheet.w,Math.max(0,u)));
    const y=Math.round(Math.min(sheet.h,Math.max(0,v)));
    if(stamp){points.splice(0,2,x,y);return}
    const n=points.length;
    if(n&&Math.hypot(x-points[n-2],y-points[n-1])<(final?1:3))return;
    if(n>=2048){
      // Bound the work of a single input event even on pathological paths.
      const sparse=points.filter((_,i)=>i%4<2||i>=n-2);
      points.splice(0,n,...sparse);
    }
    points.push(x,y);
  }
  function finish(){
    if(!points.length)return;
    const path=points.length>4?reduce(points,.95):points;
    if(!intersects(path,(stamp?[16,32,46]:[3,8,16])[size]))return;
    return {tool,ink,size,points:path.slice()};
  }
  return {add,finish,mark:{tool,ink,size,points}};
}

// History shares unchanged marks between edits. Selecting a sample or
// clearing the drawing is a single reversible step.
export function draft(initial){
  let cursor=0;
  const history=[initial];
  const get=()=>history[cursor];
  function set(work){
    if(!validDesign(work))return false;
    history.splice(++cursor,history.length,work);
    if(cursor>64){history.shift();cursor--}
    return true;
  }
  function add(mark){
    const work=get();
    return set({...work,strokes:[...work.strokes,mark]});
  }
  return {get,set,add,
    undo(){if(cursor>0)cursor--},
    redo(){if(cursor+1<history.length)cursor++},
    get canUndo(){return cursor>0},get canRedo(){return cursor+1<history.length},
    get full(){return get().strokes.length>=quota.strokes||cost(get())>=quota.points}
  };
}
