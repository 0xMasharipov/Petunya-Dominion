import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';
import * as THREE from 'three';

test('the 3D game renders, its controls work, and mobile stays within the viewport',async()=>{
 const executablePath=process.env.PETUNYA_CHROMIUM??['/usr/bin/chromium','/home/masharipov/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell'].find(existsSync);
 const browser=await chromium.launch({...(executablePath?{executablePath}:{}),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try {
  const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.PETUNYA_TEST_URL??'http://127.0.0.1:5173/?legacy=1',{waitUntil:'networkidle'});await page.locator('.world-loading').waitFor({state:'detached'});await page.screenshot({path:'artifacts/desktop.png'});assert.equal(await page.title(),'Petunya — Isles & Empires');
  await page.getByRole('button',{name:'Pause game',exact:true}).click();const day=await page.locator('.speed-control>span').textContent();await page.waitForTimeout(1100);assert.equal(await page.locator('.speed-control>span').textContent(),day);
  await page.getByRole('button',{name:'Research',exact:true}).click();await page.getByRole('heading',{name:'Ideas shape empires'}).waitFor();assert.equal(await page.locator('.technology-card').count(),8);await page.getByRole('button',{name:'Close dialog'}).click();
  await page.getByRole('button',{name:'Trade',exact:true}).click();await page.getByRole('heading',{name:'The trading harbor'}).waitFor();const coins=await page.locator('.resource-stat').first().locator('strong').textContent();await page.locator('.trade-row').nth(1).getByRole('button').first().click();assert.notEqual(await page.locator('.resource-stat').first().locator('strong').textContent(),coins);await page.getByRole('button',{name:'Close dialog'}).click();
  await page.getByRole('button',{name:'Your banner',exact:true}).click();await page.getByRole('button',{name:'Use Crimson Crown flag preset'}).click();await page.getByRole('button',{name:'Raise your banner'}).click();assert.equal(await page.locator('.settlement-card .nation-flag').evaluate(e=>e.style.getPropertyValue('--flag-primary')),'#943f3e');
  await page.getByRole('button',{name:'Build Homestead',exact:true}).click();assert.equal(await page.locator('.variant-colors button').count(),10);await page.getByRole('button',{name:'Variant 3: Harbor blue'}).click();const camera=new THREE.OrthographicCamera(-35.2,35.2,22,-22,.1,300);camera.position.set(Math.sin(Math.PI/4)*50,43,1+Math.cos(Math.PI/4)*50);camera.lookAt(0,0,1);camera.updateMatrixWorld();const p=new THREE.Vector3(10,1,2).project(camera);await page.mouse.click((p.x+1)*800,(1-p.y)*500);await page.getByRole('button',{name:'Save your island',exact:true}).click();const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('petunya-save-v1')));await page.screenshot({path:'artifacts/construction.png'});assert.ok(saved.buildings.some(b=>b.kind==='house'&&b.x===5&&b.z===1&&b.variant===2),'The map click must build the chosen color variant on the selected tile: '+JSON.stringify({p:p.toArray(),houses:saved.buildings.filter(b=>b.kind==='house'),toast:await page.locator('.toast').textContent()}));await page.keyboard.press('Escape');assert.equal(await page.locator('.placement-bar').count(),0);
  await page.getByRole('button',{name:'World & voyages'}).click();await page.getByRole('button',{name:'Set sail'}).first().click();assert.equal(await page.locator('.expedition-progress').count(),1);await page.getByRole('button',{name:'Close dialog'}).click();
  await page.getByRole('button',{name:'How to play',exact:true}).click();await page.screenshot({path:'artifacts/guide.png'});await page.keyboard.press('Escape');
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(400);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'artifacts/mobile.png'});
  await page.getByRole('button',{name:'Your banner',exact:true}).click();await page.screenshot({path:'artifacts/mobile-flag.png'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
 } finally {await browser.close();}
});
