// Logical pixels drive both the illustration and the transparent dial target.
export function stage(width,height,ratio){
  const wide=height<=550&&width>=600&&width/height>=1.5;
  const budget=Math.sqrt(2600000/(width*height));
  const density=Math.min(2.5,ratio,budget,4096/width,4096/height);
  // Leave the top of the cap and the bottom of the bob clear of the
  // control rows. In landscape the controls move into the side margins.
  const margin=height<=550?58:height<=675?99:125;
  const free=Math.max(107,(height-2*margin)/1.65);
  const diameter=Math.min(width*.635,wide?height*.531:Math.min(height*.436,free));
  return {width,height,cx:width*.5,cy:height*.5,diameter,wide,
    pixelsX:Math.max(1,Math.floor(width*density)),pixelsY:Math.max(1,Math.floor(height*density))};
}
