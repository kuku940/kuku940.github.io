// Export transparent model stills for the first paint and WebGL-free browsers.
import {chromium} from 'playwright';
import sharp from 'sharp';
import {readFileSync} from 'node:fs';
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
try{
  const page=await browser.newPage();
  await page.route('https://flight.test/**',route=>{
    const name=new URL(route.request().url()).pathname.slice(1);
    if(!name)return route.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>'});
    if(!['fleet.mjs','three.module.js','three.core.js'].includes(name))return route.abort();
    const file=name==='fleet.mjs'?'src/flight/fleet.mjs':'node_modules/three/build/'+name;
    return route.fulfill({contentType:'application/javascript',body:readFileSync(file)});
  });
  await page.goto('https://flight.test/');
  const images=await page.evaluate(async()=>{
    const T=await import('three');
    const {routes,saturn,spacecraft,illuminate}=await import('/fleet.mjs');
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
    const scene=new T.Scene(),ship=spacecraft(),planet=saturn();
    illuminate(scene);
    scene.add(ship.rocket,planet.group);
    const images={};
    function capture(id,width,height){
      renderer.setSize(width*2,height*2);
      const camera=new T.OrthographicCamera(-width/2,width/2,height/2,-height/2,1,4000);
      camera.position.z=2000;
      renderer.render(scene,camera);
      images[id]=renderer.domElement.toDataURL().split(',')[1];
    }
    for(const [i,[name,route]] of Object.entries(routes).entries()){
      planet.paint(route);
      planet.group.scale.setScalar(78);
      planet.group.rotation.z=[.32,-.38,.55][i];
      ship.rocket.visible=false;
      planet.group.visible=true;
      capture(name+'-planet',280,220);
      planet.group.visible=false;
      ship.rocket.visible=true;
      ship.paint(route);
      ship.rocket.rotation.set(-.25,-.63,-[1.08,1.19,1.03][i],'ZXY');
      ship.rocket.position.set(190,70,0);
      capture(name+'-ship',730,480);
    }
    return images;
  });
  for(const [id,data] of Object.entries(images)){
    const info=await sharp(Buffer.from(data,'base64')).resize(id.endsWith('ship')?810:340)
      .webp({quality:83,alphaQuality:65,effort:5}).toFile('public/orbits/'+id+'.webp');
    console.log(id,info.size);
  }
}finally{await browser.close()}
