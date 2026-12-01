// Screenshots of the imperial campaign interface from the built client and a fixture campaign.
// Usage: npm run build -w @petunya/web && node --import tsx tools/capture-imperial.mjs [map] [outDir]
import {readFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {encode} from '../packages/protocol/src/msgpack.ts';
const map=process.argv[2]??'crown_seas',out=process.argv[3]??'artifacts/imperial',quality=process.env.QUALITY??'high';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']});
try{
 const state=developedCampaign('imperial-preview','Imperial preview',map,Number(process.env.SEED??42),'verdant');state.status='running';state.config.mode='solo';state.seats['seat-1'].connected=true;state.nations['nation-1'].age=4;
 const ship=Object.values(state.units).find(u=>u.nationId==='nation-1');if(ship)ship.kind='frigate';
 const page=await browser.newPage({viewport:{width:1672,height:941}}),errors=[],root=path.resolve('apps/web/dist');page.setDefaultTimeout(90000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(q=>localStorage.setItem('petunya-quality',q),quality);
 const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.woff':'font/woff','.gltf':'model/gltf+json','.json':'application/json','.svg':'image/svg+xml'};
 await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.pathname.startsWith('/api/'))return route.fulfill({json:url.pathname==='/api/campaigns'?[{id:state.id,name:state.name,map:state.config.map,status:'running',seatId:'seat-1',compatible:true}]:{campaignId:state.id,seatId:'seat-1'}});const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));try{return route.fulfill({body:await readFile(file),contentType:types[path.extname(file)]??'application/octet-stream'})}catch{return route.fulfill({status:404,body:'Missing asset'})}});
 await page.routeWebSocket('**/ws',ws=>{ws.send(Buffer.from(encode({type:'state',view:playerView(state,'seat-1')})))});
 await mkdir(out,{recursive:true});await page.goto('https://petunya.test/');await page.getByRole('button',{name:'Continue',exact:true}).click();
 await page.locator('.pd-loading-screen').waitFor();await page.locator('.pd-loading-screen').waitFor({state:'detached'});await page.waitForTimeout(1500);
 await page.screenshot({path:`${out}/${map}-hud.png`});
 if(process.env.WORLD_ONLY){await page.getByRole('button',{name:'Armies & fleets',exact:true}).click();await page.locator('.mp-list-item').first().click();await page.waitForTimeout(600);await page.getByRole('button',{name:'Clear selection',exact:true}).click();await page.waitForTimeout(1200);await page.screenshot({path:`${out}/${map}-sea.png`});const canvas=page.locator('.mp-world canvas');await canvas.hover();for(let i=0;i<Number(process.env.ZOOM??6);i++){await page.mouse.wheel(0,Number(process.env.WHEEL??400));await page.waitForTimeout(120)}await page.waitForTimeout(1200);await page.screenshot({path:`${out}/${map}-far.png`})}
 if(!process.env.WORLD_ONLY){
  await page.getByRole('button',{name:'Construction',exact:true}).click();await page.locator('.pd-command-window').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));await page.getByRole('textbox',{name:'Search buildings',exact:true}).fill('Light');await page.waitForTimeout(700);
  await page.screenshot({path:`${out}/${map}-construction.png`});
  await page.getByRole('textbox',{name:'Search buildings',exact:true}).fill('');await page.waitForTimeout(600);await page.screenshot({path:`${out}/${map}-catalog.png`});
  await page.getByRole('button',{name:'Close panel',exact:true}).click();
  await page.getByRole('button',{name:'Armies & fleets',exact:true}).click();await page.locator('.mp-list-item').first().click();await page.waitForTimeout(1500);await page.screenshot({path:`${out}/${map}-unit.png`});
  await page.getByRole('button',{name:'Construction',exact:true}).click();await page.getByRole('textbox',{name:'Search buildings',exact:true}).fill('Lighthouse');await page.waitForTimeout(2500);await page.screenshot({path:`${out}/${map}-both.png`});
 }
 if(errors.length)console.log('errors',errors.slice(0,8));
}finally{await browser.close()}
