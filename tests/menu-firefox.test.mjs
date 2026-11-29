import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
const {firefox}=await import(process.env.PETUNYA_FIREFOX_DRIVER??'playwright-core');
test('warm menu and campaign creation work in Firefox at desktop and phone widths',async()=>{
 const browser=await firefox.launch({headless:true,...(process.env.PETUNYA_FIREFOX?{executablePath:process.env.PETUNYA_FIREFOX}:{})}),page=await browser.newPage({viewport:{width:1440,height:900}}),root=path.resolve('apps/web/dist'),errors=[];
 page.on('pageerror',error=>errors.push(error.message));await mkdir('artifacts',{recursive:true});
 await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.pathname.startsWith('/api/')){await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(url.pathname==='/api/campaigns'?[]:null)});return}const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!file.startsWith(root+path.sep)){await route.abort();return}try{const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff'};await route.fulfill({body:await readFile(file),contentType:mime[path.extname(file)]??'application/octet-stream'})}catch{await route.fulfill({status:404,body:'Missing asset'})}});
 try{
  await page.goto('https://petunya.test/');await page.getByRole('button',{name:'Create campaign',exact:true}).waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(350);await page.locator('.mp-error').waitFor({state:'detached'});await page.locator('.mp-game-mark').evaluate(async image=>{if(!image.complete)await new Promise(resolve=>image.onload=resolve)});
  await page.screenshot({path:'artifacts/terrain-menu-desktop-firefox.png'});
  const cta=await page.getByRole('button',{name:'Create campaign',exact:true}).boundingBox();assert.ok(cta.y>=0&&cta.y+cta.height<900);
  await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'artifacts/terrain-menu-mobile-firefox.png',fullPage:true});
  await page.getByRole('button',{name:'Create campaign',exact:true}).click();await page.getByLabel('Campaign name',{exact:true}).fill('A warm harbor');assert.equal(await page.locator('.mp-map-options>button').count(),3);await page.locator('.mp-map-options>button').filter({hasText:'Emerald Reach'}).click();assert.ok((await page.locator('.mp-map-options>button').filter({hasText:'Emerald Reach'}).getAttribute('class')).includes('selected'));await page.locator('.mp-map-illustration').evaluateAll(images=>Promise.all(images.map(image=>image.decode())));assert.equal(await page.locator('canvas[data-terrain-revision]').count(),4);await page.getByLabel('Starting age',{exact:true}).selectOption('2');await page.getByLabel('Starting supplies',{exact:true}).selectOption('abundant');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'artifacts/terrain-map-selection-mobile-firefox.png',fullPage:true});
  await page.getByRole('button',{name:'Türkçe',exact:true}).click();await page.getByRole('button',{name:'Özel sefer oluştur',exact:true}).waitFor();assert.deepEqual(errors,[]);console.log('Firefox terrain selection, three native map previews, minimaps and desktop/mobile menu checks passed.');
 }finally{await page.close();await browser.close()}
});
