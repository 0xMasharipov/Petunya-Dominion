// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
// Real game-renderer captures: staged town, cinematic camera and in-engine exposure. No generated screenshots.
// Build the game first. node --import tsx tools/capture-website-scenes.mjs [outDir] [comma-separated shots] [width]
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {websiteScene} from './website-scene.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {applyCommand} from '../packages/simulation/src/commands.ts';
import {encode,decode} from '../packages/protocol/src/msgpack.ts';
const out=process.argv[2]??'artifacts/cinematic-captures',only=process.argv[3]??'town,harbor,festival,fortress,pirates,winter,coast',width=Number(process.argv[4]??2560),height=Math.round(width*9/16);
const {state,town,port,origin,bazaar,plots,skipped}=websiteScene(),p=state.world.pirates;
const shots={
 town:{x:origin.x,y:origin.y+15,zoom:33,angle:Math.PI*.82,tilt:.54,focusHeight:2},
 harbor:{x:port.x+3,y:port.y+4,zoom:27,angle:Math.PI*.83,tilt:.5,focusHeight:2},
 festival:{x:bazaar.x+5,y:bazaar.y+4,zoom:11,angle:Math.PI*.74,tilt:.54,focusHeight:.8},
 fortress:{x:p.x,y:p.y+1,zoom:30,angle:.2,tilt:.6,focusHeight:6},
 pirates:{x:p.x-3,y:p.y+9,zoom:8,angle:.2,tilt:.55,focusHeight:1.5},
 winter:{x:origin.x-4,y:origin.y+15,zoom:34,angle:Math.PI*.83,tilt:.6,focusHeight:2},
 coast:{x:port.x-2,y:port.y+4,zoom:66,angle:Math.PI*.89,tilt:.45,focusHeight:4}
};
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width,height}}),errors=[],missing=[],root=path.resolve('apps/web/dist');page.setDefaultTimeout(240000);
 await page.addInitScript(()=>{localStorage.setItem('petunya-quality','high');localStorage.setItem('petunya-graphics',JSON.stringify({resolution:1,shadows:true,textureDetail:'high'}));localStorage.setItem('petunya-language','en');localStorage.setItem('petunya-inspect','1')});
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());if(url.pathname.startsWith('/api/'))return route.fulfill({json:url.pathname==='/api/campaigns'?[{id:state.id,name:state.name,map:state.config.map,status:'running',seatId:'seat-1',compatible:true}]:{campaignId:state.id,seatId:'seat-1'}});
  const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));if(!file.startsWith(root+path.sep))throw new Error('Invalid capture path');
  try{return await route.fulfill({body:await readFile(file),contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2','.glb':'model/gltf-binary','.gltf':'model/gltf+json'}[path.extname(file)]??'application/octet-stream')})}catch{missing.push(url.pathname);return route.fulfill({status:404,body:'missing'})}
 });
 await page.routeWebSocket('**/ws',ws=>{const publish=()=>ws.send(Buffer.from(encode({type:'state',view:playerView(state,'seat-1')})));ws.onMessage(bytes=>{const result=applyCommand(state,'seat-1',decode(new Uint8Array(bytes)));Object.assign(state,result.state);ws.send(Buffer.from(encode({type:'result',result:result.result})));publish()});publish()});
 await page.goto('https://petunya.test/');await page.getByRole('button',{name:'Continue',exact:true}).click();await page.waitForFunction(()=>window.petunyaWorld?.prepared);
 await page.waitForFunction(()=>window.petunyaWorld.pirateCrew.group.userData.pirates===6,null,{timeout:120000});
 await page.evaluate(async()=>{const w=window.petunyaWorld;await Promise.allSettled(w.assetJobs);w.renderer.setAnimationLoop(null);w.fog.mesh.visible=false;for(const claim of w.claimMeshes.values())claim.visible=false;w.renderer.toneMapping=4;w.renderer.toneMappingExposure=1.15;w.time=24;w.camera.updateProjectionMatrix()});
 await page.addStyleTag({content:'.mp-root.mp-game>:not(.mp-world){visibility:hidden!important}'});
 const captures=[];
 for(const [name,view]of Object.entries(shots)){
  if(!only.split(',').includes(name))continue;
  const report=await page.evaluate(({view,winter})=>{
   const w=window.petunyaWorld;w.view.time=winter?3150:1100;w.inspect(view);w.previousFrame=0;w.frame(24000);
   const textures=new Set(),buffers=new Set();let geometryBytes=0,textureRGBABytes=0;
   w.scene.traverse(node=>{if(!node.isMesh)return;for(const a of [...Object.values(node.geometry.attributes),node.geometry.index]){const array=a?.array??a?.data?.array;if(array&&!buffers.has(array)){buffers.add(array);geometryBytes+=array.byteLength}}for(const m of Array.isArray(node.material)?node.material:[node.material])for(const t of Object.values(m))if(t?.isTexture&&!textures.has(t)){textures.add(t);const im=t.image;if(im?.width&&im?.height)textureRGBABytes+=im.width*im.height*4*(t.generateMipmaps?4/3:1)}});
   return {drawCalls:w.renderer.info.render.calls,triangles:w.renderer.info.render.triangles,geometryBytes,textureRGBABytesEstimate:Math.round(textureRGBABytes),jsHeapBytes:performance.memory?.usedJSHeapSize,renderer:w.renderer.getContext().getParameter(w.renderer.getContext().RENDERER),pirates:w.pirateCrew.group.userData.pirates,pirateRoutes:w.pirateBase.userData.pirateNavigation,buildings:w.meshes.size};
  },{view,winter:name==='winter'});
  await page.screenshot({path:out+'/'+name+'.png'});captures.push({id:name,camera:view,...report});console.log('captured',name,JSON.stringify(report));
 }
 const report={source:'Actual development client; staged, non-overlapping town and cinematic camera/exposure',map:state.config.map,viewport:{width,height},plots:plots.length,homes:plots.filter(p=>p.kind==='residence').length,skippedNonRoadPlots:skipped.filter(p=>!p.startsWith('cobblestone')),captures,errors,missing};
 await writeFile(out+'/verification.json',JSON.stringify(report,null,2)+'\n');if(errors.length||missing.length)throw new Error('Capture errors: '+JSON.stringify({errors,missing}));
}finally{await browser.close()}
