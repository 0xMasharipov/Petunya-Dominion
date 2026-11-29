import {build} from 'esbuild';
import {readFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {SCALE} from '../packages/content/src/index.ts';
const driver=await import(process.env.PETUNYA_FIREFOX_DRIVER??'playwright-core');
const browser=await driver.firefox.launch({headless:true,...(process.env.PETUNYA_FIREFOX?{executablePath:process.env.PETUNYA_FIREFOX}:{})});
console.log('Firefox launched');
const state=developedCampaign('firefox-preview','Preview','verdant_strait',42,'verdant'),view=playerView(state,'seat-1'),settlement=view.settlements[0];view.status='running';
settlement.inventory.available.fish=SCALE;settlement.inventory.available.bread=0;settlement.inventory.available.meat=0;settlement.inventory.available.planks=8*SCALE;settlement.inventory.available.stone=4*SCALE;
view.buildings.find(b=>b.kind==='sawmill').operating='transport';
const script=await build({stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import * as THREE from 'three';
import {SVGRenderer} from 'three/addons/renderers/SVGRenderer.js';
import {PeopleBatch} from './apps/web/src/campaign/people.ts';
import {StockNotifications} from './apps/web/src/campaign/StockNotifications.tsx';
import {stockAlerts} from './apps/web/src/campaign/stockAlerts.ts';
import {createRoot} from 'react-dom/client';
const scene=new THREE.Scene();
scene.add(new THREE.HemisphereLight('#fff1d3','#334c4e',2.2));
const sun=new THREE.DirectionalLight('#fff0d2',2);sun.position.set(-5,10,8);scene.add(sun);
for(const soldier of [false,true]){
 const batch=new PeopleBatch(4,soldier);batch.begin(4);
 for(let i=0;i<4;i++)batch.person(i,(soldier?2.6:-7.4)+i*1.6,0,0,.18,1.2,true,i,soldier?'#547b55':'#a47b55');batch.finish();
 for(const part of batch.group.children)for(let i=0;i<part.count;i++){
  const material=part.material.clone();if(part.instanceColor){const color=new THREE.Color();part.getColorAt(i,color);material.color.multiply(color)}
  const mesh=new THREE.Mesh(part.geometry,material);part.getMatrixAt(i,mesh.matrix);mesh.matrixAutoUpdate=false;scene.add(mesh);
 }
}
const renderer=new SVGRenderer();renderer.setQuality('high');renderer.setSize(1440,610);renderer.setClearColor('#18333e',1);
const camera=new THREE.OrthographicCamera(-9.7,9.7,4.11,-4.11,.1,100);camera.position.set(0,5.8,16);camera.lookAt(0,1,0);renderer.render(scene,camera);document.querySelector('#people').append(renderer.domElement);
createRoot(document.querySelector('#alerts')).render(<StockNotifications alerts={stockAlerts(${JSON.stringify(view)})} locale="en" onInspect={()=>{}} onBuild={()=>{}} onTrade={()=>{}}/>);
window.previewReady=true;
`},bundle:true,write:false,format:'iife',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'}});
console.log('Preview bundle built');
const css=await readFile('apps/web/src/campaign/campaign.css','utf8'),root=path.resolve('apps/web/dist');
await mkdir('artifacts',{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});page.on('pageerror',error=>console.error(error));
 await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.pathname==='/preview'){await route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html><body></body></html>'});return}const file=path.resolve(root,'.'+url.pathname);if(!file.startsWith(root+path.sep)){await route.abort();return}try{await route.fulfill({body:await readFile(file),contentType:file.endsWith('.png')?'image/png':'application/octet-stream'})}catch{await route.fulfill({status:404,body:''})}});
 console.log('Preview page created');
 await page.goto('https://petunya.test/preview').catch(()=>{});
 console.log('Preview origin opened');
 await page.setContent(`<html><head><style>${css}\nbody{margin:0;background:#102b36;color:#e8e2ce;font-family:Arial,sans-serif}header{padding:34px 48px 16px}header h1{font:500 28px Georgia;margin:0 0 12px}header p{font:16px Arial;margin:0;color:#b8cac6}.labels{display:flex;justify-content:space-around;font:22px Georgia;color:#ecd5a6;padding:4px 0 30px}.preview-note{margin:0 48px;color:#a9bfba;font-size:15px}#people svg{display:block}.alert-preview{padding:22px 48px;max-width:640px;margin:auto}.alert-preview .mp-stock-list{border:0}.alert-preview .mp-stock-card{margin:14px 0}.alert-preview .mp-stock-card p{font-size:16px}.alert-preview .mp-stock-heading b{font-size:17px}</style></head><body><div id="model-preview"><header><h1>Petunya · Current character models</h1><p>Actual game geometry rendered in Firefox. Separate model preview; the WebGL game map is unavailable here.</p></header><div id="people"></div><div class="labels"><span>Villagers</span><span>Soldiers</span></div><p class="preview-note">Faceted heads, hats and helmets, tunics, aprons, boots, weapons and articulated limbs.</p></div><div id="stock-preview" class="mp-root" style="display:none"><header><h1>Petunya · Current stock alerts</h1><p>Actual notification component, shown with an example settlement state.</p></header><div id="alerts" class="alert-preview"></div></div></body></html>`);
 console.log('Preview HTML set');
 await page.addScriptTag({content:script.outputFiles[0].text});
 console.log('Preview script added');await page.waitForFunction(()=>window.previewReady);await page.waitForTimeout(300);
 console.log('Capturing models');
 await page.screenshot({path:'artifacts/current-character-models-firefox.png',timeout:15000});
 await page.evaluate(()=>{document.querySelector('#model-preview').style.display='none';document.querySelector('#stock-preview').style.display='block'});await page.locator('.mp-stock-card').first().waitFor();await page.waitForTimeout(200);
 await page.screenshot({path:'artifacts/current-stock-alerts-firefox.png',fullPage:true});
 console.log('Saved Firefox character and stock-component previews.');
}finally{await browser.close()}
