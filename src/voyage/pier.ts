import {type Brush,at,edge,glow,gold,ivory,shape,spot,wash} from './art';

export function lantern(c:Brush,lit:number){
  if(lit){
    c.save();c.globalAlpha*=lit;
    glow(c,0,0,49,'#ff9733d7');
    c.restore();
  }
  shape(c,'M-11-9L0-16L11-9L8 10H-8Z',lit>.12?'#ffe776':'#c79152',edge,2.6);
  shape(c,'M-12-8H12L0-17Z','#ba5d44',edge,2);
  shape(c,'M-8 9H9M-5-7L-4 7','',edge,2);
  if(lit){
    c.save();c.globalAlpha*=lit;
    glow(c,0,0,23,'#ffb314ed');
    spot(c,0,0,4.3,ivory,6.8);
    c.restore();
  }
}
export function panes(c:Brush,x:number,y:number,width:number,height:number,lit:number){
  c.save();c.translate(x,y);c.scale(width/24,height/30);
  const arch='M-12 15V-4C-12-18 12-18 12-4V15Z';
  shape(c,arch,wash(c,-15,15,['#8eb7df','#4c5593','#293967']),edge,3);
  if(lit){
    c.save();c.globalAlpha*=lit;
    glow(c,1,0,48,'#ffa90c');
    shape(c,arch,wash(c,-15,15,['#ffb21a','#fff7ae','#ffdb43']),edge,2.7);
    c.restore();
  }
  shape(c,'M0-11V14M-11 0H11','',edge,2.3);
  shape(c,'M-15 16H15','',edge,5.4);
  shape(c,'M-14 15H14','',gold,2.2);
  c.restore();
}
export function post(c:Brush,x:number,y:number,scale:number,lit:number){
  at(c,x,y,scale,0,()=>{
    spot(c,2,2,16,'#27214c67',4);
    shape(c,'M-5 1L-3-52H4L6 1Z','#a65740',edge,2.7);
    shape(c,'M-2-3V-43','',gold,1.8);
    shape(c,'M-8-30L-10-42H11L9-30Z','#74445a');
    at(c,0,-52,1,0,()=>lantern(c,lit));
  });
}
export function walk(c:Brush){
  // Two strands suspended from the island to the mooring stone.
  shape(c,'M-232 31Q-184 47-143-6','',edge,11);
  shape(c,'M-232 30Q-184 46-143-7','', '#b56944',7);
  for(let i=0;i<=10;i++){
    const u=i/10;
    const x=-232+96*u-7*u*u,y=30+32*u-69*u*u;
    at(c,x,y,1,Math.atan2(32-138*u,96-14*u),()=>{
      shape(c,'M-4 4L-6-8H4L6 3Z','#e38c54',edge,1.6);
      shape(c,'M-4-7H3','',ivory,1.2);
      if(i%3===1){
        shape(c,'M0 2L-1-21','',edge,4);
        shape(c,'M0 1L-1-20','',gold,1.6);
      }
    });
  }
  shape(c,'M-227 11Q-209 22-196 9Q-176 4-157-12L-149-18','',edge,2.5);
}
export function fence(c:Brush){
  shape(c,'M-18 5Q76 17 151-9L152-2Q87 22-20 11Z','#99523e',edge,2);
  for(let i=0;i<9;i++){
    const x=i*20-13;
    at(c,x,15-((x-25)*.032)**2,1,.05*Math.sin(i),()=>{
      shape(c,'M-4 1V-14L0-19L4-15V2Z','#c26c44',edge,2);
      shape(c,'M-2-1V-14L1-16','',ivory,1.7);
      spot(c,1,-7,1,edge);
    });
  }
}
