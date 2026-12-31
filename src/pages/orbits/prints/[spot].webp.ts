import sharp from 'sharp';
import {places} from '../../../album/manifest.mjs';

// Small previews of the park's own scenery for the photo guide.
// Pre-render once so even a first visit doesn't need full-sized posters.
export function getStaticPaths(){
  return Object.keys(places).map(spot=>({
    params:{spot},props:{file:spot+(spot==='lights'?'.webp':'.jpg')}
  }));
}

export async function GET({props}:{props:{file:string}}){
  const bytes=await sharp('public/orbits/'+props.file)
    .resize({width:480,withoutEnlargement:true})
    .webp({quality:82}).toBuffer();
  return new Response(new Uint8Array(bytes),{headers:{'Content-Type':'image/webp'}});
}
