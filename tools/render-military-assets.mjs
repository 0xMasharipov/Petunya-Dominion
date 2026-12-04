// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {build} from 'esbuild';
import {chromium} from '@playwright/test';
import {readFile,writeFile,mkdir,symlink} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';
import {startDesktopServer} from '../apps/desktop/src/server.mjs';

const out=path.resolve('apps/web/public/assets/military/v1'),temp=path.resolve('artifacts/military-assets');
await mkdir(out+'/units',{recursive:true});await mkdir(temp,{recursive:true});
try{await symlink(path.resolve('apps/web/public/assets'),temp+'/assets','dir')}catch(e){if(e.code!=='EEXIST')throw e}
await writeFile(temp+'/index.html','<!doctype html><link rel="icon" href="data:,">');
const registry=JSON.parse(await readFile('apps/web/src/campaign/assets/meshy-models.json','utf8')),release=JSON.parse(await readFile('apps/web/src/campaign/assets/release-models.json','utf8'));
const wanted=process.argv.find(a=>a.startsWith('--only='))?.slice(7).split(',');
const units=Object.keys(registry.units).filter(id=>!wanted||wanted.includes(id));
const extraPlan=JSON.parse(await readFile('tools/dominion-extra-plan.json','utf8'));
const supplied=Object.fromEntries(extraPlan.filter(p=>registry.units[p.role]).map(p=>[p.role,'/assets/dominion-extras/v1/'+p.id+'.glb']));
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as THREE from 'three';import {ModelLibrary}from'./apps/web/src/campaign/models.ts';import {fitGeneratedUnit}from'./apps/web/src/campaign/meshyRendering.ts';
const library=new ModelLibrary(),renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(512,512);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;const scene=new THREE.Scene();scene.background=new THREE.Color('#132b38');scene.add(new THREE.HemisphereLight('#fff0d5','#748d9d',2.2));const sun=new THREE.DirectionalLight('#ffe3b7',3);sun.position.set(-4,8,6);scene.add(sun);const rim=new THREE.DirectionalLight('#a9cad4',1.3);rim.position.set(5,4,-6);scene.add(rim);const camera=new THREE.PerspectiveCamera(32,1,.01,100);let root;
export async function renderUnit(kind){
 if(root){scene.remove(root);root.traverse(n=>{if(n.isSkinnedMesh)n.skeleton.dispose()})}const asset=await library.meshyUnit(kind);if(!asset)throw new Error('Missing Meshy model: '+kind);
 if(asset.animations.length){const mixer=new THREE.AnimationMixer(asset.model);mixer.clipAction(asset.animations[0]).play();mixer.update(.28)}asset.model.updateMatrixWorld(true);asset.model.traverse(n=>{if(n.isSkinnedMesh)n.computeBoundingBox()});
 root=new THREE.Group();root.add(fitGeneratedUnit(asset.model,kind));root.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),scale=4/Math.max(size.x,size.y,size.z);root.scale.setScalar(scale);root.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);scene.add(root);camera.position.set(6.7,4.7,8.7);camera.lookAt(0,size.y*scale*.46,0);renderer.render(scene,camera);
 let triangles=0;const maps=new Set();root.traverse(n=>{if(n.isMesh){triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;for(const m of Array.isArray(n.material)?n.material:[n.material])if(m.map)maps.add(m.map)}});if(!maps.size)throw new Error(kind+': missing texture');for(const t of maps)if(!(t.image?.width&&t.image?.height&&renderer.properties.get(t).__webglTexture))throw new Error(kind+': texture failed to decode or upload');return {image:renderer.domElement.toDataURL('image/webp',.9),triangles,textures:maps.size,decoded:true,uploaded:true,animated:asset.animations.length>0};
}`},bundle:true,format:'esm',platform:'browser',write:false});
await writeFile(temp+'/render.js',bundle.outputFiles[0].contents);
const server=await startDesktopServer({assets:temp,port:0});let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await page.goto(server.origin);const records=[];
 for(const id of units){
  const result=await page.evaluate(async id=>(await import('/render.js')).renderUnit(id),id),bytes=Buffer.from(result.image.split(',')[1],'base64');assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.ok(bytes.length>1500);
  const file=out+'/units/'+id+'.webp';try{await readFile(file);if(!process.argv.includes('--overwrite'))throw new Error('Refusing to overwrite '+file)}catch(e){if(e.code!=='ENOENT')throw e}
  await writeFile(file,bytes);const model=supplied[id]??release.units[id]??registry.rigs[id]?.walking??registry.units[id],source=await readFile('apps/web/public'+model);const {image,...info}=result;records.push({id,path:'/assets/military/v1/units/'+id+'.webp',sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,dimensions:[512,512],sourceModel:model,sourceModelSha256:createHash('sha256').update(source).digest('hex'),provider:'Local render of existing Meshy game asset',sourceProvenance:supplied[id]?'/assets/dominion-extras/v1/manifest.json':model.includes('/v2/')?'/assets/meshy/v2/manifest.json':'/assets/meshy/v1/units-manifest.json',rigProvenance:model.includes('/v2/')?'/assets/meshy/v2/manifest.json':registry.rigs[id]?'/assets/meshy/v1/rigs-manifest.json':null,...info});console.log(JSON.stringify({id,...info,bytes:bytes.length}));
 }
 assert.deepEqual(errors,[]);const manifest=JSON.parse(await readFile(out+'/manifest.json','utf8'));manifest.units=manifest.units.map(old=>records.find(r=>r.id===old.id)??old);manifest.unitCount=manifest.units.length;manifest.rendererVerification={desktopCSP:true,errors};await writeFile(out+'/manifest.json',JSON.stringify(manifest,null,2)+'\n');await writeFile(temp+'/verification.json',JSON.stringify({records,errors},null,2)+'\n');console.log('Saved '+records.length+' textured unit portraits.');
}finally{await browser?.close();await server.close()}
