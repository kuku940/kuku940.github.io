import {randomFor} from './system.mjs';
// Each bit selects a pitch, from the highest note to the lowest.
const notes=['E5','D5','C5','A4','G4','E4','D4','C4'];
const heart={bpm:96,steps:[0,0,48,72,132,132,66,33,33,66,132,132,72,48,0,0]};
let audio,timer,motif,beat=0;
function ring(note,when){
  const pitch={C:0,D:2,E:4,G:7,A:9}[note[0]]+12*(Number(note[1])-4);
  const osc=audio.createOscillator(),gain=audio.createGain();
  osc.type='triangle';
  osc.frequency.value=261.6256*2**(pitch/12);
  gain.gain.setValueAtTime(.0001,when);
  gain.gain.exponentialRampToValueAtTime(.048,when+.08);
  gain.gain.exponentialRampToValueAtTime(.0001,when+2);
  osc.connect(gain).connect(audio.destination);
  osc.start(when);
  osc.stop(when+2.1);
}
function play(){
  if(!audio)return;
  const score=beat<0?heart:motif;
  const mask=score.steps[(beat+16)%16];
  for(const [i,note] of notes.entries())if(mask&(128>>i))ring(note,audio.currentTime);
  beat=(beat+1)%16;
  timer=setTimeout(play,30000/score.bpm);
}
export function compose(seed){
  const random=randomFor(seed);
  motif={bpm:66,steps:Array.from({length:16},(_,i)=>i%4===0?1+(1<<(3+Math.floor(random()*4))):i%2?0:1<<Math.floor(random()*6))};
  beat=0;
}
export function heartbeat(){
  if(!audio)return;
  clearTimeout(timer);
  beat=-16;
  play();
}
export async function music(on){
  clearTimeout(timer);
  if(!on){
    const old=audio;
    audio=null;
    await old?.close();
  }else{
    audio=new AudioContext();
    await audio.resume();
    play();
  }
}
