import {waterLayer} from './water';
import {rocksLayer} from './rocks';
import {ruinsLayer} from './ruins';
import {coralLayer} from './coral';
import {rayLayer} from './ray';
import {schoolLayer} from './school';
import {jellyLayer} from './jelly';
import {driftLayer} from './drift';
import {mealLayer} from './meal';
import type {Layer} from './gl';

const stages=[waterLayer,rocksLayer,ruinsLayer,coralLayer,rayLayer,schoolLayer,jellyLayer,driftLayer,mealLayer];

export function tank(canvas:HTMLCanvasElement,antialias=true):Layer{
  const gl=canvas.getContext('webgl2',{
    alpha:false,antialias,preserveDrawingBuffer:false,powerPreference:'low-power'
  });
  if(!gl)throw Error('No WebGL2');
  const layers:Layer[]=[];
  function dispose(){
    for(const layer of layers.splice(0))layer.dispose();
  }
  try{
    for(const stage of stages)layers.push(stage(gl));
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Unable to allocate water buffers');
  }catch(error){
    dispose();
    throw error;
  }
  return {
    draw(scene){
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
      for(const layer of layers)layer.draw(scene);
    },
    dispose
  };
}
