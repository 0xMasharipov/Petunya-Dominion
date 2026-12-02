// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {build} from 'esbuild';
import {chromium} from '@playwright/test';
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {createReadStream,openSync,closeSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:http';
import path from 'node:path';
async function startModelServer(folder){
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.csv':'text/csv; charset=utf-8','.txt':'text/plain; charset=utf-8'};let origin;
 const server=createServer(async(req,res)=>{try{
  if(req.headers.host!==new URL(origin).host){res.writeHead(403);res.end();return}
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return}
  const pathname=decodeURIComponent(new URL(req.url,origin).pathname),file=path.resolve(folder,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(folder+path.sep)){res.writeHead(403);res.end();return}
  const info=await stat(file);if(!info.isFile()){res.writeHead(404);res.end();return}
  res.setHeader('content-type',types[path.extname(file)]??'application/octet-stream');res.setHeader('content-length',info.size);res.setHeader('x-content-type-options','nosniff');res.setHeader('cache-control','no-store');res.setHeader('content-security-policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self' blob:; object-src 'none'; base-uri 'self'");
  if(req.method==='HEAD')res.end();else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
 }catch(error){if(!res.headersSent){res.writeHead(error.code==='ENOENT'?404:500);res.end('Model asset unavailable')}else res.destroy()}});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});origin='http://127.0.0.1:'+server.address().port;return {origin,close:()=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve)})};
}
const folder=path.resolve(process.argv[2]??'dominion-v2'),render=process.argv.includes('--render'),serve=process.argv.includes('--serve');
if(serve&&process.argv.includes('--detach')){
 const log=openSync(path.join(folder,'preview-server.log'),'a'),child=spawn(process.execPath,[fileURLToPath(import.meta.url),folder,'--serve','--background-child'],{detached:true,stdio:['ignore',log,log]});closeSync(log);child.unref();let ready;
 for(let i=0;i<60;i++){await new Promise(resolve=>setTimeout(resolve,100));try{const info=JSON.parse(await readFile(path.join(folder,'preview-server.json'),'utf8'));if(info.pid===child.pid){ready=info;break}}catch{}}
 if(!ready)throw new Error('The preview server did not start; see '+path.join(folder,'preview-server.log'));console.log(JSON.stringify(ready));process.exit(0);
}
await mkdir(path.join(folder,'previews'),{recursive:true});
const bundle=`
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const canvas=document.querySelector('canvas'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setSize(640,520);renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
const scene=new THREE.Scene();scene.background=new THREE.Color('#e6e2d9');
const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment(),environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;room.dispose();pmrem.dispose();
scene.add(new THREE.HemisphereLight('#fff8e9','#8b979b',1.4));const sun=new THREE.DirectionalLight('#fff7e9',2.2);sun.position.set(5,10,7);scene.add(sun);
const camera=new THREE.PerspectiveCamera(36,640/520,.01,200),controls=new OrbitControls(camera,canvas);controls.enableDamping=false;let root,height=0,active=false;controls.addEventListener('change',()=>{if(!active)renderer.render(scene,camera)});
function disposeRoot(){if(!root)return;scene.remove(root);const geometry=new Set(),materials=new Set(),textures=new Set();root.traverse(n=>{if(n.isMesh){geometry.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}}});for(const g of geometry)g.dispose();for(const m of materials)m.dispose();for(const t of textures){t.dispose();t.image?.close?.()}root=null;renderer.renderLists.dispose()}
window.previewModel=async function(model,back=false){
 if(active)throw new Error('A model is already loading');active=true;disposeRoot();const status=document.querySelector('[role=status]');status.textContent='Loading '+model.name+'…';
 try{const gltf=await new GLTFLoader().loadAsync('/'+encodeURIComponent(model.file),event=>{if(event.total)status.textContent='Loading '+model.name+' · '+Math.round(event.loaded/event.total*100)+'%'}),source=gltf.scene;source.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(source),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());if(!size.toArray().every(Number.isFinite)||Math.max(...size.toArray())<=0)throw new Error('Invalid model bounds');
  source.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));root=new THREE.Group();root.add(source);root.scale.setScalar(5/Math.max(size.x,size.y,size.z));height=size.y*root.scale.x;scene.add(root);window.setModelAngle(back);await renderer.compileAsync(scene,camera);renderer.render(scene,camera);
  let triangles=0,meshes=0;const maps=new Set();source.traverse(n=>{if(n.isMesh){meshes++;triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;for(const m of Array.isArray(n.material)?n.material:[n.material])if(m.map)maps.add(m.map)}});for(const texture of maps)if(!(texture.image?.width>0&&texture.image?.height>0&&renderer.properties.get(texture).__webglTexture))throw new Error('A color texture failed to decode or upload');
  status.textContent=model.name+' · '+triangles.toLocaleString()+' triangles · '+maps.size+' color textures';return {triangles,meshes,colorTextures:maps.size,decoded:true,uploaded:true,dimensions:size.toArray()};
 }finally{active=false}
};
window.setModelAngle=function(back=false){const sign=back?-1:1;camera.position.set(sign*7,5.4,sign*8);controls.target.set(0,height*.43,0);controls.update()};
window.releasePreview=()=>{disposeRoot();environment.dispose();controls.dispose();renderer.dispose()};
const catalog=await fetch('/model-catalog.json').then(r=>r.json()),select=document.querySelector('select');for(const m of catalog.models){const option=document.createElement('option');option.value=m.id;option.textContent=m.name;select.append(option)}
async function choose(id){const model=catalog.models.find(m=>m.id===id);if(!model)return;select.value=model.id;document.title=model.name+' — Dominion models';try{await window.previewModel(model)}catch(e){document.querySelector('[role=status]').textContent=e.message;throw e}}
select.addEventListener('change',()=>void choose(select.value));document.querySelector('#front').addEventListener('click',()=>window.setModelAngle(false));document.querySelector('#back').addEventListener('click',()=>window.setModelAngle(true));
if(!new URLSearchParams(location.search).has('batch'))await choose(new URLSearchParams(location.search).get('model')??catalog.models[0].id);
window.viewerReady=true;
`;
await build({stdin:{contents:bundle,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',outfile:path.join(folder,'preview-viewer.js')});
await writeFile(path.join(folder,'viewer.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dominion model viewer</title><link rel="icon" href="data:,"><style>body{margin:0;background:#e6e2d9;color:#24322f;font:15px system-ui}header{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:16px 20px}a{color:#345e64}select,button{padding:8px;border:1px solid #a7ada2;border-radius:4px;background:#faf8f0;color:inherit;font:inherit}canvas{display:block;max-width:100%;height:auto!important;margin:auto}p{margin:12px 20px}button{cursor:pointer}</style><header><a href="/index.html">All models</a><select aria-label="Model"></select><button id="front">Front</button><button id="back">Back</button></header><canvas></canvas><p role="status">Preparing viewer…</p><p>Drag to rotate · Scroll to zoom · Right-drag to pan</p><script type="module" src="/preview-viewer.js"></script></html>`);
const catalog=JSON.parse(await readFile(path.join(folder,'model-catalog.json'),'utf8'));
if(!render&&!serve){console.log('Viewer prepared. Use --render for images, or --serve to browse.');process.exit(0)}
const server=await startModelServer(folder);
if(serve){await writeFile(path.join(folder,'preview-server.json'),JSON.stringify({pid:process.pid,origin:server.origin,gallery:server.origin+'/index.html',viewer:server.origin+'/viewer.html'},null,2)+'\n');console.log('Model gallery: '+server.origin+'/index.html');console.log('Interactive viewer: '+server.origin+'/viewer.html');console.log('Press Ctrl+C to stop.');process.on('SIGINT',()=>void server.close().then(()=>process.exit()));process.on('SIGTERM',()=>void server.close().then(()=>process.exit()));}
else if(render){
 const wanted=process.argv.find(a=>a.startsWith('--only='))?.slice(7).split(',');
 const selected=catalog.models.filter(m=>!wanted||wanted.includes(m.id));
 let browser;try{
 for(const model of selected){
  if(model.preview?.verified&&!process.argv.includes('--overwrite')){console.log(JSON.stringify({id:model.id,name:model.name,cached:true}));continue}
  browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--js-flags=--expose-gc']});
  const context=await browser.newContext({viewport:{width:640,height:640}}),page=await context.newPage(),errors=[];page.setDefaultTimeout(180000);page.on('pageerror',e=>errors.push(e.message));
  try{await page.goto(server.origin+'/viewer.html?batch=1');await page.waitForFunction(()=>window.viewerReady);const info=await page.evaluate(model=>window.previewModel(model),model);
   const renamed=model.file!==model.originalFilename,stem=renamed?model.file.slice(0,-4):model.id,front='previews/'+stem+(renamed?'':'-front')+'.jpg',back='previews/'+stem+'-back.jpg';await page.locator('canvas').screenshot({path:path.join(folder,front),type:'jpeg',quality:90});await page.evaluate(()=>window.setModelAngle(true));await page.locator('canvas').screenshot({path:path.join(folder,back),type:'jpeg',quality:90});if(errors.length)throw new Error(errors.join('; '));
   model.preview={front,back,verified:true,...info};console.log(JSON.stringify({id:model.id,name:model.name,...info}));await page.evaluate(()=>window.releasePreview());
  }catch(e){model.preview={verified:false,error:e.message,errors};console.log(JSON.stringify({id:model.id,name:model.name,error:e.message}))}
  finally{await context.close().catch(()=>{});await browser.close();browser=null;await writeFile(path.join(folder,'model-catalog.json'),JSON.stringify(catalog,null,2)+'\n')}
 }
 }finally{await browser?.close();await server.close()}
 if(selected.some(m=>!m.preview?.verified))process.exitCode=1;
}else{await server.close();console.log('Use --render to create previews, or --serve to open the gallery.');}
