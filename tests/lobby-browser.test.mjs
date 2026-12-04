import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from '@playwright/test';
const base=process.env.PETUNYA_TEST_URL??'http://127.0.0.1:5173';
test('two browsers discover a private room, configure flags and join it with the shared room code',{timeout:180000},async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});const errors=[];await mkdir('artifacts/release-v040',{recursive:true});
 try{
  const contexts=await Promise.all([browser.newContext({viewport:{width:1440,height:1000}}),browser.newContext({viewport:{width:1440,height:1000}})]);
  for(const c of contexts)await c.addInitScript(()=>{localStorage.setItem('petunya-language','en');localStorage.setItem('petunya-quality','low');localStorage.setItem('petunya-inspect','1')});
  const [host,guest]=await Promise.all(contexts.map(c=>c.newPage()));for(const page of [host,guest]){page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message))}
  console.log('Creating private lobby');await host.goto(base);await host.getByRole('button',{name:'Create campaign',exact:true}).click();await host.getByRole('button',{name:'Multiplayer',exact:true}).click();
  const name='Harbor friends '+Date.now();await host.getByRole('textbox',{name:'Campaign name',exact:true}).fill(name);await host.getByRole('textbox',{name:'Nation name',exact:true}).fill('Olive Republic');await host.getByLabel('Flag pattern',{exact:true}).selectOption('cross');await host.getByLabel('Room access',{exact:true}).selectOption('private');await host.getByRole('button',{name:'Create room',exact:true}).click();await host.getByRole('heading',{name:'Campaign lobby'}).waitFor();assert.ok(await host.getByText('Olive Republic',{exact:true}).count());
  const code=(await host.getByLabel('Room code',{exact:true}).textContent()).replace(/\s/g,'');assert.match(code,/^[A-HJ-NP-Z2-9]{9}$/);assert.equal(await host.getByRole('button',{name:'Create invitation'}).count(),0);
  const bg=await host.locator('.pd-lobby-scene').evaluate(e=>getComputedStyle(e).backgroundImage);assert.match(bg,/harbor-room.webp/);await host.screenshot({path:'artifacts/release-v040/lobby-host.png'});
  console.log('Discovering room as guest');await guest.goto(base);await guest.getByRole('button',{name:'Multiplayer',exact:true}).click();await guest.getByRole('heading',{name:'Open rooms'}).waitFor();const room=guest.locator('.pd-rooms button').filter({hasText:name});await room.click();await guest.getByText('is private. Ask its host for the room code.').waitFor();assert.equal(await guest.locator('.pd-room-join').count(),0);await guest.getByRole('textbox',{name:'Nation name',exact:true}).fill('Copper Fleet');
  const entry=guest.getByRole('textbox',{name:'Join with a room code',exact:true}),join=guest.locator('.pd-room-code-entry').getByRole('button',{name:'Join',exact:true});assert.ok(await join.isDisabled());
  const wrong=code.slice(0,8)+(code[8]==='A'?'B':'A');await entry.fill(wrong);await join.click();await guest.getByRole('alert').filter({hasText:'room code is not valid'}).waitFor();await guest.screenshot({path:'artifacts/release-v040/room-code-entry.png'});
  await entry.fill(code.toLowerCase());assert.equal(await entry.inputValue(),code.replace(/(.{3})(?=.)/g,'$1 '));await entry.press('Enter');await guest.getByRole('heading',{name:'Campaign lobby'}).waitFor();await host.getByText('Copper Fleet',{exact:true}).waitFor();assert.equal((await guest.getByLabel('Room code',{exact:true}).textContent()).replace(/\s/g,''),code);await guest.screenshot({path:'artifacts/release-v040/lobby-guest.png'});
  console.log('Starting both players');await host.getByRole('button',{name:'Ready',exact:true}).click();await guest.getByRole('button',{name:'Ready',exact:true}).click();await host.getByRole('button',{name:'Begin campaign'}).click();
  for(const page of [host,guest]){await page.locator('.mp-world canvas').waitFor();await page.waitForFunction(()=>window.petunyaWorld?.view?.status==='running',{},{timeout:120000})}
  // Exercise the guest's real placement tool after founding, independent of host inventory.
  console.log('Founding guest port');await guest.getByRole('button',{name:'Found port here',exact:true}).click();await guest.waitForFunction(()=>window.petunyaWorld?.view?.settlements.length===1);
  await guest.waitForFunction(()=>window.petunyaWorld?.view?.buildings.some(b=>b.kind==='trading_harbor'&&!b.construction),{},{timeout:60000});
  await guest.getByRole('button',{name:'Civic center',exact:true}).click();await guest.waitForFunction(()=>window.petunyaWorld?.buildKind==='town_hall');
  const point=await guest.evaluate(()=>{const w=window.petunyaWorld,t=w.view.settlements[0];return {x:w.target.x,y:w.target.z,nation:w.view.nation.id,settlement:t.id,selected:w.placementSettlementId}});assert.equal(point.selected,point.settlement);assert.ok(point.nation.endsWith('2'));await guest.screenshot({path:'artifacts/release-v040/guest-civic-placement.png'});
  const click=await guest.evaluate(()=>{const w=window.petunyaWorld,x=w.target.x+.5,z=w.target.z+.5,p=w.ghost.position.clone().set(x,w.landscape.surfaceHeight(x,z),z).project(w.camera),rect=w.renderer.domElement.getBoundingClientRect();return {x:rect.left+(p.x+1)*rect.width/2,y:rect.top+(1-p.y)*rect.height/2}});await guest.mouse.click(click.x,click.y);await guest.waitForFunction(()=>window.petunyaWorld.view.buildings.some(b=>b.nationId===window.petunyaWorld.view.nation.id&&b.kind==='town_hall'));console.log('Guest placed civic center');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
});
