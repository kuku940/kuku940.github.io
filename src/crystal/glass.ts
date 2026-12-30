import {type Brush,at,glow,shape,spot,spark,tau,wash} from '../voyage/art';

export const radius=300;
export function inside(c:Brush){
  // Trim to the gently curved inside edge of the brass collar.
  c.beginPath();
  const theta=Math.asin(232/radius);
  c.arc(0,0,radius,Math.PI-theta,tau+theta);
  c.bezierCurveTo(171,275,-170,275,-Math.sqrt(radius*radius-232*232),232);
  c.closePath();
  c.clip();
}
function arc(c:Brush,r:number,start:number,end:number,col:string,size:number){
  c.beginPath();c.arc(0,0,r,start,end);
  c.lineWidth=size;c.strokeStyle=col;c.stroke();
}
export function glass(c:Brush){
  c.save();
  inside(c);
  const edge=c.createRadialGradient(0,0,0,0,0,radius);
  for(const [at,color] of [
    [0,'#856bfd00'],[.61,'#9698e800'],[.8,'#85d7ff20'],[.916,'#bffbff6a'],
    [.943,'#e9fdff96'],[.969,'#4fc0e7a8'],[.981,'#34388dc4'],[.992,'#a7e2ffce'],[1,'#dcffff']
  ] as const)edge.addColorStop(at,color);
  c.fillStyle=edge;c.fillRect(-300,-300,600,600);
  glow(c,-207,-192,163,'#83f9ff82');
  glow(c,258,-59,120,'#ffb8aa73');
  glow(c,210,182,87,'#fff7ce96');
  glow(c,-205,190,78,'#ffbb9998');
  glow(c,-3,245,190,'#fbad678a',40);
  arc(c,296,-3.79,-1.93,'#e5fffb',2.6);
  arc(c,295,-1.88,-1.53,'#fbefcb',2);
  arc(c,294,-1.36,-.66,'#fffbe7',1.8);
  arc(c,295,-.45,.52,'#fffbcf',3);
  arc(c,285,-3.48,-2.12,'#e5fffdac',3);
  arc(c,288,-1.02,.62,'#ffdb7f8a',3);
  arc(c,272,-1.74,-.62,'#cff5ff7d',1.45);
  arc(c,259,-2.48,-2.14,'#f1fff7bb',2.1);
  shape(c,'M-234-174C-165-275-15-319 91-275C-39-294-160-219-234-174Z',
    wash(c,-288,-170,['#fffbdf87','#cef9ff2d','#90e4ff07']),'');
  shape(c,'M-272 43C-303-102-166-273-55-267C-169-246-256-109-272 43Z',
    wash(c,-268,43,['#d6f6fe40','#d5f0ff91','#daf7ff10']),'');
  shape(c,'M-225-99Q-203-163-159-196Q-179-152-182-124Q-209-113-225-99ZM-228-90L-183-114Q-192-67-190-36Q-212-21-242-7Q-243-47-228-90Z',
    wash(c,-196,-7,['#fafcff99','#faffff4f','#f4fdff03']),'');
  shape(c,'M-171-124Q-167-159-144-205Q-129-216-100-226L-130-140ZM-175-115L-135-132L-144-55L-184-39Q-184-82-175-115Z',
    wash(c,-226,-39,['#fcfad85d','#ffffff19','#f2ffff00']),'');
  shape(c,'M-243-152Q-217-207-159-236Q-142-241-159-224Q-215-180-237-136Q-249-122-243-152Z','#fcfffae4','');
  at(c,-132,-245,1,-.52,()=>spot(c,0,0,11,'#f9fff1ee',5.8));
  spot(c,-111,-257,3.3,'#fffbed');
  shape(c,'M228-167Q293-94 272 39Q275-78 228-167ZM273 67Q267 111 235 145Q254 110 273 67Z','#fffff0b5','');
  shape(c,'M-271 64Q-255 135-202 169Q-246 133-271 64Z','#f5feffd9','');
  shape(c,'M127-244Q195-214 226-162Q157-218 127-244Z','#fffbdd78','');
  c.restore();
  glow(c,229,-192,38,'#fff4bbab');spark(c,229,-192,15);
  spark(c,251,-171,5);
  glow(c,-284,93,27,'#e2fdffbf');spark(c,-284,93,12,'#edffff');
}
