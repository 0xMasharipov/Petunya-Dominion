import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {makeBuilding,uid} from '../packages/simulation/src/state.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {harborPoint,seaPoint,isLand} from '../packages/content/src/maps.ts';
import {UNITS,NEW_BUILDING_IDS} from '../packages/content/src/index.ts';
import {encode,decode} from '../packages/protocol/src/msgpack.ts';

test('source buildings, named troops, fleet, cloud fog and camera controls render together',{timeout:180000},async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const state=developedCampaign('world-visuals','World upgrade','crown_seas',42,'verdant');state.status='running';state.config.mode='solo';state.nations['nation-1'].age=4;state.seats['seat-1'].connected=true;const t=state.settlements['settlement-1'];
  for(const [kind,dx,dy]of [['lighthouse',-25,-24],['granary',19,-22],['carpentry_workshop',28,11],['charcoal_kiln',-21,22],['observatory',17,24],['public_bathhouse',-16,-18],['steelworks',28,-15],['stables',-25,9],['flour_mill',-19,-35],['world_fair',30,27]]){const b=makeBuilding(state,t.id,kind,t.x+dx,t.y+dy);b.operating='working';state.buildings[b.id]=b}
  const seedUnit=Object.values(state.units).find(u=>u.nationId==='nation-1'),landUnits=Object.values(UNITS).filter(u=>!u.ship&&u.id!=='caravan');
  for(const [i,unit]of landUnits.entries()){const id=uid(state,'unit');state.units[id]={...structuredClone(seedUnit),id,kind:unit.id,x:t.x-12+(i%5)*5,y:t.y+17+Math.floor(i/5)*5,founder:false,cargo:{},capacity:0,health:unit.hp}}
  const sea=seaPoint(state.config.map,harborPoint(state.config.map,t)),slots=[];
  for(let y=sea.y-75;y<=sea.y+75;y+=23)for(let x=sea.x-75;x<=sea.x+75;x+=23)if([[0,0],[9,0],[-9,0],[0,9],[0,-9]].every(([dx,dy])=>!isLand(state.config.map,x+dx,y+dy))&&x>16&&y>16)slots.push({x,y});assert.ok(slots.length>=8);
  const ships=[];for(const [i,unit]of Object.values(UNITS).filter(u=>u.ship).entries()){const id=uid(state,'unit');state.units[id]={...structuredClone(seedUnit),id,kind:unit.id,...slots[i],founder:false,cargo:{},capacity:unit.cargo,health:unit.hp};ships.push(state.units[id])}
  const view=playerView(state,'seat-1'),session={campaignId:state.id,seatId:'seat-1'},root=path.resolve('apps/web/dist'),errors=[],failed=[],commands=[];await mkdir('artifacts/world-upgrade',{recursive:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
  await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.pathname.startsWith('/api/'))return route.fulfill({json:url.pathname==='/api/campaigns'?[{id:state.id,name:state.name,map:state.config.map,status:'running',seatId:'seat-1',compatible:true}]:session});const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));if(!file.startsWith(root+path.sep))return route.abort();try{const body=await readFile(file),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.gltf':'model/gltf+json','.bin':'application/octet-stream','.woff':'font/woff','.woff2':'font/woff2'};return route.fulfill({body,contentType:types[path.extname(file)]??'application/octet-stream'})}catch{return route.fulfill({status:404,body:'Missing asset'})}});
  await page.routeWebSocket('**/ws',ws=>{ws.onMessage(message=>commands.push(decode(new Uint8Array(message))));ws.send(Buffer.from(encode({type:'state',view})))});
  await page.goto('https://petunya.test/');await page.getByRole('button',{name:'Continue',exact:true}).click();await page.locator('.mp-world canvas').waitFor();await page.locator('.pd-loading-screen').waitFor({state:'detached',timeout:90000});
  await page.screenshot({path:'artifacts/world-upgrade/city-and-troops.png'});
  const angle=page.getByLabel('Camera angle',{exact:true});await page.getByRole('button',{name:'Rotate camera right',exact:true}).click();assert.equal(await angle.innerText(),'45°');await page.keyboard.press('q');assert.equal(await angle.innerText(),'0°');await page.keyboard.press('e');assert.equal(await angle.innerText(),'45°');await page.waitForTimeout(600);await page.screenshot({path:'artifacts/world-upgrade/camera-rotated.png'});
  await page.getByRole('button',{name:'Reset camera direction',exact:true}).click();assert.equal(await angle.innerText(),'0°');await page.mouse.move(600,500);await page.mouse.down({button:'middle'});await page.mouse.move(680,500,{steps:4});await page.mouse.up({button:'middle'});assert.ok(parseInt(await angle.innerText(),10)>0);await page.getByRole('button',{name:'Reset camera direction',exact:true}).click();
  await page.getByRole('button',{name:'Construction',exact:true}).click();await page.getByRole('textbox',{name:'Search buildings',exact:true}).fill('Lighthouse');const card=page.locator('.mp-building-card').filter({hasText:'Lighthouse'});await card.waitFor();assert.equal(await card.isEnabled(),true);assert.match(await card.innerText(),/120-tile/);await page.screenshot({path:'artifacts/world-upgrade/new-building-catalog.png'});await page.getByRole('button',{name:'Close panel',exact:true}).click();
  await page.getByRole('button',{name:'Armies & fleets',exact:true}).click();await page.getByRole('button',{name:/^Frigate ·/}).click();await page.mouse.move(720,500);await page.mouse.wheel(0,350);await page.waitForTimeout(700);await page.screenshot({path:'artifacts/world-upgrade/fleet-sea-clouds.png'});
  await page.getByRole('button',{name:'Rotate camera left',exact:true}).click();await page.waitForTimeout(600);await page.screenshot({path:'artifacts/world-upgrade/fleet-rotated.png'});
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);assert.equal(NEW_BUILDING_IDS.length,8);assert.equal(commands.length,0,'camera changes must remain local');const report={ok:true,errors,failed,landRoles:landUnits.length,shipClasses:ships.length,cameraAngle:await angle.innerText()};await writeFile('artifacts/world-upgrade/verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await browser.close()}
});
