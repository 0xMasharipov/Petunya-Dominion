// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
// Orthographic albedo capture of supplied paving. No generated artwork or API calls.
import {build} from 'esbuild';
import {chromium} from '@playwright/test';
import {mkdir,writeFile,symlink,readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {startDesktopServer} from '../apps/desktop/src/server.mjs';
const folder=path.resolve('artifacts/extra-paving');await mkdir(folder,{recursive:true});
try{await symlink(path.resolve('apps/web/public/assets'),folder+'/assets','dir')}catch(e){if(e.code!=='EEXIST')throw e}
try{await symlink(path.resolve('dominion-v2/extra-assets'),folder+'/sources','dir')}catch(e){if(e.code!=='EEXIST')throw e}
await writeFile(folder+'/index.html','<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style><script type="module" src="/render.js"></script>');
await build({stdin:{resolveDir:process.cwd(),contents:`
import * as THREE from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(1024,1024);r.outputColorSpace=THREE.SRGBColorSpace;document.body.append(r.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#87877b');
const model=(await new GLTFLoader().loadAsync('/assets/dominion-extras/v1/cobblestone-pathway.glb')).scene,b=new THREE.Box3().setFromObject(model),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3());
model.position.sub(c);model.traverse(n=>{if(n.isMesh)n.material=new THREE.MeshBasicMaterial({map:n.material.map,side:THREE.DoubleSide})});scene.add(model);
const half=Math.min(s.x,s.z)*.46,camera=new THREE.OrthographicCamera(-half,half,half,-half,.01,20);camera.position.set(0,5,0);camera.up.set(0,0,-1);camera.lookAt(0,0,0);r.render(scene,camera);window.ready=true;
window.captureRock=async(file)=>{scene.remove(model);const source=(await new GLTFLoader().loadAsync('/sources/'+encodeURIComponent(file))).scene,box=new THREE.Box3().setFromObject(source),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());source.position.sub(center);source.traverse(n=>{if(n.isMesh)n.material=new THREE.MeshBasicMaterial({map:n.material.map,side:THREE.DoubleSide})});scene.add(source);const half=Math.min(size.x,size.z)*.2;camera.left=camera.bottom=-half;camera.right=camera.top=half;camera.updateProjectionMatrix();r.render(scene,camera);scene.remove(source)};

`},bundle:true,format:'esm',platform:'browser',outfile:folder+'/render.js'});
const server=await startDesktopServer({assets:folder,port:0});let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:1024}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(server.origin);await page.waitForFunction(()=>window.ready);if(errors.length)throw new Error(errors.join('; '));await page.locator('canvas').screenshot({path:folder+'/albedo.png'});
 const converted=spawnSync('python3',['-c',`from PIL import Image,ImageOps
im=Image.open('${folder}/albedo.png').convert('RGB').resize((512,512),Image.Resampling.LANCZOS)
tile=Image.new('RGB',(1024,1024));tile.paste(im,(0,0));tile.paste(ImageOps.mirror(im),(512,0));tile.paste(ImageOps.flip(im),(0,512));tile.paste(ImageOps.flip(ImageOps.mirror(im)),(512,512));tile.save('apps/web/public/assets/dominion-extras/v1/bazaar-cobblestone.webp',quality=92,method=6)
`],{encoding:'utf8'});if(converted.status!==0)throw new Error(converted.stderr);
 for(const [id,file]of [['ore-host','Meshy_AI_Ironstone_Outcrop_20260825_texture.glb'],['moss-host','Meshy_AI_Mossy_Angular_Rock_20261120_image-to-3d-texture.glb']]){
  await page.evaluate(file=>window.captureRock(file),file);await page.locator('canvas').screenshot({path:folder+'/'+id+'.png'});
  const job=spawnSync('python3',['-c',`from PIL import Image,ImageOps
im=Image.open('${folder}/'+ '${id}.png').convert('RGB').resize((512,512),Image.Resampling.LANCZOS)
tile=Image.new('RGB',(1024,1024));tile.paste(im,(0,0));tile.paste(ImageOps.mirror(im),(512,0));tile.paste(ImageOps.flip(im),(0,512));tile.paste(ImageOps.flip(ImageOps.mirror(im)),(512,512));tile.save('apps/web/public/assets/dominion-extras/v1/${id}.webp',quality=92,method=6)
`],{encoding:'utf8'});if(job.status!==0)throw new Error(job.stderr);
 }
 const manifestPath='apps/web/public/assets/dominion-extras/v1/manifest.json',manifest=JSON.parse(await readFile(manifestPath,'utf8')),bytes=await readFile('apps/web/public/assets/dominion-extras/v1/bazaar-cobblestone.webp');
 manifest.images=[{id:'bazaar-cobblestone',path:'/assets/dominion-extras/v1/bazaar-cobblestone.webp',sourceModel:'cobblestone-pathway',sourceSha256:manifest.models.find(m=>m.id==='cobblestone-pathway').sourceSha256,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,dimensions:[1024,1024],processing:'Unlit orthographic albedo extraction, central crop and mirrored edge tiling',newGeneration:false}];for(const [id,sourceId]of [['ore-host','ironstone-outcrop'],['moss-host','mossy-rock']]){const bytes=await readFile('apps/web/public/assets/dominion-extras/v1/'+id+'.webp');manifest.images.push({id,path:'/assets/dominion-extras/v1/'+id+'.webp',sourceModel:sourceId,sourceSha256:manifest.models.find(m=>m.id===sourceId).sourceSha256,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,dimensions:[1024,1024],processing:'Unlit orthographic surface capture from original supplied model, mirrored edge tiling',newGeneration:false})}
 await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify({texture:manifest.images[0].path,bytes:bytes.length,errors}));
}finally{await browser?.close();await server.close()}
