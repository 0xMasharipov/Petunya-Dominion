import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {chromium,firefox} from '@playwright/test';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {encode,decode} from '../packages/protocol/src/msgpack.ts';
import {SCALE} from '../packages/content/src/index.ts';

// The built app uses real WebGL, local assets, and an authorized snapshot. No listening socket is needed.
test('built settlement renders people and stock advice; alerts act, snooze, recover and translate',async(t)=>{
 const firefoxDriver=process.env.PETUNYA_FIREFOX_DRIVER?(await import(process.env.PETUNYA_FIREFOX_DRIVER)).firefox:firefox;
 const browser=process.env.PETUNYA_BROWSER==='firefox'
  ?await firefoxDriver.launch({headless:process.env.PETUNYA_HEADED!=='1',firefoxUserPrefs:{'webgl.force-enabled':true,'webgl.enable-webgl2':true,'gfx.x11-egl.force-enabled':true,'gfx.webrender.software':true},...(process.env.PETUNYA_FIREFOX?{executablePath:process.env.PETUNYA_FIREFOX}:{})})
  :await chromium.launch({headless:true,...(process.env.PETUNYA_CHROMIUM?{executablePath:process.env.PETUNYA_CHROMIUM}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 t.after(()=>browser.close());
 const state=developedCampaign('settlement-visuals','Settlement visuals','verdant_strait',42,'verdant');state.status='running';
 const view=playerView(state,'seat-1'),settlement=view.settlements[0];
 view.status='running';view.seats[0].connected=true;
 settlement.inventory.available.fish=SCALE;settlement.inventory.available.bread=0;settlement.inventory.available.meat=0;settlement.inventory.available.planks=8*SCALE;settlement.inventory.available.stone=4*SCALE;
 for(const building of view.buildings)building.operating=building.kind==='sawmill'?'transport':'working';
 const baseUnit=view.units.find(u=>u.nationId===view.nation.id);
 for(const [i,kind]of ['militia','rifle_company','field_guns'].entries())view.units.push({...structuredClone(baseUnit),id:`visual-company-${i}`,kind,x:settlement.x+3+i*7,y:settlement.y-3,cargo:{},capacity:0,path:[],orders:[],founder:false});
 const errors=[],requests=[],commands=[];let channel;const root=path.resolve('apps/web/dist');await mkdir('artifacts',{recursive:true});
 const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage();
 page.on('pageerror',e=>{errors.push(e.message);console.error('Page error:',e.message)});page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.error('Browser error:',msg.text())}});
 page.on('requestfailed',request=>requests.push(request.url()));
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.pathname.startsWith('/api/')){const body=url.pathname==='/api/session'?{campaignId:view.id,seatId:view.seatId}:url.pathname==='/api/campaigns'?[]:{};await route.fulfill({json:body});return}
  const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
  if(!file.startsWith(root+path.sep)){await route.abort();return}
  try{const body=await readFile(file),ext=path.extname(file),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.gltf':'model/gltf+json','.bin':'application/octet-stream','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff'};await route.fulfill({body,contentType:types[ext]??'application/octet-stream'})}catch{await route.fulfill({status:404,body:'Missing fixture asset: '+url.pathname})}
 });
 await page.routeWebSocket('**/ws',ws=>{channel=ws;ws.onMessage(message=>commands.push(decode(new Uint8Array(message))));ws.send(Buffer.from(encode({type:'state',view}))) });
 const sendView=()=>channel.send(Buffer.from(encode({type:'state',view})));
 try{
  await page.goto('https://petunya.test/');await page.getByRole('button',{name:'Resume campaign',exact:true}).waitFor();if(process.env.PETUNYA_CAPTURE_ONLY==='1'){await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:'artifacts/settlement-menu-firefox.png'})}await page.getByRole('button',{name:'Resume campaign',exact:true}).click();await page.locator('.mp-world canvas').waitFor();
  await page.locator('.mp-stock-summary').waitFor();await page.getByText('Food · Stock critical',{exact:true}).waitFor();
  // Native cottage geometry no longer fetches an imported house model.
  await page.waitForFunction(()=>{const canvas=document.querySelector('.mp-world canvas');return canvas?.width>0&&!!canvas.getContext('webgl2')});
  await page.waitForTimeout(800);await page.screenshot({path:'artifacts/settlement-people-desktop.png'});
  if(process.env.PETUNYA_CAPTURE_ONLY==='1'){
   await page.screenshot({path:'artifacts/settlement-current-firefox.png'});
   await page.locator('.mp-stock-summary').click();await page.locator('.mp-stock-list').waitFor();await page.screenshot({path:'artifacts/settlement-stock-alerts-firefox.png'});await page.keyboard.press('Escape');
   await page.mouse.move(800,450);await page.mouse.wheel(0,-750);await page.waitForTimeout(800);await page.screenshot({path:'artifacts/settlement-people-closeup-firefox.png'});
   assert.deepEqual(errors,[]);return;
  }
  await page.getByRole('button',{name:'Open trade',exact:true}).click();assert.equal(await page.locator('.mp-drawer select').first().inputValue(),'fish');
  await page.getByRole('button',{name:'Close panel',exact:true}).click();await page.getByRole('button',{name:'Snooze this alert for two game minutes'}).click();assert.ok(!await page.getByText('Food · Stock critical',{exact:true}).isVisible());
  await page.locator('.mp-stock-summary').click();await page.locator('.mp-stock-list').getByRole('button',{name:'Inspect producer',exact:true}).click();await page.locator('.mp-inspector').waitFor();assert.ok(await page.locator('.mp-inspector').innerText().then(text=>text.includes('Sawmill')));
  await page.keyboard.press('Escape');
  settlement.inventory.available.fish=100*SCALE;settlement.inventory.available.planks=200*SCALE;settlement.inventory.available.stone=100*SCALE;view.time=140;sendView();await page.locator('.mp-stock-summary').waitFor({state:'detached'});
  settlement.inventory.available.fish=0;view.time=141;sendView();await page.getByText('Food · Out of stock',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Build producer',exact:true}).click();await page.locator('.mp-placement').waitFor();assert.match(await page.locator('.mp-placement').innerText(),/Fishing hut/);await page.getByRole('button',{name:'Find a site',exact:true}).click();await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Settings',exact:true}).click();await page.getByLabel('Language',{exact:true}).selectOption('tr');await page.getByRole('button',{name:'Paneli kapat',exact:true}).click();await page.getByText('Yiyecek · Stok tükendi',{exact:true}).waitFor();
  await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'artifacts/settlement-stock-mobile-tr.png'});
  await page.locator('.mp-stock-summary').click();await page.locator('.mp-stock-list').getByRole('button',{name:'Ticareti aç',exact:true}).click();assert.equal(await page.locator('.mp-drawer select').first().inputValue(),'fish');
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);assert.deepEqual(commands,[]);
 }finally{if(process.env.PETUNYA_CAPTURE_ONLY==='1')await page.screenshot({path:'artifacts/settlement-firefox-last-view.png',timeout:5000}).catch(()=>{});await context.close();await browser.close()}
});
