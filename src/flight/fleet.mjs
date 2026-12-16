import * as T from 'three';

export const routes = {
  sky: { bands:['#ffd134','#ffb01d','#ffdf58','#ffec90','#fd9227'], shell:'#ff5724',trim:'#1a69fb',ring:'#fffbde',ion:'#008dff' },
  mars:{ bands:['#ff8059','#e33b38','#ffbb6b','#ffe1a9','#c5304e'], shell:'#ffb619',trim:'#fb4930',ring:'#ffd88b',ion:'#ff5511' },
  night:{ bands:['#45e7da','#3aa2ff','#bcfdff','#b4bcff','#0475c4'], shell:'#06cfc1',trim:'#6644de',ring:'#acfff6',ion:'#03dcff' }
};

export function illuminate(scene){
  const sun=new T.DirectionalLight(0xfff6e1,2.45);
  sun.position.set(-4,7,4);
  const rim=new T.DirectionalLight(0xb0faff,2);
  rim.position.set(4,3,-4);
  scene.add(sun,rim,new T.HemisphereLight(0xfffaff,0x8caee2,1.85));
}

function texture(w,h,draw){
  const canvas=document.createElement('canvas');
  canvas.width=w;
  canvas.height=h;
  draw(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

const tau=Math.PI*2;
const ink=0x112450;
const material=(color,shininess=40)=>new T.MeshPhongMaterial({color,shininess,specular:0x444455});
function part(group,geometry,paint,x=0,y=0,z=0){
  const obj=new T.Mesh(geometry,paint);
  group.add(obj);
  obj.position.set(x,y,z);
  return obj;
}
function round(group,paint,x,y,z,w,h,d){
  const object=part(group,new T.SphereGeometry(1,32,22),paint,x,y,z);
  object.scale.set(w,h,d);
  return object;
}

export function spacecraft(){
  const rocket=new T.Group(),jet=new T.Group();
  rocket.add(jet);
  const ceramic=material(0xe9f4ff,64),accent=material(0xff7e21),trim=material(0x1158bc);
  const carbon=material(0x111d32,65),silver=material(0x627b9a),brass=material(0xffba34);
  const light=new T.MeshBasicMaterial({color:0x81ffff});
  const hull=(group,paint,rows,squash=1)=>{
    const mesh=part(group,new T.LatheGeometry(rows.map(r=>new T.Vector2(...r)),48),paint);
    mesh.scale.z=squash;
    return mesh;
  };
  // Ceramic fuselage with a graphite heat shield, segmented collar and nose.
  hull(rocket,carbon,[[0,-111],[38,-111],[49,-52],[39,40],[26,100],[0,164]],.72).position.z=-6;
  hull(rocket,ceramic,[[36,-111],[44,-90],[48,-31],[46,9],[38,61],[29,96],[17,135]],.81);
  hull(rocket,carbon,[[17,134],[17.8,135],[16,138]],.82);
  hull(rocket,accent,[[16,137],[12,147],[6,158],[2,162],[0,162]],.82);
  for(const [y,r,paint] of [[-94,43,carbon],[-86,45,accent],[-79,45,accent],[-69,46,silver],[1,47,silver],[105,27,brass]]){
    hull(rocket,paint,[[r,y-1],[r+.6,y],[r-1,y+(paint===accent?8:2)]],.83);
  }
  const canopy=new T.Group();
  canopy.position.set(0,61,22);
  canopy.rotation.x=-.16;
  rocket.add(canopy);
  const glass=material(0xffffff,96);
  glass.map=texture(128,256,c=>{
    const sky=c.createLinearGradient(0,0,0,256);
    for(const [pos,col] of [[0,'#081124'],[.22,'#0e3a7c'],[.32,'#039fea'],[.39,'#9bffff'],[.41,'#183467'],[.56,'#020a23'],[1,'#103170']])sky.addColorStop(pos,col);
    c.fillStyle=sky;c.fillRect(0,0,128,256);
  });
  round(canopy,carbon,0,0,0,31,56,22);
  round(canopy,brass,0,0,2,29,54,22);
  round(canopy,glass,0,0,5,27,51,22);
  round(canopy,carbon,0,-16,6,27,2.7,22);
  round(canopy,carbon,0,21,5,25,1.8,21);
  const stamp=texture(256,256,c=>{
    c.fillStyle='#162c56';c.font='italic 900 82px Arial';c.textAlign='center';c.fillText('X-01',128,101);
    c.fillRect(34,119,188,7);
    c.font='bold 32px monospace';c.fillText('XIAOYU',128,166);
    for(let i=0;i<6;i++)c.fillRect(33+i*33,192,23,13);
  });
  const decal=new T.MeshBasicMaterial({map:stamp,transparent:true});
  const label=part(rocket,new T.PlaneGeometry(39,39),decal,0,-27,40);
  label.rotation.z=1.57;
  function panel(group,paint,vertices,z,depth=2){
    const shape=new T.Shape(vertices.map(p=>new T.Vector2(...p)));
    const geometry=new T.ExtrudeGeometry(shape,{depth,bevelSize:1.1,bevelThickness:1.2,bevelSegments:2});
    return part(group,geometry,paint,0,0,z);
  }
  const plume=texture(128,512,c=>{
    for(let i=0;i<512;i++){
      const t=1-i/512,w=10+52*t;
      const g=c.createLinearGradient(64-w,0,64+w,0);
      for(const [pos,alpha] of [[0,0],[.29,.3],[.36,.8],[.5,1],[.64,.8],[.71,.3],[1,0]]){
        g.addColorStop(pos,'rgba(255,255,255,'+alpha*t*t+')');
      }
      c.fillStyle=g;c.fillRect(0,i,128,1);
    }
  });
  const exhaust=(color,opacity)=>new T.MeshBasicMaterial({color,map:plume,transparent:true,opacity,depthWrite:false,side:T.DoubleSide});
  const burn=exhaust(0x008dff,.92),core=exhaust(0xffffff,1),flare=exhaust(0x75efff,.92);
  for(const side of [-1,1]){
    const wing=new T.Group();
    wing.scale.x=side;
    rocket.add(wing);
    panel(wing,carbon,[[14,68],[64,0],[137,-92],[138,-124],[25,-95]],-9,8);
    panel(wing,ceramic,[[15,67],[65,0],[134,-90],[135,-116],[30,-91]],0,5);
    panel(wing,trim,[[24,57],[75,-17],[85,-60],[51,-13]],6);
    panel(wing,accent,[[80,-31],[132,-90],[134,-116],[118,-112]],6);
    panel(wing,silver,[[84,-76],[112,-90],[118,-112],[81,-102]],6);
    panel(wing,ceramic,[[85,-81],[110,-93],[112,-106],[84,-98]],9);
    const rudder=panel(wing,accent,[[0,-32],[44,-113],[43,-141],[0,-108]],0,4);
    rudder.position.x=96;rudder.rotation.y=-1.18;
    const tip=panel(wing,carbon,[[35,-98],[44,-113],[43,-141],[34,-134]],0,5);
    tip.position.x=96;tip.rotation.y=-1.18;
    round(wing,light,132,-93,9,2.4,10,2.4);
    const pod=new T.Group();
    pod.position.set(59,-38,9);
    wing.add(pod);
    hull(pod,carbon,[[0,-96],[20,-96],[17,-78],[24,-54],[24,27],[17,54],[0,75]]);
    hull(pod,ceramic,[[22,-64],[25,-47],[25,25],[19,51],[9,65],[0,69]]);
    hull(pod,accent,[[24,37],[19,52],[9,67],[0,73]]);
    hull(pod,trim,[[26,-38],[26,10],[25,12]]);
    for(let n=0;n<4;n++){
      const vent=part(pod,new T.BoxGeometry(17,3,3),carbon,0,16+n*5,25-n*.6);
      vent.rotation.x=-.12;
      hull(pod,n===2?light:silver,[[20,-94+5*n],[21,-92+5*n]]);
    }
    hull(pod,light,[[0,-97],[17,-97],[18,-95]]);
    round(wing,trim,35,-27,21,7,42,7);
    for(let n=0;n<3;n++)round(wing,light,36,-17-n*8,28,4,2,1);
  }
  for(const [x,y,z,radius] of [[0,-109,0,32],[59,-133,9,18],[-59,-133,9,18]]){
    const engine=new T.Group();
    engine.position.set(x,y,z);
    jet.add(engine);
    for(const [paint,width,length,order] of [[burn,5,15,1],[flare,3,10,2],[core,2,7,3]]){
      const trail=part(engine,new T.PlaneGeometry(radius*width,radius*length),paint,0,2-radius*length/2,0);
      trail.rotation.y=.63;
      trail.renderOrder=order;
    }
  }
  return {rocket,jet,paint(route){
    accent.color.set(route.shell);
    trim.color.set(route.trim);
    burn.color.set(route.ion);
    flare.color.set(route===routes.mars?0xffcf44:0x66ffff);
  }};
}

export function saturn(){
  const group=new T.Group();
  const surface=material(0xffffff,12);
  surface.specular.setHex(0x17130d);
  const world=part(group,new T.SphereGeometry(1,88,64),surface);
  const ringPaint=new T.MeshBasicMaterial({color:0xfff8cc});
  const ocean=new T.MeshBasicMaterial({color:ink});
  const rings=new T.Group();
  group.add(rings);
  rings.rotation.x=1.27;
  for(const [inside,outside,paint] of [[1.16,1.22,ringPaint],[1.25,1.29,ocean],[1.31,1.55,ringPaint],[1.56,1.6,ocean],[1.66,1.69,ringPaint]]){
    paint.side=T.DoubleSide;
    part(rings,new T.RingGeometry(inside,outside,180),paint);
  }
  const maps=new Map();
  function paint(route){
    if(!maps.has(route))maps.set(route,texture(1024,512,c=>{
      c.fillStyle=route.bands[0];c.fillRect(0,0,1024,512);
      for(const [i,y,h] of [[2,80,80],[0,128,5],[3,166,17],[3,189,4],[1,213,16],[2,222,23],[1,268,38],[4,290,18],[2,310,9],[1,350,92],[0,370,14],[4,390,13]]){
        c.fillStyle=route.bands[i];
        for(let x=0;x<1024;x++) c.fillRect(x,y+3*Math.sin(x*tau/512)+2*Math.sin(x*tau/128),1,h);
      }
      for(let y=1;y<512;y+=3){
        c.fillStyle='rgba(255,255,255,'+(.07+.05*Math.sin(y))+')';
        c.fillRect(0,y,1024,1);
      }
    }));
    surface.map=maps.get(route);
    surface.needsUpdate=true;
    ringPaint.color.set(route.ring);
  }
  return {group,world,paint,dispose(){
    for(const map of maps.values())map.dispose();
    maps.clear();
    surface.map=null;
  }};
}
