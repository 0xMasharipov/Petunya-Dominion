import * as THREE from 'three';
import {Landscape} from '../apps/web/src/campaign/environment.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {makeBuilding} from '../packages/simulation/src/state.ts';
import {encode,decode} from '../packages/protocol/src/msgpack.ts';
import {SCALE} from '../packages/content/src/index.ts';

test('Dominion developed settlement loads modular models, exposes upgrade deficits and supports Turkish',async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const state=developedCampaign('dominion-visuals','Dominion browser','crown_seas',42,'verdant');state.status='running';state.config.mode='solo';state.seats['seat-1'].connected=true;
  const capital=Object.values(state.settlements).find(s=>s.nationId==='nation-1');state.nations['nation-1'].age=2;state.nations['nation-1'].happiness=65;
  for(const [kind,dx,dy]of [['sheep_farm',17,-23],['cattle_farm',-25,-20],['tavern',21,15]]){const b=makeBuilding(state,capital.id,kind,capital.x+dx,capital.y+dy);state.buildings[b.id]=b}
  const view=playerView(state,'seat-1'),session={campaignId:state.id,seatId:'seat-1'},root=path.resolve('apps/web/dist'),errors=[],failed=[],commands=[];await mkdir('artifacts/dominion',{recursive:true});
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());if(url.pathname.startsWith('/api/')){const data=url.pathname==='/api/campaigns'?[{id:state.id,name:state.name,map:state.config.map,status:'running',seatId:'seat-1',compatible:true}]:session;return route.fulfill({json:data})}
   const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));if(!file.startsWith(root+path.sep))return route.abort();
   try{const body=await readFile(file),type={'.html':'text/html','.js':'text/javascript','.css':'text/css','.gltf':'model/gltf+json','.bin':'application/octet-stream','.png':'image/png','.webp':'image/webp','.fbx':'application/octet-stream','.woff2':'font/woff2','.woff':'font/woff'}[path.extname(file)]??'application/octet-stream';return route.fulfill({body,contentType:type})}catch{return route.fulfill({status:404,body:'Missing test asset'})}
  });
  await page.routeWebSocket('**/ws',ws=>{ws.onMessage(message=>commands.push(decode(new Uint8Array(message))));ws.send(Buffer.from(encode({type:'state',view}))) });
  await page.goto('https://petunya.test/');await page.getByRole('button',{name:'Continue',exact:true}).click();await page.locator('.mp-world canvas').waitFor();
  // Source FBX animals and KayKit props are fetched by the real renderer.
  await page.locator('.pd-loading-screen').waitFor({state:'detached'});
  await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('animal_sheep.fbx'))&&performance.getEntriesByType('resource').some(r=>r.name.includes('animal_cow.fbx')));await page.waitForTimeout(1200);
  await page.mouse.move(720,500);await page.mouse.wheel(0,-600);await page.waitForTimeout(250);
  await page.screenshot({path:'artifacts/dominion/developed-settlement.png'});
  const zoom=100*Math.exp(-.6),landscape=new Landscape(view.config.map);landscape.setBuildings(view.buildings);const camera=new THREE.PerspectiveCamera(45,1440/900,.5,3000),height=landscape.height(capital.x,capital.y);camera.position.set(capital.x+zoom*.25,height+zoom,capital.y+zoom*.9);camera.lookAt(capital.x,height,capital.y);camera.updateMatrixWorld();
  const home=view.buildings.find(b=>b.kind==='residence'&&b.nationId===view.nation.id),center={x:home.x+1,y:home.y+1},point=new THREE.Vector3(center.x,landscape.surfaceHeight(center.x,center.y)+.6,center.y).project(camera);await page.mouse.click((point.x+1)*720,(1-point.y)*450);
  await page.locator('.pd-building-actions').waitFor();assert.match(await page.locator('.pd-building-actions').innerText(),/Garments/);assert.match(await page.locator('.pd-building-actions').innerText(),/65% \/ 70%/);await page.waitForTimeout(300);await page.screenshot({path:'artifacts/dominion/building-upgrade-costs.png',animations:'disabled'});await page.locator('.mp-inspector .mp-panel-heading button').click();
  landscape.terrain.geometry.dispose();landscape.terrain.material.dispose();landscape.shore.dispose();
  await page.getByRole('button',{name:'Population & services',exact:true}).click();
  const requirements=page.locator('.pd-upgrade').first();await requirements.waitFor();assert.match(await requirements.innerText(),/Resources are paid from your capital/);assert.match(await requirements.innerText(),/6,000/);assert.match(await requirements.innerText(),/Steel/);assert.equal(await requirements.getByRole('button').isDisabled(),true);
  await page.waitForTimeout(250);await page.screenshot({path:'artifacts/dominion/upgrade-costs.png',animations:'disabled'});await page.getByRole('button',{name:'Close panel',exact:true}).click();
  await page.getByRole('button',{name:'Discoveries',exact:true}).click();assert.ok(await page.locator('.pd-research-choice').count()>0);assert.match(await page.locator('.pd-research-choice').filter({has:page.getByText('Improved Furnaces',{exact:true})}).innerText(),/Requires: Forestry/);
  await page.getByRole('button',{name:'Close panel',exact:true}).click();await page.getByRole('button',{name:'Settings',exact:true}).click();await page.getByLabel('Language',{exact:true}).selectOption('tr');await page.getByRole('button',{name:'Paneli kapat',exact:true}).click();await page.getByRole('button',{name:'Nüfus ve hizmetler',exact:true}).click();assert.match(await page.locator('.pd-upgrade').first().innerText(),/Bedel · mevcut \/ gerekli/);await page.waitForTimeout(250);await page.screenshot({path:'artifacts/dominion/upgrade-costs-tr.png'});
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);console.log(JSON.stringify({errors,failed,commands:commands.length}));
 }finally{await browser.close()}
});
