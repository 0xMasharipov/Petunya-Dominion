// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
// Local review only: never submits a paid generation or modification.
import {build} from 'esbuild';
import {chromium} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';
import {startDesktopServer} from '../apps/desktop/src/server.mjs';

const out=path.resolve('artifacts/government-agency/models-v1');
const manifest=JSON.parse(await readFile(out+'/manifest.json','utf8'));
for(const model of manifest.models)for(const file of Object.values(model.files)){
 const bytes=await readFile(path.join(out,file.path));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),file.sha256);
 assert.equal(bytes.length,file.bytes);
}
const cards=manifest.models.map(m=>`<article><h2>Level ${m.level} · ${m.name}</h2><a href="${m.providerPreviews.front}"><img src="${m.providerPreviews.front}" alt="Rendered level ${m.level} preview"></a><p><a href="${m.files.detailed.path}" download>Textured detailed GLB · ${(m.files.detailed.bytes/1048576).toFixed(1)} MiB</a></p><p><a href="${m.files.lowPoly.path}" download>Normal-only lightweight GLB · ${m.files.lowPoly.triangles.toLocaleString()} triangles</a></p><p><a href="previews/native-level-${m.level}-roof.png">Actual mesh: roof and courtyards</a></p><div>${Object.entries(m.providerPreviews).map(([view,url])=>`<a href="${url}">${view}</a>`).join(' · ')}</div></article>`).join('');
await writeFile(out+'/index.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>Veiled Council · Generated models</title><style>body{margin:0;padding:24px;background:#18231e;color:#eee6d5;font:15px system-ui,sans-serif}h1,h2{font-family:Georgia,serif;font-weight:400}h1{font-size:38px}a{color:#e4c687;text-underline-offset:4px}.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}article{padding:18px;background:#26332b;border:1px solid #53614e;border-radius:6px}article img{width:100%;aspect-ratio:1;object-fit:contain;background:#808080}p{line-height:1.6}select,button{padding:10px;margin:5px;border:1px solid #c2ad77;border-radius:4px;background:#24372d;color:#f5edda}#canvas{width:100%;max-width:900px}canvas{display:block;width:100%;height:auto}#status{min-height:28px;color:#e4c687}.viewer{margin-top:30px;padding:20px;border:1px solid #53614e}button:focus-visible,a:focus-visible,select:focus-visible{outline:3px solid #ffe39e;outline-offset:3px}@media(max-width:900px){.cards{grid-template-columns:1fr}}</style><h1>The Veiled Council</h1><p>Three generated buildings · 120 Meshy credits reported. Detailed models include colour and PBR maps. Lightweight copies have UVs and a normal map, with no colour textures.</p><p><a href="manifest.json">Model records, hashes and task IDs</a> · <a href="verification.json">Local render checks</a></p><div class="cards">${cards}</div><section class="viewer"><h2>Inspect the actual GLB</h2><p>Choose a level and version, then load it. Drag to orbit and scroll to zoom. This viewer requires a local HTTP server.</p><label>Level <select id="level"><option value="1">1 · Veiled Registry</option><option value="2">2 · Inner Council</option><option value="3">3 · Grand Veiled Council</option></select></label><label>Version <select id="variant"><option value="detailed">Textured detailed</option><option value="lowPoly">Lightweight · normal only</option></select></label><button id="load">Load model</button><label>View <select id="view"><option value="front">Front</option><option value="right">Right</option><option value="back">Rear</option><option value="left">Left</option><option value="roof">Roof and courtyards</option></select></label><p id="status" role="status">Detailed masters are large; only the selected model loads.</p><div id="canvas"></div></section><script type="module" src="render.js"></script></html>`);
await build({stdin:{resolveDir:process.cwd(),contents:`
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const manifest=await fetch('manifest.json').then(r=>r.json());
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(900,760);renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
document.querySelector('#canvas').append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#d7ddd7');scene.add(new THREE.HemisphereLight('#fff5df','#71817b',2.1));
const sun=new THREE.DirectionalLight('#fff0d3',2.4);sun.position.set(-3,7,5);scene.add(sun);
const camera=new THREE.PerspectiveCamera(35,900/760,.01,100),controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;
let root=null,active=null,centerY=.4;
function dispose(){if(!root)return;scene.remove(root);const maps=new Set(),materials=new Set(),geometries=new Set();root.traverse(n=>{if(!n.isMesh)return;geometries.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)maps.add(v)}});for(const g of geometries)g.dispose();for(const t of maps)t.dispose();for(const m of materials)m.dispose();root=null;renderer.renderLists.dispose();}
function setView(view){const offsets={front:[0,1.35,3.7],right:[3.7,1.35,0],back:[0,1.35,-3.7],left:[-3.7,1.35,0],roof:[0,4.2,.001]};camera.position.set(...offsets[view]);camera.position.y+=centerY;controls.target.set(0,centerY,0);camera.lookAt(controls.target);controls.update();renderer.render(scene,camera);}
function report(){let triangles=0;const maps=new Set();root.traverse(n=>{if(!n.isMesh)return;triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;for(const m of Array.isArray(n.material)?n.material:[n.material])for(const value of Object.values(m))if(value?.isTexture)maps.add(value)});for(const map of maps){if(!map.image?.width||!map.image?.height)throw Error('Texture image did not decode');if(!renderer.properties.get(map).__webglTexture)throw Error('Texture was not uploaded to GPU')}return {...active,triangles,textures:maps.size,textureSizes:[...maps].map(t=>[t.image.width,t.image.height]),rendererGeometries:renderer.info.memory.geometries};}
window.modelView=async(level,variant)=>{dispose();const model=manifest.models.find(m=>m.level===level),file=model.files[variant],gltf=await new GLTFLoader().loadAsync(file.path);root=new THREE.Group();root.add(gltf.scene);root.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());if(!size.toArray().every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid model bounds');const scale=2/Math.max(...size.toArray());root.scale.setScalar(scale);root.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);centerY=size.y*scale/2;scene.add(root);root.updateMatrixWorld(true);active={level,variant,sourceSize:size.toArray()};setView('front');await renderer.compileAsync(scene,camera);renderer.render(scene,camera);const result=report();if(result.triangles!==file.triangles)throw Error('Scene triangle count differs from delivery record');return result;};
window.modelCamera=view=>setView(view);
document.querySelector('#load').onclick=async()=>{const status=document.querySelector('#status');status.textContent='Loading selected model…';try{const r=await window.modelView(Number(document.querySelector('#level').value),document.querySelector('#variant').value);setView(document.querySelector('#view').value);status.textContent=r.triangles.toLocaleString()+' triangles · '+r.textures+' decoded texture maps';}catch(e){status.textContent=e.message;throw e}};
document.querySelector('#view').onchange=e=>{if(root)setView(e.target.value)};controls.addEventListener('change',()=>renderer.render(scene,camera));setView('front');
`},bundle:true,format:'esm',target:'es2022',outfile:out+'/render.js'});

const server=await startDesktopServer({assets:out,port:0});let browser;
if(process.argv.includes('--serve')){
 console.log(JSON.stringify({viewer:server.origin,localOnly:true,expiresInMinutes:30}));
 const stop=()=>server.close().finally(()=>process.exit(0));
 setTimeout(stop,30*60*1000);process.once('SIGINT',stop);process.once('SIGTERM',stop);
 await new Promise(()=>{});
}
try{
 browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1000,height:1100}}),errors=[],missing=[];page.setDefaultTimeout(180000);
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)missing.push(r.url())});
 await page.goto(server.origin);await page.waitForFunction(()=>window.modelView);
 const reports=[];
 for(const model of manifest.models){
  for(const variant of ['detailed','lowPoly']){
   const report=await page.evaluate(async({level,variant})=>window.modelView(level,variant),{level:model.level,variant});
   assert.ok(report.textures>0);assert.equal(report.rendererGeometries,1);
   if(variant==='detailed'){
    await page.locator('canvas').screenshot({path:out+'/previews/native-level-'+model.level+'-front.png'});
    await page.evaluate(()=>window.modelCamera('roof'));
    await page.locator('canvas').screenshot({path:out+'/previews/native-level-'+model.level+'-roof.png'});
   }else await page.locator('canvas').screenshot({path:out+'/previews/native-level-'+model.level+'-low-poly.png'});
   reports.push(report);console.log(JSON.stringify(report));
  }
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 await writeFile(out+'/verification.json',JSON.stringify({reports,errors,missing,renderer:'Headless Chromium with SwiftShader; correctness and texture upload checks, not a hardware FPS benchmark.'},null,2)+'\n');
 console.log('Six actual GLBs rendered successfully; detailed courtyard captures saved.');
}finally{await browser?.close();await server.close()}
