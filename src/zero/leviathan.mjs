import {sculpture} from '../reef/mesh.mjs';
import {fade,mix} from './time.mjs';

// Stations of a baleen whale, from the narrow peduncle to the brow.
// x, elevation of midline, depth, girth. All in body lengths.
const hull=[
  [-.403,-.042,.008,.012],[-.378,-.041,.022,.034],[-.311,-.026,.026,.034],
  [-.241,-.003,.037,.043],[-.161,.017,.056,.062],[-.085,.026,.079,.081],
  [.014,.025,.099,.097],[.129,.011,.112,.108],[.249,-.001,.111,.102],
  [.337,-.003,.095,.086],[.403,.004,.073,.063],[.461,.016,.041,.039],
  [.484,.023,.016,.018],[.49,.024,0,0]
];

function line(rows,t){
  const n=rows.length-1,x=t*n;
  const i=Math.min(n-1,Math.floor(x)),f=x-i;
  const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(n,i+2)];
  return b.map((v,j)=>v+.5*f*(c[j]-a[j]+f*(2*a[j]-5*v+4*c[j]-d[j]+f*(3*v-a[j]-3*c[j]+d[j]))));
}

// The flippers are closed, cambered foils, not intersecting flat cards.
// Each trailing edge follows a different arc from its leading edge.
function fins(m,side,detail){
  m.rings(1,detail?38:16,detail?18:10,(t,u,v)=>{
    const chord=Math.sin(Math.PI*(.144+t*.856))**.673;
    const ridge=Math.sin(Math.PI*t);
    const ripple=.004*Math.sin(24*t)*ridge;
    const x=.192-.342*t-.012*ridge;
    const y=-.012-.126*t-.004*ridge+.019*Math.sin(6.28*t);
    const z=.071+.191*t+.036*ridge;
    return [x+u*chord*.024,y-u*chord*.041+v*chord*.006+ripple,
      side*(z+v*chord*.016+u*chord*.027)];
  });
  m.rings(2,detail?33:16,detail?16:9,(t,u,v)=>{
    const spread=.291*t;
    const chord=Math.sin(Math.PI*(.171+.829*t))**.749;
    const sweep=.091*Math.sin(3.84*t);
    const notch=.019*Math.sin(9.*t)**2*(1-t);
    const x=-.394-.093*t+sweep*.467+notch;
    const y=-.04+.043*Math.sin(3.31*t)-.017*t;
    const width=chord*(.061+.012*Math.sin(t*4.8));
    return [x+u*width,y+v*chord*.018+u*.028*chord,side*spread];
  });
}

export function leviathan(detail=true){
  const m=sculpture();
  m.rings(0,detail?91:39,detail?56:24,(t,u,v)=>{
    const [x,y,h,r]=line(hull,t);
    const jaw=fade(.291,.477,x);
    const throat=1+.186*jaw*fade(0,-.49,u);
    return [x,y+u*h*throat,v*r];
  });
  // A swept dorsal fin and the paired flukes.
  m.rings(1,11,10,(t,u,v)=>{
    const w=1-t;
    return [-.069-.094*t+u*w*.063,.088+.061*t-v*w*.006,w*v*.012];
  });
  for(const sign of [-1,1]){
    fins(m,sign,detail);
    for(const [part,radius,offset] of [[3,.009,.963],[4,.006,.996],[5,.0023,1.047]]){
      const dx=part===5?.0024:0;
      m.rings(part,9,12,(t,u,v)=>{
        const r=radius*Math.sin(t*Math.PI);
        return [.289+dx-radius*Math.cos(t*Math.PI),-.008+dx+r*u,sign*(.096*offset+r*v)];
      });
    }
  }
  return m.finish();
}

// Reference implementation of the spine, also used to locate the tiny
// stars on the animal's back when stepping inside it.
export function spine(x,beat){
  const force=fade(.213,-.365,x),phase=beat+6.21*x;
  return [.086*force*Math.sin(phase),.039*force*Math.cos(phase*.874)];
}
