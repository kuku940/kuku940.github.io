export const belfry={offset:147,scale:1.06,dial:101};

export function view(w:number,h:number){
  const slim=h<500;
  const bank=Math.round(h*(slim?.735:.704));
  const top=slim?12:Math.min(69,h*.095);
  const city=Math.min(w/1130,bank/560)*Math.min(1,.74+Math.abs(w/h-1)*.88);
  const depth=bank-top;
  const scale=Math.min((w-12)/700,(depth-city*78)/428);
  const y=top+scale*218+Math.max(0,depth-city*78-scale*428)*.44;
  return {x:w/2,y,scale,bank,city};
}
