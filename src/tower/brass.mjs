import {contact,delay} from './ringer.mjs';

// A short, inharmonic impact sound, aligned with both strikes of the mallets.
export function bellSample(rate){
  const pcm=new Float32Array(Math.ceil(rate*1.5));
  for(const at of [contact,contact+delay]){
    const start=Math.round(rate*at);
    for(let i=start;i<pcm.length;i++){
      const t=(i-start)/rate;
      const wave=Math.sin(3472*t)*Math.exp(-5*t)+.52*Math.sin(7531*t)*Math.exp(-7*t)
        +.24*Math.sin(14483*t)*Math.exp(-11*t)+.2*Math.sin(22531*t)*Math.exp(-38*t);
      const envelope=Math.min(1,t*400,(pcm.length-1-i)/rate*50);
      pcm[i]+=wave*.096*envelope;
    }
  }
  return pcm;
}
