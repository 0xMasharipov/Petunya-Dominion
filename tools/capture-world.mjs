// Frames exact world views (harbour, mountain, town, lake, overview) in the built client for visual review.
// Usage: npm run build -w apps/web && node --import tsx tools/capture-world.mjs [map] [outDir]   env: SEED, TIME (campaign seconds; 2700+ is winter), QUALITY, VIEWS, PRE (script run in the page before the first view)
// Promotional captures: STATE (saved campaign JSON), SEAT, SCALE (device pixel ratio), W, H, UI=1 (keep the interface), FORMAT=png, SHOTS (JSON list of {name,x,y,zoom,angle}).
import {readFile,mkdir} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {encode} from '../packages/protocol/src/msgpack.ts';
import {mountains} from '../packages/content/src/mountains.ts';
import {islandAt} from '../packages/content/src/maps.ts';
import {campaignLakes} from '../packages/content/src/lakes.ts';
const map=process.argv[2]??'crown_seas',out=process.argv[3]??'artifacts/world',quality=process.env.QUALITY??'high';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']});
try{
 const seat=process.env.SEAT??'seat-1',state=process.env.STATE?JSON.parse(readFileSync(process.env.STATE,'utf8')):developedCampaign('world-preview','World preview',map,Number(process.env.SEED??42),'verdant');state.status='running';state.config.mode='solo';for(const s of Object.values(state.seats))s.connected=true;if(process.env.TIME||!process.env.STATE)state.time=Number(process.env.TIME??1000);
 const nationId=state.seats[seat].nationId;
 const own=Object.values(state.buildings).filter(b=>b.nationId===nationId),harbor=own.find(b=>b.kind==='trading_harbor'),town=Object.values(state.settlements).find(t=>t.nationId===nationId),peak=mountains(map).find(m=>m.island===islandAt(map,town.x,town.y))??mountains(map)[0];
 const views={harbor:{x:harbor.x+3,y:harbor.y+2,zoom:26},shore:{x:harbor.x+3,y:harbor.y+2,zoom:60,angle:.7},town:{x:town.x,y:town.y,zoom:70},mountain:{x:peak.x,y:peak.y+peak.radius*.2,zoom:95},peak:{x:peak.x,y:peak.y,zoom:55,angle:1.1},overview:{x:town.x,y:town.y,zoom:260}};
 // lake and lakeside frame the lake nearest the town.
 const lake=[...campaignLakes(state.config)].sort((a,b)=>Math.hypot(a.x-town.x,a.y-town.y)-Math.hypot(b.x-town.x,b.y-town.y))[0];if(lake){views.lake={x:lake.x,y:lake.y,zoom:75};views.lakeside={x:lake.x+lake.radius,y:lake.y,zoom:26,angle:.6}}
 const page=await browser.newPage({viewport:{width:Number(process.env.W??1440),height:Number(process.env.H??900)},deviceScaleFactor:Number(process.env.SCALE??1)}),errors=[],root=path.resolve('apps/web/dist');page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(q=>{localStorage.setItem('petunya-quality',q);localStorage.setItem('petunya-inspect','1')},quality);
 const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.woff':'font/woff','.gltf':'model/gltf+json','.json':'application/json','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
 await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.pathname.startsWith('/api/'))return route.fulfill({json:url.pathname==='/api/campaigns'?[{id:state.id,name:state.name,map:state.config.map,status:'running',seatId:seat,compatible:true}]:{campaignId:state.id,seatId:seat}});const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));try{return route.fulfill({body:await readFile(file),contentType:types[path.extname(file)]??'application/octet-stream'})}catch{return route.fulfill({status:404,body:'Missing asset'})}});
 await page.routeWebSocket('**/ws',ws=>{ws.send(Buffer.from(encode({type:'state',view:playerView(state,seat)})))});
 await mkdir(out,{recursive:true});await page.goto('https://petunya.test/');await page.getByRole('button',{name:'Continue',exact:true}).click();
 await page.locator('.pd-loading-screen').waitFor();await page.locator('.pd-loading-screen').waitFor({state:'detached'});await page.waitForTimeout(1500);
 if(!process.env.UI)await page.addStyleTag({content:'.mp-root.mp-game>:not(.mp-world){visibility:hidden!important}'});
 if(process.env.SHOTS)for(const shot of JSON.parse(process.env.SHOTS))views[shot.name]={...(shot.base?views[shot.base]:{}),...shot};
 if(process.env.CLICK){await page.getByRole('button',{name:process.env.CLICK,exact:true}).click();await page.waitForTimeout(1200)}
 if(!process.env.FOG)await page.evaluate(()=>{window.petunyaWorld.fog.mesh.visible=false});
 if(process.env.PRE)await page.evaluate(process.env.PRE);
 const tag=process.env.TAG?'-'+process.env.TAG:'';
 for(const name of (process.env.VIEWS??Object.keys(views).join(',')).split(',')){
  // herd, herd1, herd2 … frame the wild herds nearest the town.
  const view=name.startsWith('herd')?await page.evaluate(([index,town])=>{const herd=[...window.petunyaWorld.wildlife.herds].sort((a,b)=>Math.hypot(a.x-town.x,a.y-town.y)-Math.hypot(b.x-town.x,b.y-town.y))[index];return herd&&{x:herd.x,y:herd.y,zoom:Number(window.petunyaHerdZoom??24),kind:herd.kind}},[Number(name.slice(4)||0),{x:town.x,y:town.y}]):views[name];if(!view)continue;if(view.kind)console.log(name,view.kind);
  await page.evaluate(view=>window.petunyaWorld.inspect(view),view);await page.waitForTimeout(Number(process.env.SETTLE??1600));await page.screenshot(process.env.FORMAT==='png'?{path:`${out}/${map}-${name}${tag}.png`}:{path:`${out}/${map}-${name}${tag}.jpg`,type:'jpeg',quality:86})}
 if(process.env.PLACE){
  // Placement preview: a waterfront building dragged along the shore beside the harbour, then a house inland.
  await page.evaluate(view=>window.petunyaWorld.inspect(view),{x:harbor.x+3,y:harbor.y+2,zoom:34});await page.waitForTimeout(800);
  for(const [index,[kind,x,y]] of [['fishing_hut',470,420],['fishing_hut',1000,470],['residence',700,700],['shipyard',420,470]].entries()){await page.evaluate(k=>window.petunyaWorld.setTool(k,0,'settlement-1'),kind);await page.mouse.move(x-5,y-5);await page.mouse.move(x,y);await page.waitForTimeout(700);await page.screenshot({path:`${out}/${map}-place-${index}${tag}.jpg`,type:'jpeg',quality:86})}
 }
 if(process.env.EVAL)console.log(JSON.stringify(await page.evaluate(process.env.EVAL)));
 if(errors.length)console.log('page errors:',[...new Set(errors)].slice(0,6));
}finally{await browser.close()}
