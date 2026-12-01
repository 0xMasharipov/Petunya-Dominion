import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {build} from 'esbuild';
import {chromium} from '@playwright/test';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {makeBuilding,uid} from '../packages/simulation/src/state.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {BUILDINGS,UNITS} from '../packages/content/src/index.ts';
import {shoreFacing,isLand} from '../packages/content/src/maps.ts';

test('generated models render in the campaign and infantry animation follows authoritative movement',{timeout:240000},async()=>{
 const bundle=await build({stdin:{contents:`import * as THREE from 'three'; import {CampaignWorld} from './apps/web/src/campaign/world.ts'; globalThis.modelSize=o=>new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); globalThis.modelHeight=o=>globalThis.modelSize(o).y; globalThis.boot=async(view)=>{ const noop=()=>{}; const world=globalThis.world=new CampaignWorld(document.body,view.config.map,{click:noop,order:noop,select:noop,placement:noop,road:noop},'high',view.config.seed); world.update(view); world.center(view.settlements[0]); await world.prepare(); };`,resolveDir:process.cwd()},bundle:true,format:'iife',platform:'browser',write:false});
 const state=developedCampaign('meshy-browser','Meshy models','crown_seas',42,'verdant');state.status='running';state.time=1200;state.world.pirates.revealed=true;
 const t=state.settlements['settlement-1'],bank=makeBuilding(state,t.id,'bank',t.x+15,t.y+15);state.buildings[bank.id]=bank;
 const port=Object.values(state.buildings).find(b=>b.kind==='trading_harbor'&&b.nationId==='nation-1'),[fw,fd]=BUILDINGS.fishing_hut.size;let fishery;
 for(let dy=-12;dy<=12&&!fishery;dy+=4)for(let dx=-12;dx<=12&&!fishery;dx+=4){const x=port.x+dx,y=port.y+dy;if(Math.hypot(dx,dy)>7&&isLand(state.config.map,x+fw/2,y+fd/2)&&shoreFacing(state.config.map,x,y,fw,fd,9))fishery=makeBuilding(state,t.id,'fishing_hut',x,y)}assert.ok(fishery);state.buildings[fishery.id]=fishery;
 const mill=makeBuilding(state,t.id,'flour_mill',t.x+6,t.y+25),pole=makeBuilding(state,t.id,'flagpole',t.x+14,t.y+25);mill.operating='working';state.buildings[mill.id]=mill;state.buildings[pole.id]=pole;const well=Object.values(state.buildings).find(b=>b.kind==='well'&&b.nationId==='nation-1');
 const seed=Object.values(state.units).find(u=>u.nationId==='nation-1'),kinds=['militia','line_infantry','rifle_company','skirmishers','engineers','forester_rifles','mounted_guard','field_guns'];
 const ids=[];for(const [i,kind]of kinds.entries()){const id=uid(state,'unit');ids.push(id);state.units[id]={...structuredClone(seed),id,kind,x:t.x-14+i*4,y:t.y+16,health:UNITS[kind].hp,founder:false,path:[{x:t.x-14+i*4,y:t.y+20}],orders:[],cargo:{}}}
 const view=playerView(state,'seat-1'),root=path.resolve('apps/web/dist'),errors=[],failed=[],requested=new Set();await mkdir('artifacts/meshy',{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(180000);page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
  await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}</style><script src="/__meshy-test.js"></script>'});if(url.pathname==='/__meshy-test.js')return route.fulfill({contentType:'text/javascript',body:Buffer.from(bundle.outputFiles[0].contents)});
   const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));assert.ok(file.startsWith(root+path.sep));if(url.pathname.includes('/meshy/')||url.pathname.includes('/imported-meshy/'))requested.add(url.pathname);
   try{return route.fulfill({body:await readFile(file),contentType:({'.gltf':'model/gltf+json','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'}[path.extname(file)]??'application/octet-stream')})}catch{failed.push(url.pathname);return route.fulfill({status:404,body:'Missing asset'})}
  });
  await page.goto('https://petunya.test/');console.log('Campaign renderer harness loaded');await page.evaluate(view=>globalThis.boot(view),view);console.log('Campaign assets prepared');
  const inspection=await page.evaluate(({bankId,ids,millId,poleId,wellId})=>{
   const w=globalThis.world,units=ids.map(id=>{const g=w.unitMeshes.get(id),a=g.userData.meshyAnimation;let skins=0;g.traverse(n=>{if(n.isSkinnedMesh)skins++});return {id,generated:!!g.userData.meshyModel,skins,height:globalThis.modelHeight(g.userData.meshyModel),animation:a?.action.getClip().name??null,time:a?.action.time??null}});
   let flag;w.meshes.get(poleId).traverse(n=>{if(n.userData.dynamicFlag)flag=n});let generatedBank=false;w.meshes.get(bankId).traverse(n=>{if(n.userData.meshy)generatedBank=true});return {generatedBank,bankHeight:globalThis.modelHeight(w.meshes.get(bankId)),units,coveChildren:w.pirateBase.children.length,templates:w.models.templates().length,windmill:!!w.meshes.get(millId).getObjectByName('windmill-tower'),flagBody:!!flag?.getObjectByName('flag-body')?.userData.meshy,editableFlag:!!flag?.getObjectByName('animated-banner')?.material.map.isCanvasTexture,wellWidth:globalThis.modelSize(w.meshes.get(wellId)).x};
  },{bankId:bank.id,ids,millId:mill.id,poleId:pole.id,wellId:well.id});
  assert.equal(inspection.generatedBank,true);assert.ok(inspection.bankHeight<10);assert.equal(inspection.coveChildren,1);assert.ok(inspection.units.every(u=>u.generated));assert.ok(inspection.units.slice(0,6).every(u=>u.skins>0&&u.animation?.includes('walking')&&u.height>1&&u.height<2.4),JSON.stringify(inspection.units));
  assert.equal(inspection.windmill,true);assert.equal(inspection.flagBody,true);assert.equal(inspection.editableFlag,true);assert.ok(inspection.wellWidth<BUILDINGS.well.size[0]*.55);
  const supplied=await page.evaluate(({portId,fisheryId})=>{const w=globalThis.world,hasImported=root=>{let present=false;root.traverse(node=>{if(node.userData.importedMeshy)present=true});return present};return {harbor:!!w.meshes.get(portId).getObjectByName('imported-waterfront'),fishShop:hasImported(w.meshes.get(fisheryId)),pirateTavern:hasImported(w.pirateBase),fishingBoat:!!w.meshes.get(fisheryId).getObjectByName('imported-moored-boat')}},{portId:port.id,fisheryId:fishery.id});assert.deepEqual(supplied,{harbor:true,fishShop:true,pirateTavern:true,fishingBoat:true});
  const animation=await page.evaluate(id=>{
   const w=globalThis.world,g=w.unitMeshes.get(id),a=g.userData.meshyAnimation;w.renderer.setAnimationLoop(null);const bone=a.root.getObjectByName('LeftUpLeg'),before=bone.quaternion.toArray(),start=a.action.time;w.previousFrame=performance.now()-40;w.frame(performance.now());const after=bone.quaternion.toArray(),advanced=a.action.time>start;
   w.view.units.find(u=>u.id===id).path=[];w.previousFrame=performance.now()-40;w.frame(performance.now());const paused=a.action.paused,time=a.action.time;w.previousFrame=performance.now()-40;w.frame(performance.now());return {advanced,boneChanged:before.some((v,i)=>Math.abs(v-after[i])>1e-7),paused,timeStable:a.action.time===time};
  },ids[0]);
  assert.deepEqual(animation,{advanced:true,boneChanged:true,paused:true,timeStable:true});
  const machinery=await page.evaluate(id=>{const w=globalThis.world,root=w.meshes.get(id),rotor=root.getObjectByName('windmill'),tower=root.getObjectByName('windmill-tower'),old=rotor.rotation.z,fixed=tower.matrixWorld.toArray();w.previousFrame=performance.now()-40;w.frame(performance.now());const rotates=rotor.rotation.z!==old,towerFixed=fixed.every((n,i)=>Math.abs(n-tower.matrixWorld.elements[i])<1e-8);w.view.status='paused';const pausedAngle=rotor.rotation.z;w.previousFrame=performance.now()-40;w.frame(performance.now());const pauseStops=rotor.rotation.z===pausedAngle;w.view.status='running';w.view.buildings.find(b=>b.id===id).operating='no_input';w.previousFrame=performance.now()-40;w.frame(performance.now());const idleStops=rotor.rotation.z===pausedAngle;w.view.buildings.find(b=>b.id===id).operating='working';return {rotates,towerFixed,pauseStops,idleStops}},mill.id);assert.deepEqual(machinery,{rotates:true,towerFixed:true,pauseStops:true,idleStops:true});
  await page.screenshot({path:'artifacts/meshy/campaign-models.png'});
  await page.evaluate(({x,y})=>{const w=globalThis.world;w.center({x,y});w.zoom=27;w.frame(performance.now())},{x:mill.x+4,y:mill.y+2});await page.screenshot({path:'artifacts/meshy/windmill-and-flags.png'});
  await page.evaluate(({x,y})=>{const w=globalThis.world;w.inspect({x,y,zoom:29,angle:Math.PI});w.frame(performance.now())},{x:(port.x+fishery.x)/2+3,y:(port.y+fishery.y)/2+2});await page.screenshot({path:'artifacts/meshy/imported-harbor.png'});
  await page.evaluate(({x,y})=>{const w=globalThis.world;w.inspect({x,y,zoom:18,angle:Math.PI});w.frame(performance.now())},{x:fishery.x+2,y:fishery.y+2});await page.screenshot({path:'artifacts/meshy/imported-fishery.png'});
  await page.evaluate(()=>{const w=globalThis.world;w.center({x:w.view.world.pirates.x,y:w.view.world.pirates.y});w.zoom=48;w.frame(performance.now())});await page.screenshot({path:'artifacts/meshy/pirate-hideout.png'});
  assert.ok(requested.has('/assets/meshy/v1/buildings/bank.glb'));assert.ok(requested.has('/assets/meshy/v2/harbor.glb'));assert.ok(requested.has('/assets/meshy/v2/citizen_man-walking.glb'));assert.ok(requested.has('/assets/meshy/v2/line_infantry-walking.glb'));for(const file of ['harbor-fish-shop','fishing-boat','skull-harbor-tavern'])assert.ok(requested.has('/assets/imported-meshy/v1/'+file+'.glb'));assert.ok(requested.has('/assets/meshy/v1/animations/militia-walking.glb'));assert.deepEqual(failed,[]);assert.deepEqual(errors,[]);
  await page.evaluate(()=>globalThis.world.dispose());
  const report={ok:true,inspection,animation,machinery,supplied,requested:[...requested].sort(),errors,failed};await writeFile('artifacts/meshy/verification.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await browser.close()}
});
