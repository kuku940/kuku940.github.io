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
