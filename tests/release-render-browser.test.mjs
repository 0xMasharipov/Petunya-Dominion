import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {build} from 'esbuild';
import {chromium} from '@playwright/test';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';

test('high and low retain textured civic models and independently animated citizens',{timeout:240000},async()=>{
 const bundle=await build({stdin:{contents:`import * as THREE from 'three';import {CampaignWorld} from './apps/web/src/campaign/world.ts';globalThis.boot=async(view,quality)=>{const noop=()=>{};const w=globalThis.world=new CampaignWorld(document.body,view.config.map,{click:noop,order:noop,select:noop,placement:noop,road:noop},quality,view.config.seed);w.update(view);w.center(view.settlements[0]);await w.prepare();w.renderer.setAnimationLoop(null);};globalThis.size=o=>new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());`,resolveDir:process.cwd()},bundle:true,format:'iife',platform:'browser',write:false});
 const state=developedCampaign('release-render','Civic quarter','crown_seas',42,'verdant');state.status='running';state.time=1100;
 const hall=Object.values(state.buildings).find(b=>b.nationId==='nation-1'&&b.kind==='town_hall');hall.paving='marble';
 const view=playerView(state,'seat-1'),errors=[],missing=[],root=path.resolve('apps/web/dist');await mkdir('artifacts/release-v040',{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(180000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<style>html,body{margin:0;width:100%;height:100%;overflow:hidden}</style><script src="/test.js"></script>'});if(url.pathname==='/test.js')return route.fulfill({contentType:'text/javascript',body:Buffer.from(bundle.outputFiles[0].contents)});const file=path.resolve(root,'.'+url.pathname);assert.ok(file.startsWith(root+path.sep));try{return route.fulfill({body:await readFile(file),contentType:({'.glb':'model/gltf-binary','.gltf':'model/gltf+json','.webp':'image/webp','.png':'image/png'}[path.extname(file)]??'application/octet-stream')})}catch{missing.push(url.pathname);return route.fulfill({status:404,body:'Missing'})}});
  await page.goto('https://petunya.test/');const reports=[];
  for(const quality of ['high','low']){
   await page.evaluate(async({view,quality})=>{if(globalThis.world)globalThis.world.dispose();await globalThis.boot(view,quality)},{view,quality});
   const report=await page.evaluate(({id,quality})=>{const w=globalThis.world;let triangles=0,textures=0;const hall=w.meshes.get(id);hall.traverse(n=>{if(n.isMesh){triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;for(const m of Array.isArray(n.material)?n.material:[n.material])if(m.map)textures++}});
    const crowd=w.citizens,walker=crowd.walkers[0],second=crowd.walkers[1];if(!walker||!second)throw new Error('Generated citizens did not load');const bone=walker.model.getObjectByName('LeftUpLeg')??walker.model.getObjectByName('mixamorigLeftUpLeg'),before=bone?.quaternion.toArray(),start=walker.action.time;
    w.previousFrame=performance.now()-40;w.frame(performance.now());const moving=walker.action.time!==start,changed=bone&&before.some((n,i)=>Math.abs(n-bone.quaternion.toArray()[i])>1e-7);const size=globalThis.size(walker.root);w.view.status='paused';const paused=walker.action.time;w.previousFrame=performance.now()-40;w.frame(performance.now());const frozen=walker.action.time===paused;
    w.inspect({x:w.view.settlements[0].x,y:w.view.settlements[0].y,zoom:32,angle:Math.PI/4});w.frame(performance.now());return {quality,triangles,textures,shadows:w.renderer.shadowMap.enabled,walkers:crowd.walkers.length,moving,changed:!!changed,frozen,height:size.y,independent:walker.mixer!==second.mixer,paving:!!hall.getObjectByName('civic-courtyard-marble'),templates:w.models.templates().length};
   },{id:hall.id,quality});reports.push(report);console.log(JSON.stringify(report));await page.screenshot({path:`artifacts/release-v040/civic-quarter-${quality}.png`});
  }
  assert.equal(reports[0].shadows,true);assert.equal(reports[1].shadows,false);assert.ok(reports[1].triangles<reports[0].triangles,'low removes polygons from the same civic model');for(const r of reports){assert.ok(r.textures>0);assert.ok(r.walkers>0&&r.moving&&r.changed&&r.frozen&&r.independent&&r.paving);assert.ok(r.height>.3&&r.height<.6)}assert.deepEqual(missing,[]);assert.deepEqual(errors,[]);await writeFile('artifacts/release-v040/render-verification.json',JSON.stringify({reports,errors,missing},null,2)+'\n');await page.evaluate(()=>globalThis.world.dispose());
 }finally{await browser.close()}
});
