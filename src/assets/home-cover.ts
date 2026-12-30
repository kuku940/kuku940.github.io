import {getImage} from 'astro:assets';
import sky from '../../public/orbits/takeoff.webp';

// The preload, hero and recent note must choose the same resource.
export const cover='/orbits/takeoff.webp';
export const smallScreen='(max-width: 720px)';
export function smallCover(){
  // 1434 × 541 preserves 2041 : 770 after rounding. A one-pixel crop
  // would move the cat relative to its gesture and sleep overlays.
  return getImage({src:sky,width:1434,format:'webp',quality:85});
}
