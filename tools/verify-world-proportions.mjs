// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {build} from 'esbuild';
import {chromium} from '@playwright/test';
import {readFile,writeFile,mkdir,symlink} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';
import {startDesktopServer} from '../apps/desktop/src/server.mjs';
const out=path.resolve('artifacts/world-proportions');await mkdir(out,{recursive:true});
try{await symlink(path.resolve('apps/web/public/assets'),out+'/assets','dir')}catch(e){if(e.code!=='EEXIST')throw e}
await writeFile(out+'/index.html','<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style><script type="module" src="/render.js"></script>');
await build({stdin:{resolveDir:process.cwd(),contents:`
import * as THREE from 'three';import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';import {ModelLibrary} from './apps/web/src/campaign/models.ts';import {BUILDINGS} from './packages/content/src/index.ts';import {waterfront,loadHarborKit,PIER_DECK} from './apps/web/src/campaign/waterfront.ts';import {fitHarborPier,harborPierAsset} from './apps/web/src/campaign/harborScene.ts';import {fitImportedWaterfront} from './apps/web/src/campaign/importedModels.ts';import {harborPoint} from './packages/content/src/maps.ts';import {fitGeneratedUnit} from './apps/web/src/campaign/meshyRendering.ts';import {SuppliedRockBatch} from './apps/web/src/campaign/suppliedRocks.ts';import {releaseModel} from './apps/web/src/campaign/resources.ts';
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setSize(1000,800);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.append(renderer.domElement);
const scene=new THREE.Scene(),pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment(),environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;room.dispose();pmrem.dispose();
scene.add(new THREE.HemisphereLight('#fff8e9','#8b979b',1.4));const sun=new THREE.DirectionalLight('#fff7e9',2.2);sun.position.set(5,10,7);scene.add(sun);
const camera=new THREE.PerspectiveCamera(36,1.25,.01,100);let library,root;
function clear(){if(root){scene.remove(root);releaseModel(root);library?.dispose()}library=new ModelLibrary();root=new THREE.Group();scene.add(root);scene.background=null;renderer.setClearColor(0,0)}
function fitCamera(){root.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),distance=Math.max(...size.toArray())*1.8;camera.position.copy(center).add(new THREE.Vector3(.8,.6,1).normalize().multiplyScalar(distance));camera.lookAt(center)}
function report(){let triangles=0;const maps=new Set();root.traverseVisible(n=>{if(n.isMesh){triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;for(const m of Array.isArray(n.material)?n.material:[n.material])if(m.map)maps.add(m.map)}});for(const map of maps)if(!(map.image?.width&&map.image?.height&&renderer.properties.get(map).__webglTexture))throw new Error('Texture not uploaded');return {triangles,textures:maps.size,decoded:true,uploaded:true}}
async function previewHarbor(level){const b={kind:'trading_harbor',...harborPoint('crown_seas',{x:400,y:300}),orientation:0,level},group=new THREE.Group(),visual=fitImportedWaterfront(await library.meshyBuilding('trading_harbor',level),'crown_seas',b),kit=await loadHarborKit(n=>library.load(n)),quay=waterfront('crown_seas',b,kit,true,PIER_DECK);visual.position.y=PIER_DECK;group.add(visual,quay);const pier=fitHarborPier(await library.extraPart(harborPierAsset(level)),quay.userData.suppliedPier);quay.add(pier);quay.getObjectByName('harbor-head-fallback').visible=false;for(const placement of quay.userData.suppliedFingers??[]){const finger=fitHarborPier(await library.extraPart('lanternlit-harbor-pier'),placement);finger.name='supplied-harbor-finger';quay.add(finger)}const fallback=quay.getObjectByName('harbor-finger-fallback');if(fallback)fallback.visible=false;return group}
window.asset=async(id,quality)=>{clear();library.dispose();library=new ModelLibrary(undefined,quality);root.add(id.startsWith('working-harbor')?await previewHarbor(Number(id.split('-').at(-1))||1):id==='ancient-temple'?library.normalize(await library.meshyBuilding('ancient_temple'),...BUILDINGS.ancient_temple.size):id==='bazaar-square'?await library.meshyBuilding('bazaar_square'):await library.extraPart(id));fitCamera();await renderer.compileAsync(scene,camera);renderer.render(scene,camera);return report()};
window.comparison=async()=>{clear();
 const bazaar=await library.meshyBuilding('bazaar_square');bazaar.position.set(-5,0,4);root.add(bazaar);const temple=library.normalize(await library.meshyBuilding('ancient_temple'),...BUILDINGS.ancient_temple.size);temple.position.set(4,0,-9);root.add(temple);
 for(const [i,level]of [1,2,3].entries()){const raw=await library.meshyBuilding('residence',level,0,i),house=library.normalize(raw,2*raw.userData.fitScale,2*raw.userData.fitScale);house.position.set(-7+i*3,0,-4);root.add(house)}
 for(const [i,kind]of ['citizen_man','citizen_woman','line_infantry'].entries()){const asset=kind==='line_infantry'?await library.meshyUnit(kind):await library.citizen(kind),person=fitGeneratedUnit(asset.model,kind);person.position.set(-1+i,0,0);root.add(person)}
 for(const [i,kind]of ['field_guns','siege_battery'].entries()){const asset=await library.meshyUnit(kind),gun=fitGeneratedUnit(asset.model,kind);gun.position.set(4.2,0,-1+i*2);root.add(gun)}
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(30,34),new THREE.MeshStandardMaterial({color:'#69785a',roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.set(0,-.02,-3);root.add(ground);
 fitCamera();await renderer.compileAsync(scene,camera);renderer.render(scene,camera);return report()};
window.minerals=async()=>{clear();const ore=await library.extraPart('ironstone-outcrop'),stone=await library.extraPart('tall-rock');
 for(const [i,kind]of ['stone','coal','iron','gold','gems','copper'].entries()){const batch=new SuppliedRockBatch(kind==='stone'?stone:ore,1,kind);batch.place(0,(i%3)*2,0,Math.floor(i/3)*2,1.7,0);batch.finish(1);root.add(batch.group)}
 fitCamera();await renderer.compileAsync(scene,camera);renderer.render(scene,camera);return report()};
`},bundle:true,format:'esm',platform:'browser',outfile:out+'/render.js'});
const server=await startDesktopServer({assets:out,port:0});let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1000,height:800}}),errors=[];page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await page.goto(server.origin);await page.waitForFunction(()=>window.asset);
 const manifestPath='apps/web/public/assets/dominion-extras/v1/manifest.json',manifest=JSON.parse(await readFile(manifestPath,'utf8')),reports=[];
 const wanted=process.argv.find(a=>a.startsWith('--only='))?.slice(7).split(',');
 const selected=[...manifest.models.map(m=>m.id),'bazaar-square','ancient-temple','working-harbor','working-harbor-1','working-harbor-2','working-harbor-3'].filter(id=>!wanted||wanted.includes(id));
 for(const id of selected){
  const high=await page.evaluate(id=>window.asset(id,'high'),id);assert.ok(high.textures>0);reports.push({id,quality:'high',...high});await page.locator('canvas').screenshot({path:out+'/'+id+'.png',omitBackground:true});
  const low=await page.evaluate(id=>window.asset(id,'low'),id);assert.ok(low.triangles<=high.triangles);assert.equal(low.textures,high.textures);reports.push({id,quality:'low',...low});console.log(JSON.stringify({id,high:high.triangles,low:low.triangles,textures:high.textures}));
 }
 await page.evaluate(()=>window.comparison());await page.locator('canvas').screenshot({path:out+'/scale-comparison.png',omitBackground:true});await page.evaluate(()=>window.minerals());await page.locator('canvas').screenshot({path:out+'/mineral-deposits.png',omitBackground:true});assert.deepEqual(errors,[]);
 manifest.rendererVerification={reports:[...(manifest.rendererVerification?.reports??[]).filter(r=>!selected.includes(r.id)),...reports],errors,desktopCSP:true};await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');await writeFile(out+'/verification.json',JSON.stringify({reports,errors,desktopCSP:true},null,2)+'\n');console.log(JSON.stringify({qualityChecks:reports.length,errors}));
}finally{await browser?.close();await server.close()}
