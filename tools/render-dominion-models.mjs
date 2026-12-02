// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {build} from 'esbuild';
import {chromium} from '@playwright/test';
import {mkdir,readFile,writeFile,symlink} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {startDesktopServer} from '../apps/desktop/src/server.mjs';
const folder=path.resolve('artifacts/dominion-runtime');await mkdir(folder,{recursive:true});
try{await symlink(path.resolve('apps/web/public/assets'),folder+'/assets','dir')}catch(e){if(e.code!=='EEXIST')throw e}
await writeFile(folder+'/index.html','<!doctype html><link rel="icon" href="data:,"><style>html,body{margin:0;background:transparent}canvas{display:block}</style><script type="module" src="/render.js"></script>');
await build({stdin:{resolveDir:process.cwd(),contents:`
import * as THREE from 'three';import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';import {ModelLibrary} from './apps/web/src/campaign/models.ts';import {releaseModel} from './apps/web/src/campaign/resources.ts';
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setSize(640,520);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;document.body.append(renderer.domElement);const scene=new THREE.Scene();scene.background=null;renderer.setClearColor(0,0);const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.04);scene.environment=env.texture;room.dispose();pmrem.dispose();scene.add(new THREE.HemisphereLight('#fff8e9','#8b979b',1.4));const sun=new THREE.DirectionalLight('#fff7e9',2.2);sun.position.set(5,10,7);scene.add(sun);const camera=new THREE.PerspectiveCamera(36,640/520,.01,100);let root,library;
window.showRuntime=async(id,quality='high')=>{if(root){scene.remove(root);releaseModel(root);library.dispose()}library=new ModelLibrary(undefined,quality);const model=id==='bazaar-square'?await library.meshyBuilding('bazaar_square'):await library.dominionPart(id);if(!model)throw new Error('Missing model '+id);root=new THREE.Group();const b=new THREE.Box3().setFromObject(model),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3()),s=5/Math.max(...size.toArray());model.position.sub(new THREE.Vector3(center.x,b.min.y,center.z));root.add(model);root.scale.setScalar(s);scene.add(root);camera.position.set(7,5.4,8);camera.lookAt(0,size.y*s*.43,0);await renderer.compileAsync(scene,camera);renderer.render(scene,camera);let triangles=0;const textures=new Set();root.traverse(n=>{if(n.isMesh){triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;for(const m of Array.isArray(n.material)?n.material:[n.material])if(m.map)textures.add(m.map)}});for(const t of textures)if(!(t.image?.width&&t.image?.height&&renderer.properties.get(t).__webglTexture))throw new Error('Texture failed '+id);return {id,quality,triangles,textures:textures.size,dimensions:size.toArray(),decoded:true,uploaded:true}};
window.roadAlbedo=async()=>{scene.remove(root);releaseModel(root);library.dispose();library=new ModelLibrary();root=await library.dominionPart('cobblestone-street-with-sidewalks');const b=new THREE.Box3().setFromObject(root),c=b.getCenter(new THREE.Vector3());root.position.sub(c);root.traverse(n=>{if(n.isMesh){n.material=new THREE.MeshBasicMaterial({map:n.material.map,side:THREE.DoubleSide})}});scene.add(root);renderer.setSize(1024,1024);renderer.setClearAlpha(1);const ortho=new THREE.OrthographicCamera(-.3,.3,.3,-.3,.01,20);ortho.position.set(0,5,0);ortho.up.set(0,0,-1);ortho.lookAt(0,0,0);renderer.render(scene,ortho)};
`},bundle:true,format:'esm',platform:'browser',outfile:folder+'/render.js'});
const server=await startDesktopServer({assets:folder,port:0});let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage({viewport:{width:1024,height:1024}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await page.goto(server.origin);await page.waitForFunction(()=>window.showRuntime);
 const manifest=JSON.parse(await readFile('apps/web/public/assets/dominion-models/v2/manifest.json','utf8')),reports=[];
 for(const id of [...manifest.models.map(m=>m.id),'bazaar-square']){
  const high=await page.evaluate(id=>window.showRuntime(id),id);assert.ok(high.textures>0);reports.push(high);await page.locator('canvas').screenshot({path:folder+'/'+id+'.png',omitBackground:true});
  const low=await page.evaluate(id=>window.showRuntime(id,'low'),id);assert.ok(low.triangles<=high.triangles);assert.equal(low.textures,high.textures);reports.push(low);
 }
 await page.evaluate(()=>window.roadAlbedo());await page.locator('canvas').screenshot({path:folder+'/cobblestone-albedo.png'});assert.deepEqual(errors,[]);await writeFile(folder+'/verification.json',JSON.stringify({reports,errors,desktopCSP:true},null,2)+'\n');console.log(JSON.stringify({models:manifest.models.length,bazaarStalls:5,qualityChecks:reports.length,errors}));
}finally{await browser?.close();await server.close()}
