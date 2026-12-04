import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright-core';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {encode} from '../packages/protocol/src/msgpack.ts';

const browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const state=developedCampaign('hearth-visuals','Petunya Harbor','verdant_strait',42,'verdant');
state.status='running';const view=playerView(state,'seat-1');view.seats[0].connected=true;
const base=view.units.find(u=>u.nationId===view.nation.id),settlement=view.settlements[0];
view.units.push({...structuredClone(base),id:'preview-soldiers',kind:'militia',x:settlement.x+3,y:settlement.y-3,cargo:{},capacity:0,path:[],orders:[],founder:false});
const root=path.resolve('apps/web/dist'),output='artifacts/hearth-update';await mkdir(output,{recursive:true});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
await page.route('**/*',async route=>{
 const url=new URL(route.request().url());
 if(url.pathname.startsWith('/api/'))return route.fulfill({json:url.pathname==='/api/session'?{campaignId:view.id,seatId:view.seatId}:url.pathname==='/api/campaigns'?[]:{}});
 const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
 if(!file.startsWith(root+path.sep))return route.abort();
 try{const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.gltf':'model/gltf+json','.png':'image/png','.woff2':'font/woff2'};return route.fulfill({body:await readFile(file),contentType:types[path.extname(file)]??'application/octet-stream'})}catch{missing.push(url.pathname);return route.fulfill({status:404,body:''})}
});
await page.routeWebSocket('**/ws',ws=>{ws.onMessage(()=>{});ws.send(Buffer.from(encode({type:'state',view})))});
const decodeImages=()=>page.locator('img').evaluateAll(images=>Promise.all(images.map(async img=>{img.loading='eager';await img.decode()})));
try{
 await page.goto('https://petunya.test/');await page.getByRole('button',{name:'Resume campaign',exact:true}).click();await page.locator('.mp-world canvas').waitFor();await page.waitForTimeout(1500);
 assert.equal(await page.evaluate(()=>!!document.querySelector('.mp-world canvas').getContext('webgl2')),true);
 await page.mouse.move(700,500);await page.mouse.wheel(0,-650);await page.waitForTimeout(600);await page.screenshot({path:output+'/settlement-desktop.png'});
 await page.getByTitle('Construction',{exact:true}).click();await page.locator('.mp-building-card').first().waitFor();await decodeImages();await page.waitForTimeout(300);console.log('Construction bounds',await page.locator('.mp-drawer').boundingBox());await page.screenshot({path:output+'/construction-desktop.png',animations:'disabled'});
 const constructionCards=await page.locator('.mp-building-card').count();assert.ok(constructionCards>30);assert.equal(await page.locator('.mp-building-card .mp-construction-art img').count(),constructionCards);
 await page.getByRole('button',{name:/Cottage|Residence/}).first().click();await page.locator('.mp-placement').waitFor();assert.ok(await page.locator('.mp-placement img').count());await page.keyboard.press('Escape');
 for(const panel of ['Diplomacy','Discoveries','Trade & shipments','Treasury & loans','Armies & fleets']){await page.getByTitle(panel,{exact:true}).click();await page.locator('.mp-drawer').waitFor();await decodeImages();await page.waitForTimeout(300);if(panel==='Diplomacy')await page.screenshot({path:output+'/diplomacy-desktop.png',animations:'disabled'});await page.keyboard.press('Escape')}
 await page.setViewportSize({width:390,height:844});await page.getByTitle('Construction',{exact:true}).click();await page.locator('.mp-building-card').first().waitFor();await decodeImages();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:output+'/construction-mobile.png'});
 await page.keyboard.press('Escape');await page.getByTitle('Diplomacy',{exact:true}).click();await page.locator('.mp-drawer').waitFor();await page.screenshot({path:output+'/diplomacy-mobile.png'});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 const result={webgl:true,desktop:true,mobile:true,constructionCards,panels:['Construction','Diplomacy','Research','Trade','Finance','Army'],errors,missing};
 await writeFile(output+'/browser-verification.json',JSON.stringify(result,null,2));console.log('WebGL map, construction portraits and placement, six panels, image decoding, mobile overflow and five captures passed.');
}finally{await browser.close()}
