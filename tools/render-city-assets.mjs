// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {build} from 'esbuild';
import {chromium} from '@playwright/test';
import {mkdir,writeFile,symlink} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {startDesktopServer} from '../apps/desktop/src/server.mjs';
const dir=path.resolve('artifacts/city-polish');await mkdir(dir,{recursive:true});
try{await symlink(path.resolve('apps/web/public/assets'),dir+'/assets','dir')}catch(e){if(e.code!=='EEXIST')throw e}
await writeFile(dir+'/index.html','<!doctype html><link rel="icon" href="data:,"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}canvas{display:block}</style><script type="module" src="/render.js"></script>');
await build({stdin:{resolveDir:process.cwd(),contents:`
import * as THREE from 'three';import {ModelLibrary} from './apps/web/src/campaign/models.ts';import {releaseModel} from './apps/web/src/campaign/resources.ts';import {buildingFoundation} from './apps/web/src/campaign/paving.ts';import {roadTexture} from './apps/web/src/campaign/environment.ts';
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setSize(768,768);renderer.setClearColor(0,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.append(renderer.domElement);const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight('#fff5df','#9eb0b4',2));const sun=new THREE.DirectionalLight('#fff1dd',2.5);sun.position.set(-4,9,-6);scene.add(sun);const camera=new THREE.PerspectiveCamera(36,1,.01,100);let library,root;
const manager=new THREE.LoadingManager();
window.showCityAsset=async function(id,quality='high'){
 if(root){scene.remove(root);releaseModel(root);library?.dispose()}library=new ModelLibrary(manager,quality);root=await library.meshyBuilding(id);if(!root)throw new Error('Missing model '+id);const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),scale=5/Math.max(size.x,size.y,size.z);root.position.set(-center.x,-box.min.y,-center.z).multiplyScalar(scale);root.scale.setScalar(scale);scene.add(root);const height=size.y*scale;camera.position.set(7.4,6.3,8.8);camera.lookAt(0,height*.42,0);renderer.render(scene,camera);
 let triangles=0;const maps=new Set();root.traverse(n=>{if(n.isMesh){triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;for(const m of Array.isArray(n.material)?n.material:[n.material])if(m.map)maps.add(m.map)}});if(!maps.size)throw new Error(id+': missing color textures');for(const t of maps)if(!(t.image?.width>0&&t.image?.height>0&&renderer.properties.get(t).__webglTexture))throw new Error(id+': texture decoding or GPU upload failed');return {id,quality,triangles,textures:maps.size,decoded:true,uploaded:true,dimensions:size.toArray()};
};
window.showCitySurfaces=async function(){
 if(root){scene.remove(root);releaseModel(root);library?.dispose()}root=new THREE.Group();scene.add(root);const textures=['dirt','stone','concrete'].map(surface=>roadTexture(surface,manager));await Promise.all(textures.map(t=>new Promise((resolve,reject)=>{if(t.image?.width)return resolve();const check=()=>{if(t.image?.width)resolve();else requestAnimationFrame(check)};setTimeout(()=>reject(new Error('Road texture failed')),30000);check()})));
 for(let i=0;i<3;i++){const geo=new THREE.PlaneGeometry(2,5);geo.rotateX(-Math.PI/2);const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:textures[i],roughness:1}));mesh.position.x=(i-1)*2.3;root.add(mesh)}const base=buildingFoundation(3,3);await new Promise((resolve,reject)=>{const check=()=>{if(base.material.map.image?.width)resolve();else requestAnimationFrame(check)};setTimeout(()=>reject(new Error('Foundation texture failed')),30000);check()});base.position.set(0,.2,4.5);root.add(base);camera.position.set(6,10,10);camera.lookAt(0,0,1.5);renderer.render(scene,camera);for(const t of textures)if(!renderer.properties.get(t).__webglTexture)throw new Error('Road texture not uploaded');if(!renderer.properties.get(base.material.map).__webglTexture)throw new Error('Foundation texture not uploaded');return {textures:textures.length,foundation:true,uploaded:true};
};`},bundle:true,format:'esm',platform:'browser',outfile:dir+'/render.js'});
const server=await startDesktopServer({assets:dir,port:0});let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:768,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await page.goto(server.origin);await page.waitForFunction(()=>window.showCityAsset);const reports=[];
 for(const id of ['statue','fountain','town_square','flowering_bush','arcade_plaza']){
  const high=await page.evaluate(id=>window.showCityAsset(id),id);reports.push(high);await page.screenshot({path:dir+'/'+id+'.png',omitBackground:true});
  const low=await page.evaluate(id=>window.showCityAsset(id,'low'),id);reports.push(low);assert.ok(low.triangles<high.triangles,id+' low quality must reduce triangles');assert.equal(low.textures,high.textures);for(let i=0;i<3;i++)assert.ok(Math.abs(low.dimensions[i]-high.dimensions[i])<high.dimensions[i]*.04,id+' retains silhouette');
 }
 const surfaces=await page.evaluate(()=>window.showCitySurfaces());await page.screenshot({path:dir+'/surfaces.png'});assert.deepEqual(errors,[]);await writeFile(dir+'/verification.json',JSON.stringify({reports,surfaces,desktopCSP:true,errors},null,2)+'\n');console.log(JSON.stringify({reports,surfaces,errors}));
}finally{await browser?.close();await server.close()}
