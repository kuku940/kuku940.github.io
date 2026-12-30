// All measurements live in the sky chart, independent of orientation and DPR.
export const field={x:176,y:116};
export const limits={points:72,lines:16,samples:768};
const clamp=(x,r)=>Math.max(-r,Math.min(r,Math.round(x)));
const squared=(x,y)=>x*x+y*y;
const dist=(a,b)=>squared(a[0]-b[0],a[1]-b[1]);

export function sample(points,x,y){
  if(!Number.isFinite(x)||!Number.isFinite(y))return;
  const p=[clamp(x,field.x),clamp(y,field.y)];
  if(points.length&&dist(points.at(-1),p)<4)return;
  // A long pointer drag must never make preview time grow without bound.
  if(points.length===limits.samples){
    let keep=1;
    for(let i=2;i<points.length;i+=2)points[keep++]=points[i];
    points.length=keep;
  }
  points.push(p);
}

function nearby(p,lines){
  let best=10*10,target=p;
  for(const line of lines)for(const knot of line){
    const d=dist(knot,p);
    if(d<=best){best=d;target=knot}
  }
  return target;
}

// Locate the strongest bend in a section of a stroke. Project onto a finite
// segment, so doubling back and returning to the start are both meaningful.
function bend(points,a,b){
  const [x,y]=points[a],dx=points[b][0]-x,dy=points[b][1]-y;
  const den=squared(dx,dy)||1;
  let at=a,error=0;
  for(let i=a+1;i<b;i++){
    const px=points[i][0]-x,py=points[i][1]-y;
    const u=Math.min(1,Math.max(0,(px*dx+py*dy)/den));
    const d=squared(px-u*dx,py-u*dy);
    if(d>error){at=i;error=d}
  }
  return {a,b,at,error};
}

export const count=lines=>lines.reduce((sum,l)=>sum+l.length,0);
export function trace(raw,lines=[]){
  const budget=limits.points-count(lines);
  if(!raw.length||lines.length>=limits.lines||budget<1)return [];
  const points=raw.slice();
  points[0]=nearby(points[0],lines);
  if(points.every(p=>dist(p,points[0])<7*7))return [points[0]];
  if(budget<2)return [];
  const end=points.length-1;
  points[end]=nearby(points[end],lines);
  if(dist(points[0],points[end])<=12*12&&points.some(p=>dist(p,points[0])>22*22)){
    if(budget<3)return [];
    points[end]=points[0];
  }

  // Split the worst error first. A complex stroke that runs out of stars
  // still gets its entire silhouette, including the last point.
  const sections=[bend(points,0,end)];
  while(sections.length+1<Math.min(38,budget)){
    let best=0;
    for(let i=1;i<sections.length;i++)if(sections[i].error>sections[best].error)best=i;
    const {a,b,at,error}=sections[best];
    if(error<=25)break;
    sections.splice(best,1,bend(points,a,at),bend(points,at,b));
  }
  const knots=[points[0],...sections.map(s=>points[s.b])];
  // On long straight runs add evenly spaced guide stars, independent of
  // how often the pointer happened to report a position.
  const line=[knots[0]];
  for(let i=1;i<knots.length;i++){
    const from=knots[i-1],to=knots[i];
    const extra=Math.min(budget-line.length-(knots.length-i),Math.ceil(Math.sqrt(dist(from,to))/84)-1);
    for(let k=1;k<=extra;k++){
      const t=k/(extra+1);
      line.push([Math.round(from[0]+(to[0]-from[0])*t),Math.round(from[1]+(to[1]-from[1])*t)]);
    }
    if(dist(line.at(-1),to)>0)line.push(to);
  }
  return line;
}

// Keep edits as immutable strokes. Undo of a clear restores the entire sky.
export function sketch(initial=[]){
  let frames=[initial],cursor=0;
  function commit(lines){
    frames.splice(cursor+1);
    frames.push(lines);
    if(frames.length>33)frames.shift();
    cursor=frames.length-1;
  }
  return {
    get lines(){return frames[cursor]},
    get canUndo(){return cursor>0},
    get canRedo(){return cursor<frames.length-1},
    add(raw){
      const line=trace(raw,frames[cursor]);
      if(!line.length)return false;
      commit([...frames[cursor],line]);
      return true;
    },
    replace(lines){commit(lines)},
    clear(){if(frames[cursor].length)commit([])},
    undo(){if(cursor>0)cursor--},
    redo(){if(cursor<frames.length-1)cursor++}
  };
}
