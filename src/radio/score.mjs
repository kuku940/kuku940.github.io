export const notes=['E5','D5','C5','A4','G4','E4','D4','C4'];
export const sounds=['星铃','微光','脉冲'];
// Each byte stores one step; the high bit is the highest note.
export const songs=[
  {name:'月海漫步',bpm:84,voice:0,steps:[5,0,8,16,33,0,64,32,12,0,32,16,10,4,2,0]},
  {name:'赤星来信',bpm:112,voice:2,steps:[9,8,16,8,36,0,8,4,18,16,32,16,72,32,16,0]},
  {name:'极光信号',bpm:72,voice:1,steps:[33,0,64,0,136,64,32,0,20,0,32,64,34,16,8,0]}
];
export function encode({bpm,voice,steps}){
  return 'v1-'+bpm+'-'+voice+'-'+steps.map(n=>n.toString(16).padStart(2,'0')).join('');
}
export function decode(raw){
  const m=/^v1-(\d{2,3})-([0-2])-([0-9a-f]{32})$/.exec(raw);
  if(!m||+m[1]<50||+m[1]>160)return null;
  return {bpm:+m[1],voice:+m[2],steps:m[3].match(/../g).map(b=>parseInt(b,16))};
}
export function chord(mask){
  return notes.filter((_,i)=>mask&(128>>i));
}
export function variation(){
  const pick=n=>Math.floor(Math.random()*n);
  const motif=Array.from({length:8},(_,i)=>i%2&&pick(3)===0?0:1<<(2+pick(5)));
  const reply=motif.map((n,i)=>i%2?n:n<<1);
  const steps=[...motif,...reply];
  for(const [i,bass] of [[0,1],[4,4],[8,2],[12,1]])steps[i]|=bass;
  steps[14]=8;
  steps[15]=0;
  return steps;
}
