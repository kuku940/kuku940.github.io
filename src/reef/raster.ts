import {manta} from './manta.mjs';
import {glide} from './current.mjs';
import type {Scene} from './gl';

// Rasterise only the ray when the graphics API is unavailable. Reuse
// the indexed mesh, with a small local depth buffer to hide distant fins.
export function paperRay(){
  const {vertices:v,indices}=manta();
  const data=new Float32Array(v.length/7*6);
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext('2d')!;
  const depth=new Float32Array(canvas.width*canvas.height);
  const image=ctx.createImageData(canvas.width,canvas.height);
  const pixels=image.data;
  function vertex({view,ray,deep,time}:Scene){
    const a=ray??glide(view,time);
    const c=Math.cos(a.yaw),s=Math.sin(a.yaw),j=Math.cos(a.pitch),l=Math.sin(a.pitch);
    const m=Math.cos(a.roll),n=Math.sin(a.roll);
    const k=view.d/(view.d-a.z);
    const ox=(1+(a.x-view.px*a.z/view.d)*k/view.hx)*view.width/2;
    const oy=(1-(a.y-view.py*a.z/view.d)*k/view.hy)*view.height/2;
    const ratio=1.8;
    const scale=view.height*ratio/(2*view.hy);
    let minX=512,minY=512,maxX=0,maxY=0;
    for(let i=0,h=0;i<v.length;i+=7,h+=6){
      let x=v[i],y=v[i+1],z=v[i+2];
      const part=v[i+3];
      const wing=Math.max(0,Math.abs(x)-.34),theta=wing*.96*Math.sin(time*2.33+z*.87-wing*.77+.77);
      if(Math.abs(theta)>.0002){
        const r=wing/theta;
        x=Math.sign(x)*(.34+Math.sin(theta)*(r-y));
        y+=(r-y)*(1-Math.cos(theta));
      }
      if(part===1){
        const d=-z-.7;
        x+=.094*d*d*Math.sin(time*2-1.7*d);
        y+=.067*d*d*Math.sin(time*2.33-1.21*d);
      }
      const u=m*x-n*y,w=n*x+m*y,b=j*z-l*w;
      const px=a.x+(u*c+s*b)*a.size;
      const py=a.y+(j*w+l*z)*a.size;
      const pz=a.z+(c*b-s*u)*a.size;
      const lens=scale*view.d/(view.d-pz);
      const fx=256+(px-view.px*pz/view.d)*lens-(ox-view.width*.5)*ratio;
      const fy=256-(py-view.py*pz/view.d)*lens-(oy-view.height*.5)*ratio;
      data[h]=fx;data[h+1]=fy;data[h+2]=pz;
      minX=Math.min(minX,fx);maxX=Math.max(maxX,fx);
      minY=Math.min(minY,fy);maxY=Math.max(maxY,fy);
      const shine=.5+.5*Math.cos(z*4.-x*2.6+theta*1.48);
      let red=25+deep*89+46*shine,green=73+140*shine-64*deep,blue=248;
      if(part===0){
        const edge=Math.abs(v[i+5]);
        const sea=v[i+5]>.03;
        if(sea){
          red=206;green=245;blue=255;
        }else if(edge<.34||Math.abs(x)>1.52){
          red+=75;green+=67;
        }else if(Math.abs(x)>.22&&i%413<12){
          red=255;green=251;
        }
      }else if(part===4||part===6||part===8){
        red=6;green=11;blue=37;
      }else if(part===5){
        red=255;green=189;blue=86;
      }else if(part===7){
        red=green=blue=255;
      }
      data[h+3]=red;data[h+4]=green;data[h+5]=blue;
    }
    // Fit even the trailing tip when a bank brings it close to the
    // lens. Clear a transparent gutter to avoid sampling the prior frame.
    const f=Math.min(1,506/Math.max(maxX-minX,maxY-minY));
    for(let h=0;h<data.length;h+=6){
      data[h]=(data[h]-minX)*f+2;
      data[h+1]=(data[h+1]-minY)*f+2;
    }
    return {x:ox+(minX-256-2/f)/ratio,y:oy+(minY-256-2/f)/ratio,ratio:ratio*f,
      w:Math.ceil((maxX-minX)*f)+4,h:Math.ceil((maxY-minY)*f)+4};
  }
  function fill(){
    depth.fill(-100);
    pixels.fill(0);
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i]*6,b=indices[i+1]*6,c=indices[i+2]*6;
      const x=data[a],y=data[a+1],bx=data[b],by=data[b+1],cx=data[c],cy=data[c+1];
      const area=(bx-x)*(cy-y)-(cx-x)*(by-y);
      if(Math.abs(area)<.003)continue;
      const left=Math.max(0,Math.min(x,bx,cx)|0),top=Math.max(0,Math.min(y,by,cy)|0);
      const right=Math.min(512,Math.max(x,bx,cx)),bottom=Math.min(512,Math.max(y,by,cy));
      const db=(cy-y)/area,dc=(y-by)/area;
      for(let row=top;row<bottom;row++){
        let h=(left+.5-x)*db-(row+.5-y)*(cx-x)/area;
        let k=(left+.5-x)*dc+(row+.5-y)*(bx-x)/area;
        for(let col=left;col<right;col++,h+=db,k+=dc){
          if(h<0||k<0||h+k>1)continue;
          const w=1-h-k,idx=row*512+col;
          const z=data[a+2]*w+data[b+2]*h+data[c+2]*k;
          if(depth[idx]>z)continue;
          depth[idx]=z;
          const dst=idx*4;
          for(let o=0;o<3;o++)pixels[dst+o]=data[a+3+o]*w+data[b+3+o]*h+data[c+3+o]*k;
          pixels[dst+3]=255;
        }
      }
    }
  }
  return (out:CanvasRenderingContext2D,scene:Scene)=>{
    const {x,y,ratio,w,h}=vertex(scene);
    fill();
    ctx.putImageData(image,0,0,0,0,w,h);
    out.drawImage(canvas,0,0,w,h,x,y,w/ratio,h/ratio);
  };
}
