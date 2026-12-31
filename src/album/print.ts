import {collect,type Place} from './shelf';

// Use the same immutable file as the download. The drawing may already
// have changed or the visitor may have closed the camera while we load.
async function decode(file:Blob){
  if(typeof createImageBitmap==='function'){
    const image=await createImageBitmap(file);
    return {image,release:()=>image.close()};
  }
  const url=URL.createObjectURL(file);
  try{
    const image=new Image();
    image.src=url;
    await image.decode();
    return {image,release:()=>URL.revokeObjectURL(url)};
  }catch(error){URL.revokeObjectURL(url);throw error}
}

export async function preserve(place:Place,original:Blob){
  const {image,release}=await decode(original);
  const {width,height}=image;
  const sheet=document.createElement('canvas');
  try{
    const ratio=Math.min(1,512/Math.max(width,height));
    sheet.width=Math.max(1,Math.round(width*ratio));
    sheet.height=Math.max(1,Math.round(height*ratio));
    const pen=sheet.getContext('2d');
    if(!pen)throw Error('No preview canvas');
    pen.imageSmoothingQuality='high';
    pen.drawImage(image,0,0,sheet.width,sheet.height);
  }finally{release()}
  const thumbnail=await new Promise<Blob>((resolve,reject)=>{
    sheet.toBlob(file=>file?resolve(file):reject(Error('Preview failed')),'image/webp',.82);
  });
  return collect({place,width,height,original,thumbnail});
}
