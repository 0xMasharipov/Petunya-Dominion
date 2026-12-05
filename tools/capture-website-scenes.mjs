// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
// Current game client, curated local review campaign. Produces genuine rendered promotional screenshots.
// Run after the game build: node --import tsx tools/capture-website-scenes.mjs [outDir]
import {readFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {makeBuilding} from '../packages/simulation/src/state.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {applyCommand} from '../packages/simulation/src/commands.ts';
import {mountains as mapMountains,plateaus} from '../packages/content/src/mountains.ts';
import {FLAG_PRESETS} from '../packages/content/src/heraldry.ts';
import {BUILDINGS} from '../packages/content/src/index.ts';
import {encode,decode} from '../packages/protocol/src/msgpack.ts';
const out=process.argv[2]??'artifacts/website-shots',quality='high',only=process.argv[3]??'harbor,town,mountain,winter,coast,herd,festival,fortress,pirates,plateau,military,nations,interface';
let state=developedCampaign('shots','Shots','crown_seas_wide',42,'verdant');state.status='running';state.time=1100;state.config.mode='solo';state.seats['seat-1'].connected=true;
const town=state.settlements['settlement-1'];
const extra=[['ancient_temple',10,18],['bazaar_square',-12,15],['residence',4,-8],['residence',7,-8],['brick_kiln',16,-2],['well',2,12],['granary',-30,-22],['coal_mine',-24,-22],['plaza',-18,-22],['machine_works',-12,-22],['freight_station',-4,-22],['commercial_exchange',-30,-14],['bank',-22,-14],['observatory',-16,-14],['fire_station',-10,-14]];
for(const [kind,dx,dy]of extra){if(!BUILDINGS[kind])continue;const b=makeBuilding(state,town.id,kind,town.x+dx,town.y+dy);state.buildings[b.id]=b}
state.world.pirates.revealed=true;state.world.incidents=[];
state.nations[town.nationId].age=4;
// The flag shown in the nation editor and flown over the town.
state.nations[town.nationId].name='Azure Admiralty';state.nations[town.nationId].heraldry={...FLAG_PRESETS.find(p=>p.id==='admiralty').flag};
// A council house, homes and a fountain on the nearest mountain plateau, with a paved road up its ramp.
const shelf=[...plateaus(state.config.map)].sort((a,b)=>Math.hypot(a.x-town.x,a.y-town.y)-Math.hypot(b.x-town.x,b.y-town.y))[0];
{const put=(kind,x,y,level=1)=>{const b=makeBuilding(state,town.id,kind,Math.round(x),Math.round(y));b.level=level;state.buildings[b.id]=b},length=Math.hypot(shelf.foot.x-shelf.x,shelf.foot.y-shelf.y),ux=(shelf.foot.x-shelf.x)/length,uy=(shelf.foot.y-shelf.y)/length;
 for(let d=-2;d<length+12;d++)put('paved_road',shelf.x+ux*d,shelf.y+uy*d);
 // Buildings stand to either side of the road, across the ramp's line.
 put('government_agency',shelf.x-uy*7-5-ux*3,shelf.y+ux*7-4-uy*3,3);put('residence',shelf.x+uy*5-1-ux*5,shelf.y-ux*5-1-uy*5);put('residence',shelf.x+uy*8-1+ux*1,shelf.y-ux*8-1+uy*1);put('fountain',shelf.x+uy*4-1+ux*4,shelf.y-ux*4-1+uy*4)}
const port=Object.values(state.buildings).find(b=>b.kind==='trading_harbor'&&b.settlementId===town.id);port.level=3;
state.world.unrest[town.id]={...(state.world.unrest[town.id]??{settlementId:town.id,value:0}),festivalUntil:state.time+180};
const base=Object.values(state.units).find(u=>u.nationId===town.nationId);
for(const [i,kind]of ['line_infantry','militia','dragoons','field_guns','siege_battery','rifle_company'].entries()){const unit={...structuredClone(base),id:'website-company-'+i,kind,x:town.x+26+(i%3)*3.3,y:town.y+20+Math.floor(i/3)*4,path:[],orders:[],cargo:{},founder:false};state.units[unit.id]=unit}

const mountains=mapMountains(state.config.map).sort((a,b)=>Math.hypot(a.x-town.x,a.y-town.y)-Math.hypot(b.x-town.x,b.y-town.y));
const bazaar=Object.values(state.buildings).find(b=>b.kind==='bazaar_square'),p=state.world.pirates;
const shots={harbor:{x:port.x+3,y:port.y+3,zoom:19,angle:Math.PI/3,tilt:.55},festival:{x:bazaar.x+5,y:bazaar.y+4,zoom:15,angle:Math.PI/4,tilt:.6},winter:{x:town.x+3,y:town.y+8,zoom:55,angle:Math.PI/4},coast:{x:town.x,y:town.y+40,zoom:260,angle:Math.PI/4},fortress:{x:p.x,y:p.y,zoom:44,angle:Math.PI/4,tilt:.5},pirates:{x:p.x-2,y:p.y+3,zoom:17,angle:Math.PI/3,tilt:.6},plateau:{x:shelf.x+(shelf.foot.x-shelf.x)*.12,y:shelf.y+(shelf.foot.y-shelf.y)*.12,zoom:30,tilt:.5,angle:Math.atan2(shelf.foot.x-shelf.x,shelf.foot.y-shelf.y)},nations:{x:port.x+3,y:port.y+4,zoom:30,angle:Math.PI/3},military:{x:town.x+29,y:town.y+23,zoom:14,angle:Math.PI/3,tilt:.55},interface:{x:town.x+1,y:town.y+9,zoom:45,angle:Math.PI/4},herd:{x:town.x,y:town.y,zoom:18,angle:Math.PI/4},landmarks:{x:town.x+5,y:town.y+17,zoom:44,angle:Math.PI/4},fresh:{x:town.x-17,y:town.y-17,zoom:30,angle:Math.PI/4},town:{x:town.x+5,y:town.y+17,zoom:40,angle:Math.PI/4,tilt:.6},close:{x:town.x-4,y:town.y-4,zoom:22,angle:Math.PI/4},bazaar:{x:bazaar.x+3,y:bazaar.y+3,zoom:16,angle:Math.PI/4},pirate:{x:p.x,y:p.y,zoom:70,angle:Math.PI/4},...(mountains[0]?{mountain:{x:mountains[0].x,y:mountains[0].y,zoom:125,angle:Math.PI/4,tilt:.55},mountain2:{x:mountains[0].x,y:mountains[0].y+20,zoom:55,angle:Math.PI/3},island:{x:town.x,y:town.y+40,zoom:260,angle:Math.PI/4}}:{})};
console.log(JSON.stringify({town:{x:town.x,y:town.y},pirates:{x:p.x,y:p.y},mountains:mountains.slice(0,3)}));
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[],root=path.resolve('apps/web/dist');page.setDefaultTimeout(180000);
 await page.addInitScript(q=>{localStorage.setItem('petunya-quality',q);localStorage.setItem('petunya-graphics',JSON.stringify({resolution:1,shadows:false,textureDetail:'high'}));localStorage.setItem('petunya-language','en');localStorage.setItem('petunya-inspect','1')},quality);page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.pathname.startsWith('/api/'))return route.fulfill({json:url.pathname==='/api/campaigns'?[{id:state.id,name:state.name,map:state.config.map,status:'running',seatId:'seat-1',compatible:true}]:{campaignId:state.id,seatId:'seat-1'}});const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));try{return route.fulfill({body:await readFile(file),contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.glb':'model/gltf-binary','.gltf':'model/gltf+json'}[path.extname(file)]??'application/octet-stream')})}catch{return route.fulfill({status:404,body:'missing'})}});
 await page.routeWebSocket('**/ws',ws=>{const publish=()=>ws.send(Buffer.from(encode({type:'state',view:playerView(state,'seat-1')})));ws.onMessage(bytes=>{const command=decode(new Uint8Array(bytes));const result=applyCommand(state,'seat-1',command);state=result.state;ws.send(Buffer.from(encode({type:'result',result:result.result})));publish()});publish()});
 await mkdir(out,{recursive:true});await page.goto('https://petunya.test/');await page.getByRole('button',{name:'Continue',exact:true}).click();await page.waitForFunction(()=>window.petunyaWorld?.prepared);
 // The island crew loads after the island itself.
 await page.waitForFunction(()=>window.petunyaWorld.pirateCrew.group.userData.pirates>=6,null,{timeout:120000}).catch(()=>console.log('pirate crew did not load'));await page.evaluate(()=>window.petunyaWorld.renderer.setAnimationLoop(null));
 const hiding=await page.addStyleTag({content:'.mp-root.mp-game>:not(.mp-world){visibility:hidden!important}'});
 await page.evaluate(()=>{const w=window.petunyaWorld;if(w.fog?.mesh)w.fog.mesh.visible=false});
 const order=name=>name==='interface'?2:name==='nations'?1:0;
 for(const [name,view]of Object.entries(shots).sort(([a],[b])=>order(a)-order(b))){
 if(only&&!only.split(',').includes(name))continue;
 if(name==='herd'){const herd=await page.evaluate(()=>[...window.petunyaWorld.wildlife.herds].sort((a,b)=>Math.hypot(a.x-window.petunyaWorld.target.x,a.y-window.petunyaWorld.target.z)-Math.hypot(b.x-window.petunyaWorld.target.x,b.y-window.petunyaWorld.target.z))[0]);if(herd){view.x=herd.x;view.y=herd.y}}
 await page.evaluate(({view,winter})=>{const w=window.petunyaWorld;w.view.time=winter?3150:1100;w.inspect(view);w.frame(performance.now())},{view,winter:name==='winter'});
 if(name==='interface'){await hiding.evaluate(n=>n.remove());await page.getByTitle('Construction',{exact:true}).click();await page.locator('.mp-drawer').waitFor();await page.locator('.mp-drawer img').evaluateAll(images=>Promise.all(images.map(i=>{i.loading='eager';return i.decode().catch(()=>{})})))}
 if(name==='nations'){await hiding.evaluate(n=>n.remove());await page.getByRole('button',{name:'Settings',exact:true}).last().click();const editor=page.locator('.mp-heraldry');await editor.waitFor();await editor.scrollIntoViewIfNeeded();await page.locator('.mp-heraldry img').evaluateAll(images=>Promise.all(images.map(i=>i.decode().catch(()=>{}))));await page.waitForTimeout(600)}
 await page.screenshot({path:out+'/'+name+'.png'});console.log('captured',name);
 if(name==='nations'){await page.keyboard.press('Escape');await page.getByRole('button',{name:'Settings',exact:true}).last().click().catch(()=>{});await page.waitForTimeout(300)}
 }
 console.log('errors',JSON.stringify(errors.slice(0,5)));if(errors.length)throw new Error(errors.join('; '));
}finally{await browser.close()}
