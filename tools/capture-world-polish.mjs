// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
// Temporary capture harness: serves apps/web/dist with a mocked authority and takes named inspection shots.
import {readFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {makeBuilding} from '../packages/simulation/src/state.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {applyCommand} from '../packages/simulation/src/commands.ts';
import {mountains as mapMountains} from '../packages/content/src/mountains.ts';
import {BUILDINGS} from '../packages/content/src/index.ts';
import {encode,decode} from '../packages/protocol/src/msgpack.ts';
const out=process.argv[2]??'artifacts/world-polish',quality=process.argv[3]??'high',only=process.argv[4]??'town';
let state=developedCampaign('shots','Shots','crown_seas',42,'verdant');state.status='running';state.time=1100;state.config.mode='solo';state.seats['seat-1'].connected=true;
const town=state.settlements['settlement-1'];
const extra=[['ancient_temple',10,18],['bazaar_square',-12,15],['residence',4,-8],['residence',7,-8],['brick_kiln',16,-2],['well',2,12],['granary',-30,-22],['coal_mine',-24,-22],['plaza',-18,-22],['machine_works',-12,-22],['freight_station',-4,-22],['commercial_exchange',-30,-14],['bank',-22,-14],['observatory',-16,-14],['fire_station',-10,-14]];
for(const [kind,dx,dy]of extra){if(!BUILDINGS[kind])continue;const b=makeBuilding(state,town.id,kind,town.x+dx,town.y+dy);state.buildings[b.id]=b}
state.world.pirates.revealed=true;state.world.incidents=[];
const mountains=mapMountains(state.config.map).sort((a,b)=>Math.hypot(a.x-town.x,a.y-town.y)-Math.hypot(b.x-town.x,b.y-town.y));
const bazaar=Object.values(state.buildings).find(b=>b.kind==='bazaar_square'),p=state.world.pirates;
const shots={landmarks:{x:town.x+5,y:town.y+17,zoom:44,angle:Math.PI/4},fresh:{x:town.x-17,y:town.y-17,zoom:30,angle:Math.PI/4},town:{x:town.x,y:town.y,zoom:60,angle:Math.PI/4},close:{x:town.x-4,y:town.y-4,zoom:22,angle:Math.PI/4},bazaar:{x:bazaar.x+3,y:bazaar.y+3,zoom:16,angle:Math.PI/4},pirate:{x:p.x,y:p.y,zoom:70,angle:Math.PI/4},...(mountains[0]?{mountain:{x:mountains[0].x,y:mountains[0].y,zoom:120,angle:Math.PI/4},mountain2:{x:mountains[0].x,y:mountains[0].y+20,zoom:55,angle:Math.PI/3},island:{x:town.x,y:town.y+40,zoom:260,angle:Math.PI/4}}:{})};
console.log(JSON.stringify({town:{x:town.x,y:town.y},pirates:{x:p.x,y:p.y},mountains:mountains.slice(0,3)}));
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1400,height:900}}),errors=[],root=path.resolve('apps/web/dist');page.setDefaultTimeout(180000);
 await page.addInitScript(q=>{localStorage.setItem('petunya-quality',q);localStorage.setItem('petunya-graphics',JSON.stringify({resolution:1,shadows:false,textureDetail:'high'}));localStorage.setItem('petunya-language','en');localStorage.setItem('petunya-inspect','1')},quality);page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.pathname.startsWith('/api/'))return route.fulfill({json:url.pathname==='/api/campaigns'?[{id:state.id,name:state.name,map:state.config.map,status:'running',seatId:'seat-1',compatible:true}]:{campaignId:state.id,seatId:'seat-1'}});const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));try{return route.fulfill({body:await readFile(file),contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.glb':'model/gltf-binary','.gltf':'model/gltf+json'}[path.extname(file)]??'application/octet-stream')})}catch{return route.fulfill({status:404,body:'missing'})}});
 await page.routeWebSocket('**/ws',ws=>{const publish=()=>ws.send(Buffer.from(encode({type:'state',view:playerView(state,'seat-1')})));ws.onMessage(bytes=>{const command=decode(new Uint8Array(bytes));const result=applyCommand(state,'seat-1',command);state=result.state;ws.send(Buffer.from(encode({type:'result',result:result.result})));publish()});publish()});
 await mkdir(out,{recursive:true});await page.goto('https://petunya.test/');await page.getByRole('button',{name:'Continue',exact:true}).click();await page.waitForFunction(()=>window.petunyaWorld?.prepared);await page.evaluate(()=>window.petunyaWorld.renderer.setAnimationLoop(null));
 await page.addStyleTag({content:'.pd-advisor,.pd-advisor-tab,.mp-start-guide,.pd-dispatch,.mp-stock-notifications,.lw-notifications{display:none!important}'});
 await page.evaluate(()=>{const w=window.petunyaWorld;if(w.fog?.mesh)w.fog.mesh.visible=false});
 for(const [name,view]of Object.entries(shots)){if(only&&!only.split(',').includes(name))continue;await page.evaluate(v=>window.petunyaWorld.inspect(v),view);await page.evaluate(()=>window.petunyaWorld.frame(performance.now()));await page.screenshot({path:`${out}/${name}.png`});console.log(name,JSON.stringify(await page.evaluate(()=>{const w=window.petunyaWorld,i=w.renderer.info;const t0=performance.now();for(let k=0;k<1;k++)w.frame(performance.now());const ms=(performance.now()-t0);const groups={};w.scene.children.forEach(c=>{let n=0;c.traverse(o=>{if((o.isMesh||o.isLine||o.isPoints)&&o.visible)n++});const key=c.name||c.type;groups[key]=(groups[key]||0)+n});return {calls:i.render.calls,tris:i.render.triangles,geoms:i.memory.geometries,tex:i.memory.textures,ms:Math.round(ms),top:Object.entries(groups).sort((a,b)=>b[1]-a[1]).slice(0,10)}})))}
 console.log('errors',JSON.stringify(errors.slice(0,5)));if(errors.length)throw new Error(errors.join('; '));
}finally{await browser.close()}
