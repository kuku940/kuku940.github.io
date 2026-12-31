// Exact no-crop layouts for one to four original prints. Each rectangle
// has a linear relation w = ratio * h + extra. Joining two sheets makes a
// new rectangle of the same form and preserves a fixed gutter at every split.
const gutter=34;
const papers=[
  [1600,2120],[2080,1576],[1780,1780],[1256,2180],[2180,1312]
];

function partitions(aspects,from=0,end=aspects.length){
  if(end===from+1)return [{ratio:aspects[from],extra:0,slot:from}];
  const plans=[];
  for(let split=from+1;split<end;split++){
    const left=partitions(aspects,from,split),right=partitions(aspects,split,end);
    for(const a of left)for(const b of right){
      plans.push({a,b,across:true,ratio:a.ratio+b.ratio,extra:a.extra+b.extra+gutter});
      const ratio=1/(1/a.ratio+1/b.ratio);
      plans.push({a,b,across:false,ratio,extra:ratio*(a.extra/a.ratio+b.extra/b.ratio-gutter)});
    }
  }
  return plans;
}

function lay(plan,x,y,w,h,boxes){
  if(plan.slot!=null){
    boxes.push({x,y,w,h});
    return;
  }
  const {a,b}=plan;
  if(plan.across){
    const part=a.ratio*h+a.extra;
    lay(a,x,y,part,h,boxes);
    lay(b,x+part+gutter,y,w-part-gutter,h,boxes);
  }else{
    const part=(w-a.extra)/a.ratio;
    lay(a,x,y,w,part,boxes);
    lay(b,x,y+part+gutter,w,h-part-gutter,boxes);
  }
}

export function mosaic(photos){
  if(!Array.isArray(photos)||!photos.length||photos.length>4)return null;
  const valid=value=>Number.isSafeInteger(value)&&value>=1&&value<=16384;
  if(photos.some(p=>!valid(p?.width)||!valid(p?.height)))return null;
  const aspects=photos.map(p=>p.width/p.height);
  let best=-Infinity,result=null;
  for(const plan of partitions(aspects)){
    for(const [width,height] of papers){
      const margin=86,head=264,foot=182;
      const aw=width-2*margin,ah=height-head-foot;
      const h=Math.min(ah,(aw-plan.extra)/plan.ratio);
      const w=plan.ratio*h+plan.extra;
      const boxes=[];
      lay(plan,(width-w)/2,head+(ah-h)/2,w,h,boxes);
      if(boxes.some(b=>b.w<1||b.h<1))continue;
      const areas=boxes.map(b=>b.w*b.h);
      const filled=areas.reduce((sum,a)=>sum+a,0);
      const coverage=filled/(aw*ah);
      const balance=Math.min(...areas)*photos.length/filled;
      const score=.61*coverage+.26*Math.sqrt(balance)+.13*filled/2500000;
      if(score>best){
        best=score;
        result={width,height,margin,head,foot,boxes};
      }
    }
  }
  return result;
}
