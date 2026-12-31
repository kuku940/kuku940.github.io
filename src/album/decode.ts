export async function decode(file:Blob){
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
