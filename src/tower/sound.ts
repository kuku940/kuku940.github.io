import {bellSample} from './brass.mjs';

let audio:AudioContext|undefined,clip:AudioBuffer|undefined;
let current:AudioBufferSourceNode|undefined;

export function silence(){
  current?.stop();
  current=undefined;
  if(audio?.state==='running')void audio.suspend().catch(()=>{});
}

// Only a direct press can create the context. The clock and automatic show
// remain silent, including after the visitor has rung a bell.
export function strike(){
  try{
    if(typeof AudioContext==='undefined')return;
    if(!audio||audio.state==='closed'){
      audio=new AudioContext();
      clip=undefined;
    }
    if(audio.state!=='running')void audio.resume().catch(()=>{});
    if(!clip){
      const sample=bellSample(audio.sampleRate);
      clip=audio.createBuffer(1,sample.length,audio.sampleRate);
      clip.getChannelData(0).set(sample);
    }
    current?.stop();
    const src=audio.createBufferSource();
    current=src;src.buffer=clip;src.connect(audio.destination);
    src.onended=()=>{
      src.disconnect();
      if(current!==src)return;
      current=undefined;
      if(audio?.state==='running')void audio.suspend().catch(()=>{});
    };
    src.start();
  }catch{
    // A blocked output device should never disable the visual mechanism.
  }
}
