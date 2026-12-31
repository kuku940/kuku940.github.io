// Each example is an ordinary set of marks. Visitors can erase, paint over,
// change the coat, or undo the entire selection as a single edit.
export const patterns=['橘子锦鲤','薄荷汽水','蜜桃心愿','小小土星','流星雨','猫爪奶糖'];
export function example(index){
  const strokes=[];
  const mark=(tool,ink,size,...points)=>strokes.push({ink,tool,size,points});
  const pen=(ink,size,...points)=>mark(0,ink,size,...points);
  const dot=(ink,size,x,y)=>pen(ink,size,x,y);
  const star=(ink,size,x,y)=>mark(1,ink,size,x,y);
  if(index===0){
    for(const [x,dy] of [[365,26],[504,0],[678,-28]]){
      pen(0,2,x-61,86,x+70,251+dy,x-23,337+dy,x-38,495);
      pen(0,2,x-41,86,x+90,251+dy,x-3,337+dy,x-18,495);
    }
    for(const [x,y] of [[350,264],[446,303],[591,240],[648,300],[723,346]])dot(6,1,x,y);
    star(1,1,567,290);
  }else if(index===1){
    pen(9,2,260,310,354,245,486,300,604,236,734,312,829,350);
    pen(0,0,260,355,354,290,486,345,604,281,734,357,829,395);
    for(const [x,y,size] of [[364,285,0],[464,241,1],[596,272,2],[680,185,0],[693,369,1]]){
      mark(3,0,size,x,y);
    }
    star(1,0,500,318);
  }else if(index===2){
    for(const [x,y,size] of [[345,270,0],[460,285,1],[605,240,2],[713,307,0]]){
      mark(2,0,size,x,y+7);mark(2,3,size,x,y-4);
    }
    star(1,0,524,205);star(0,0,686,188);
    dot(1,1,554,324);dot(0,1,411,227);
  }else if(index===3){
    pen(8,1,246,269,324,333,455,235,614,303,702,266);
    pen(1,1,502,284,473,253,594,208,716,188,713,215,680,241);
    pen(2,2,563,213,617,192,648,231,638,288,594,308,545,278,556,221,591,199);
    pen(1,2,598,205,625,245,581,291,560,246,609,226,607,272,593,260);
    pen(0,1,493,270,483,309,606,268,706,225,713,211);
    star(1,1,421,267);star(0,0,704,347);
    dot(0,0,358,291);dot(0,1,505,195);dot(1,1,669,171);
  }else if(index===4){
    for(const [x,y,size,color] of [[429,287,1,0],[557,213,1,1],[669,296,2,8]]){
      for(let i=0;i<3;i++){
        const k=y-18+i*17;
        pen([3,1,8][i],0,x+1,k,x-110,k+24,x-206,k+1);
      }
      star(color,size,x,y);
    }
    star(0,0,711,176);dot(0,1,510,331);dot(1,0,391,240);
  }else{
    for(const [x,y] of [[374,301],[529,254],[686,289]]){
      pen(3,2,x-15,y,x,y-28,x+14,y,x-15,y);
      for(const [dx,dy] of [[-41,-38],[-12,-55],[18,-53],[46,-39]])dot(3,1,x+dx,y+dy);
    }
    mark(2,2,0,571,297);star(2,0,693,194);dot(3,1,459,312);
  }
  return {name:patterns[index],coat:index,strokes};
}
