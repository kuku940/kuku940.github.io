import {stage, type Stage} from './stage';
import {blackout} from './blackout';
import {migration} from './migration';
import {gravity} from './gravity';
import {abduction,snow} from './sky';
import styles from './scenes.css?inline';

const scenes:Record<string,(s:Stage)=>number>={blackout,whales:migration,gravity,ufo:abduction,snow};
export function play(name:string,finish:()=>void){
  const scene=stage(name,styles,finish);
  try{
    const duration=scenes[name](scene);
    return {duration,remove:scene.remove,tap:scene.tap};
  }catch(error){
    scene.remove();
    throw error;
  }
}
