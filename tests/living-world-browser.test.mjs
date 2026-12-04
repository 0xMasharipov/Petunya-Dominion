import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {makeBuilding,event} from '../packages/simulation/src/state.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {applyCommand} from '../packages/simulation/src/commands.ts';
import {unrestFor} from '../packages/simulation/src/living-world.ts';
import {encode,decode} from '../packages/protocol/src/msgpack.ts';

test('living world panels, bank actions, private societies and event notifications work on desktop and mobile',{timeout:180000},async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  let state=developedCampaign('living-browser','Living world','crown_seas',42,'verdant');state.status='running';state.config.mode='solo';state.seats['seat-1'].connected=true;state.nations['nation-1'].age=3;state.world.pirates.revealed=true;
  const settlement=state.settlements['settlement-1'],bank=makeBuilding(state,settlement.id,'bank',settlement.x+20,settlement.y+20);state.buildings[bank.id]=bank;unrestFor(state,settlement);
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[],commands=[],root=path.resolve('apps/web/dist');page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>localStorage.setItem('petunya-quality','low'));
  await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.pathname.startsWith('/api/'))return route.fulfill({json:url.pathname==='/api/campaigns'?[{id:state.id,name:state.name,map:state.config.map,status:'running',seatId:'seat-1',compatible:true}]:{campaignId:state.id,seatId:'seat-1'}});const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));assert.ok(file.startsWith(root+path.sep));try{return route.fulfill({body:await readFile(file),contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.woff':'font/woff','.gltf':'model/gltf+json'}[path.extname(file)]??'application/octet-stream')})}catch{return route.fulfill({status:404,body:'Missing asset'})}});
  let publish;
  await page.routeWebSocket('**/ws',ws=>{publish=()=>ws.send(Buffer.from(encode({type:'state',view:playerView(state,'seat-1')})));ws.onMessage(m=>{const command=decode(new Uint8Array(m));commands.push(command.payload);const result=applyCommand(state,'seat-1',command);state=result.state;ws.send(Buffer.from(encode({type:'result',result:result.result})));publish()});publish()});
  await page.goto('https://petunya.test/');await page.getByRole('button',{name:'Continue',exact:true}).click();await page.locator('.pd-loading-screen').waitFor({state:'detached'});await mkdir('artifacts/living-world',{recursive:true});
  await page.getByRole('button',{name:'Treasury & loans',exact:true}).click();await page.getByRole('heading',{name:'The Merchant Charter',exact:true}).waitFor();await page.locator('.lw-bank img').waitFor();await page.getByRole('button',{name:/Citizen cooperative · 300 gold/}).click();await page.getByRole('button',{name:'Deposit',exact:true}).waitFor();await page.getByRole('button',{name:'Deposit',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.lw-bank')?.textContent.includes('Your deposit: 100'));assert.equal(state.world.bank.deposits['nation-1'],100000);await page.screenshot({path:'artifacts/living-world/finance.png'});
  await page.getByRole('button',{name:'Diplomacy',exact:true}).click();await page.getByRole('button',{name:/The Lantern Circle/}).click();await page.waitForFunction(()=>document.querySelector('.lw-section button[aria-pressed="true"]')?.textContent.includes('Lantern'));assert.equal(state.world.intrigue['nation-1'].society,'lantern');assert.equal(playerView(state,'seat-2').world.intrigue.society,null);
  await page.getByRole('button',{name:'Event log',exact:true}).click();await page.getByRole('heading',{name:'Decisions & discoveries'}).waitFor();await page.getByRole('heading',{name:'The pirate cove'}).waitFor();await page.screenshot({path:'artifacts/living-world/events.png'});
  state.world.unrest[settlement.id].value=100;state.world.unrest[settlement.id].phase='rebellion';event(state,'event.unrest_rebellion',['nation-1'],{settlement:'Dawn Harbor'});publish();await page.getByRole('alert').filter({hasText:'Rebellion in Dawn Harbor'}).waitFor();await page.screenshot({path:'artifacts/living-world/rebellion-notification.png'});
  await page.getByRole('button',{name:'Population & services',exact:true}).click();await page.getByRole('heading',{name:'Public order & city identity'}).waitFor();await page.locator('.pd-command-window').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));await page.setViewportSize({width:390,height:844});assert.ok(await page.locator('body').evaluate(el=>el.scrollWidth<=innerWidth));await page.screenshot({path:'artifacts/living-world/civic-mobile.png'});
  await page.getByRole('button',{name:'Settings',exact:true}).click();await page.getByLabel('Language',{exact:true}).selectOption('tr');await page.getByRole('button',{name:'Olay günlüğü',exact:true}).click();await page.getByRole('heading',{name:'Kararlar ve keşifler'}).waitFor();assert.ok(await page.locator('body').evaluate(el=>el.scrollWidth<=innerWidth));await page.screenshot({path:'artifacts/living-world/events-turkish-mobile.png'});
  assert.deepEqual(errors,[]);assert.ok(commands.some(p=>p.type==='bank_charter'));assert.ok(commands.some(p=>p.type==='bank_deposit'));assert.ok(commands.some(p=>p.type==='society_join'));
 }finally{await browser.close()}
});
