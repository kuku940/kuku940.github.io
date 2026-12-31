// A tilted, gently undulating circuit with a broad turn near the glass.
// Follow the analytic tangent to keep the snout pointed along the path.
export function glide(view,time){
  const span=Math.min(3.8,view.hx*(.354+Math.min(.145,Math.max(0,view.hx-3)*.073)));
  const a=time*.297-.61,bank=a*2-.69;
  const c=Math.cos(a),s=Math.sin(a);
  const dx=span*c,dz=-2.83*s,dy=1.1*Math.cos(bank);
  return {
    x:span*s,
    y:.28+.55*Math.sin(bank),
    z:-2.06+2.83*c,
    yaw:Math.atan2(dx,dz),
    pitch:Math.atan2(dy,Math.hypot(dx,dz)),
    roll:-.162-.228*s+.092*Math.sin(2.33*time+.2),
    size:Math.min(view.hy*.427,1.21,view.hx*.342)
  };
}

// [fish, colour, height, initial angle, angular speed, depth, depth range, width, scale]
const lanes=[
  [8,0,-.47,.921,.318,-1.77,2.73,.834,.315],
  [6,1,.412,-.892,-.232,-2.6,2.75,.924,.377],
  [7,2,-.063,1.11,.24,-3.62,2.56,1.02,.284],
  [10,1,.31,.53,.19,-7.4,1.72,1.49,.234],
  [12,0,-.31,-1.27,-.153,-7.34,1.55,1.62,.224]
];

function snout(view,time){
  const a=glide(view,time);
  const r=.84*a.size;
  return {
    x:a.x+Math.sin(a.yaw)*r*Math.cos(a.pitch),
    y:a.y+r*Math.sin(a.pitch),
    z:a.z+Math.cos(a.yaw)*r*Math.cos(a.pitch),
    space:.57*a.size+.39
  };
}
function swim(view,time,lane,i,rank,phase,ray){
  const [,,y0,offset,speed,z0,range,width,scale]=lane;
  const radius=width*view.hx;
  const r=rank*.3*scale;
  const drift=.12*Math.sin(time*.73+phase);
  // Stagger alternating positions to give each school a visible leader.
  const a=offset+time*speed-Math.sign(speed)*rank*scale*1.96/Math.sqrt(Math.min(radius,range*1.2)*range);
  const wave=Math.sin(a*2+offset*3.53);
  const gap=rank===0?0:i%2===0?1:-1;
  const spread=gap*scale*(.89+.33*Math.cos(rank*4.18))+.065*Math.cos(phase);
  const x=(radius+spread)*Math.sin(a)+r*.14*Math.sin(phase);
  const y=y0*view.hy+.283*wave+spread+drift+.04*Math.sin(time*2.2+phase);
  const z=z0+(range+spread)*Math.cos(a)+.154*Math.sin(time*.9+phase);
  // Shoals split above and below the ray before crossing its face.
  if(z0 < -5)return [x,y,z];
  const k=(view.d-z)/(view.d-ray.z);
  const dx=x-ray.x*k,dy=y-ray.y*k;
  const clear=ray.space*k;
  const turn=Math.exp(-.57*(dx*dx+dy*dy*.6)/(clear*clear));
  const front=.5+.5*Math.tanh(z-ray.z+1);
  return [x,y+turn*front*clear*(y0>0?1.22:-1.26),z];
}

export function patrol(view,time,light=false){
  const list=[],now=snout(view,time),next=snout(view,time+.016);
  for(let j=0;j<lanes.length;j++){
    const lane=lanes[j];
    const [count,kind,,,,,,,scale]=lane;
    for(let i=0;i<(light?Math.ceil(count*.58):count);i++){
      const phase=i*7.85+j*8.33;
      const rank=Math.ceil(i/2)+.38*(i%2);
      const [x,y,z]=swim(view,time,lane,i,rank,phase,now);
      const [nx,ny,nz]=swim(view,time+.016,lane,i,rank,phase,next);
      const yaw=Math.atan2(nx-x,nz-z);
      const pitch=Math.atan2(ny-y,Math.hypot(nx-x,nz-z));
      const size=scale*(1+.126*Math.sin(phase*3.56)-.02*rank);
      list.push([x,y,z,size,yaw,pitch,.143*Math.sin(time+phase),kind,phase,0,0,0]);
    }
  }
  return list;
}
