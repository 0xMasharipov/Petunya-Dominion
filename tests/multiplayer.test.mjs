import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from '@playwright/test';
import * as THREE from 'three';
import {decode} from '../packages/protocol/src/msgpack.ts';
import {applyViewDelta} from '../packages/protocol/src/view-delta.ts';
const base=process.env.PETUNYA_TEST_URL??'http://127.0.0.1:5173';
test('four browsers start with one ship, found ports, build, reconnect and manage in Turkish',async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.PETUNYA_CHROMIUM?{executablePath:process.env.PETUNYA_CHROMIUM}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const contexts=[],pages=[],views=new Map(),errors=[];await mkdir('artifacts',{recursive:true});
 try{
  async function client(index){const context=await browser.newContext({viewport:{width:1440,height:900}});contexts.push(context);const page=await context.newPage();pages.push(page);page.on('pageerror',e=>errors.push(e.message));page.on('websocket',ws=>ws.on('framereceived',frame=>{if(typeof frame.payload==='string')return;const message=decode(new Uint8Array(frame.payload));if(message.type==='state')views.set(index,message.view);if(message.type==='patch')views.set(index,applyViewDelta(views.get(index),message.delta))}));return page}
  async function until(predicate,timeout=10000){const start=Date.now();while(!predicate()){if(Date.now()-start>timeout)throw new Error('Timed out waiting for authoritative state');await pages[0].waitForTimeout(30)}}
  const host=await client(0);await host.goto(base);
  await host.getByRole('button',{name:'Create campaign',exact:true}).click();await host.getByRole('textbox',{name:'Campaign name',exact:true}).fill('Ship-first browser acceptance');
  await host.getByLabel('Starting age',{exact:true}).selectOption('1');await host.getByLabel('Starting supplies',{exact:true}).selectOption('standard');
  const created=host.waitForResponse(r=>r.url().endsWith('/api/campaigns')&&r.request().method()==='POST');await host.getByRole('button',{name:'Create private campaign'}).click();const credentials=await (await created).json();await host.getByRole('heading',{name:'Campaign lobby'}).waitFor();
  for(let i=1;i<4;i++){const response=await host.request.post(base+'/api/invitations',{headers:{origin:new URL(base).origin},data:{seatId:`seat-${i+1}`}});assert.equal(response.status(),201);const invitation=await response.json(),page=await client(i);await page.goto(invitation.url);await page.getByRole('button',{name:'Connect',exact:true}).click();await page.getByRole('heading',{name:'Campaign lobby'}).waitFor()}
  for(const page of pages)await page.getByRole('button',{name:'Ready',exact:true}).click();await host.getByRole('button',{name:'Begin campaign'}).click();
  for(const page of pages)await page.locator('.mp-world canvas').waitFor();await until(()=>views.size===4&&[...views.values()].every(v=>v.status==='running'));
  assert.equal(new Set([...views.values()].map(v=>v.id)).size,1);assert.equal(new Set([...views.values()].map(v=>v.nation.id)).size,4);
  for(const view of views.values()){assert.equal(view.settlements.length,0);assert.equal(view.units.length,1);assert.equal(view.units[0].founder,true);assert.ok(view.units.every(u=>u.nationId===view.nation.id));assert.ok(!('gold'in view.publicNations[1]))}
  for(const page of pages)await page.getByRole('button',{name:'Found port here',exact:true}).click();await until(()=>[...views.values()].every(v=>v.settlements.length===1));
  for(const page of pages){await page.getByRole('button',{name:'Settings',exact:true}).click();await page.getByRole('button',{name:'4×',exact:true}).click();await page.getByRole('button',{name:'Close panel',exact:true}).click()}
  await until(()=>views.get(0).speed===4);await host.getByRole('button',{name:'Civic center',exact:true}).waitFor({timeout:20000});
  await host.getByTitle('Center capital',{exact:true}).click();await host.waitForTimeout(150);await host.getByRole('button',{name:'Construction',exact:true}).click();await host.locator('.mp-catalog button').filter({hasText:'Residence'}).click();
  const capital=views.get(0).settlements[0],camera=new THREE.PerspectiveCamera(45,1440/900,.5,3000);camera.position.set(capital.x+25,100,capital.y+90);camera.lookAt(capital.x,0,capital.y);camera.updateMatrixWorld();const point=new THREE.Vector3(capital.x+15.5,0,capital.y-9.5).project(camera);await host.mouse.click((point.x+1)*720,(1-point.y)*450);
  await until(()=>views.get(0).buildings.some(b=>b.kind==='residence'&&b.x===capital.x+15&&b.y===capital.y-10));await host.keyboard.press('Escape');await host.screenshot({path:'artifacts/ship-start-desktop.png'});
  await pages[3].close();await host.getByText('Campaign paused',{exact:true}).waitFor();for(const page of pages.slice(0,3))await page.getByRole('button',{name:/Vote for defensive AI/}).click();await host.getByText('Campaign paused',{exact:true}).waitFor({state:'detached'});
  await host.getByRole('button',{name:'Settings',exact:true}).click();await host.getByLabel('Language',{exact:true}).selectOption('tr');await host.getByRole('heading',{name:'Ayarlar',exact:true}).waitFor();await host.screenshot({path:'artifacts/multiplayer-tr.png'});await host.getByRole('button',{name:'Paneli kapat'}).click();
  await host.setViewportSize({width:390,height:844});assert.ok(await host.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await host.screenshot({path:'artifacts/ship-start-mobile.png'});
  const recover=await browser.newContext();contexts.push(recover);const recovered=await recover.request.post(base+'/api/recover',{headers:{origin:new URL(base).origin},data:{code:credentials.recoveryCode}});assert.equal(recovered.status(),200);const page=await recover.newPage();await page.goto(base);await page.getByRole('button',{name:'Resume campaign',exact:true}).click();await page.getByRole('button',{name:/Ship-first browser acceptance/}).click();await page.locator('.mp-world canvas').waitFor();assert.deepEqual(errors,[]);
 }finally{for(const context of contexts)await context.close().catch(()=>{});await browser.close()}
});
