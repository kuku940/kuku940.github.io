// Logical pixels drive both the illustration and the transparent dial target.
export function stage(width,height,ratio){
  const wide=height<=550&&width>=600&&width/height>=1.5;
  const budget=Math.sqrt(2600000/(width*height));
  const density=Math.min(2.5,ratio,budget,4096/width,4096/height);
  const diameter=Math.min(width*.635,wide?height*.531:height*.436);
  return {width,height,cx:width*.5,cy:height*.5,diameter,wide,
    pixelsX:Math.max(1,Math.floor(width*density)),pixelsY:Math.max(1,Math.floor(height*density))};
}
