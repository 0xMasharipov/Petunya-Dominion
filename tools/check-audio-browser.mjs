// Loads the built client in Chromium with sound enabled, decodes every catalogued file and plays a short session to see which effects are requested.
// Usage: npm run build -w apps/web && node --import tsx tools/check-audio-browser.mjs
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {encode} from '../packages/protocol/src/msgpack.ts';
import {AUDIO_ASSETS} from '../apps/web/src/audio/catalog.ts';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
try{
 const state=developedCampaign('audio-check','Audio check','crown_seas',42,'verdant');state.status='running';state.config.mode='solo';state.seats['seat-1'].connected=true;
 const page=await browser.newPage({viewport:{width:1440,height:900}}),root=path.resolve('apps/web/dist'),errors=[],requested=[];page.setDefaultTimeout(90000);
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{const m=new URL(r.url()).pathname.match(/\/assets\/audio\/(\w+)\.mp3$/);if(m)requested.push(m[1])});
 await page.addInitScript(()=>{localStorage.setItem('petunya-audio-v1',JSON.stringify({enabled:true,master:.75,music:.5,ambience:.6,effects:.8}));localStorage.setItem('petunya-quality','low')});
 const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.gltf':'model/gltf+json','.json':'application/json','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
 await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.pathname.startsWith('/api/'))return route.fulfill({json:url.pathname==='/api/campaigns'?[{id:state.id,name:state.name,map:state.config.map,status:'running',seatId:'seat-1',compatible:true}]:{campaignId:state.id,seatId:'seat-1'}});const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));try{return route.fulfill({body:await readFile(file),contentType:types[path.extname(file)]??'application/octet-stream'})}catch{return route.fulfill({status:404,body:'Missing asset'})}});
 await page.routeWebSocket('**/ws',ws=>{ws.send(Buffer.from(encode({type:'state',view:playerView(state,'seat-1')})))});
 await page.goto('https://petunya.test/');
 const decoded=await page.evaluate(async ids=>{const context=new AudioContext(),out={};for(const id of ids){try{const buffer=await context.decodeAudioData(await (await fetch(`/assets/audio/${id}.mp3`)).arrayBuffer());out[id]=Number(buffer.duration.toFixed(2))}catch(e){out[id]='FAILED '+e.message}}await context.close();return out},Object.keys(AUDIO_ASSETS));
 const failed=Object.entries(decoded).filter(([,v])=>typeof v!=='number');console.log(`decoded ${Object.keys(decoded).length-failed.length}/${Object.keys(decoded).length}`,failed);
 requested.length=0;
 await page.getByRole('button',{name:'Continue',exact:true}).click();await page.locator('.mp-nav').waitFor();await page.waitForTimeout(2500);
 const step=async(label,action)=>{const before=requested.length;await action();await page.waitForTimeout(900);console.log(label.padEnd(28),requested.slice(before).join(', ')||'-')};
 console.log('on entering the game'.padEnd(28),requested.join(', '));
 await step('open Construction',()=>page.getByRole('button',{name:'Construction',exact:true}).click());
 await step('close Construction',()=>page.getByRole('button',{name:'Construction',exact:true}).click());
 await step('open Armies, pick a unit',async()=>{await page.getByRole('button',{name:'Armies & fleets',exact:true}).click();await page.locator('.mp-list-item').first().click()});
 console.log('page errors:',errors.length?errors:'none','| audio unavailable notice:',await page.getByText('Some audio could not load').count());
}finally{await browser.close()}
