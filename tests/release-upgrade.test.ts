import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CONTENT_VERSION,SCALE} from '../packages/content/src/index.ts';
import {NEW_MAP_IDS,harborPoint} from '../packages/content/src/maps.ts';
import {createCampaign,makeBuilding} from '../packages/simulation/src/state.ts';
import {applyCommand,placementError} from '../packages/simulation/src/commands.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {previewPlacementError} from '../packages/simulation/src/planning.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {reduceModelPolygons,graphicsPreset} from '../apps/web/src/campaign/graphics.ts';
import {waterfront,PIER_DECK} from '../apps/web/src/campaign/waterfront.ts';
import type {CampaignState} from '../packages/simulation/src/types.ts';
let serial=0;
const command=(s:CampaignState,seatId:string,payload:unknown)=>applyCommand(s,seatId,{id:'release-regression-'+ ++serial,sequence:s.seats[seatId].sequence+1,contentVersion:CONTENT_VERSION,payload});

test('every online seat can found its own port and place a civic center through its private view',()=>{
 for(const map of NEW_MAP_IDS){
  let s=createCampaign('release','Online capitals',map,42,'verdant');s.status='running';for(const seat of Object.values(s.seats)){seat.connected=seat.human=true}
  for(const seat of Object.values(s.seats)){
   const ship=Object.values(s.units).find(u=>u.nationId===seat.nationId)!;
   const founded=command(s,seat.id,{type:'found_port',shipId:ship.id,...harborPoint(map,ship),orientation:0});assert.equal(founded.result.accepted,true,map+seat.id);s=founded.state;
  }
  for(const b of Object.values(s.buildings))b.construction=null;
  for(const seat of Object.values(s.seats)){
   const view=playerView(s,seat.id),t=view.settlements[0],point={x:t.x,y:t.y};assert.equal(t.nationId,view.nation.id);
   assert.equal(previewPlacementError(view,t.id,'town_hall',point,0,map,42),null,map+seat.id+' preview');
   assert.equal(placementError(s,seat.nationId,t.id,'town_hall',point.x,point.y),null);
   const built=command(s,seat.id,{type:'build',kind:'town_hall',settlementId:t.id,...point,orientation:0});assert.equal(built.result.accepted,true,map+seat.id+' command');s=built.state;
   const hall=Object.values(s.buildings).find(b=>b.settlementId===t.id&&b.kind==='town_hall')!;assert.equal(hall.nationId,seat.nationId);
   assert.ok(playerView(s,seat.id).buildings.some(b=>b.id===hall.id));
  }
 }
});
test('civic paving debits only its owner, is idempotent, and persists with the building',()=>{
 let s=developedCampaign('paving','Paving','verdant_strait',42,'verdant');s.status='running';
 const t=s.settlements['settlement-1'],hall=Object.values(s.buildings).find(b=>b.nationId==='nation-1'&&b.kind==='town_hall')!;hall.construction=null;t.inventory.available.stone=100*SCALE;t.inventory.available.gems=20*SCALE;s.nations['nation-1'].gold=5000*SCALE;
 const original=structuredClone(s),payload={type:'civic_paving',buildingId:hall.id,kind:'marble'};
 const foreign=command(s,'seat-2',payload);assert.equal(foreign.result.accepted,false);assert.equal(s.buildings[hall.id].paving,undefined);
 const paved=command(s,'seat-1',payload);assert.equal(paved.result.accepted,true);s=paved.state;assert.equal(s.buildings[hall.id].paving,'marble');assert.equal(s.nations['nation-1'].gold,original.nations['nation-1'].gold-650*SCALE);assert.equal(s.settlements[t.id].inventory.available.gems,18*SCALE);
 assert.equal(command(s,'seat-1',payload).result.accepted,false);assert.equal(JSON.parse(JSON.stringify(s)).buildings[hall.id].paving,'marble');
 const house=makeBuilding(s,t.id,'residence',t.x+20,t.y);s.buildings[house.id]=house;assert.equal(command(s,'seat-1',{...payload,buildingId:house.id}).result.accepted,false);
});
test('low quality reduces indexed geometry while retaining texture coordinates, material and skin attributes',async()=>{
 const geometry=new THREE.SphereGeometry(1,48,32),material=new THREE.MeshStandardMaterial({map:new THREE.Texture()}),mesh=new THREE.Mesh(geometry,material),root=new THREE.Group();root.add(mesh);
 geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(new Uint16Array(geometry.attributes.position.count*4),4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count*4),4));
 const triangles=geometry.index!.count,uv=Array.from(geometry.attributes.uv.array);await reduceModelPolygons(root,'low');assert.ok(mesh.geometry.index!.count<triangles*.8);assert.equal(mesh.material,material);assert.deepEqual(Array.from(mesh.geometry.attributes.uv.array),uv);assert.ok(mesh.geometry.attributes.skinIndex&&mesh.geometry.attributes.skinWeight);assert.deepEqual(graphicsPreset('low'),graphicsPreset('high'));assert.deepEqual(graphicsPreset('medium'),graphicsPreset('high'));
 mesh.geometry.dispose();material.map!.dispose();material.dispose();
});
test('harbor foundations reach elevated land and retain a low tidal deck with connecting steps',()=>{
 const map='crown_seas',port=harborPoint(map,{x:400,y:300}),quay=waterfront(map,{kind:'trading_harbor',...port,orientation:0},null,true,2)!;
 const base=quay.getObjectByName('quay-foundation') as THREE.Mesh;assert.ok(base);base.geometry.computeBoundingBox();assert.ok(base.position.y+base.geometry.boundingBox!.max.y>1.8);
 assert.ok(quay.children.some(n=>n instanceof THREE.Mesh&&Math.abs(n.position.y-PIER_DECK)<.02),'working deck remains at the water');
 assert.ok(quay.children.some(n=>n.position.y>PIER_DECK+.1&&n.position.y<1.8),'stone steps bridge the height');
});

test('release model manifest verifies self-contained textures, geometry, skins and motion',async()=>{
 const {readFile}=await import('node:fs/promises'),{createHash}=await import('node:crypto');
 const manifest=JSON.parse(await readFile('apps/web/public/assets/meshy/v2/manifest.json','utf8'));assert.equal(manifest.models.length,6);
 for(const model of manifest.models){assert.ok(model.previewTaskId&&model.textureTaskId);for(const file of model.files){
  const bytes=await readFile('apps/web/public'+file.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),file.sha256);assert.equal(bytes.length,file.bytes);
  if(!file.path.endsWith('.glb'))continue;const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));assert.equal(bytes.readUInt32LE(8),bytes.length);assert.ok(file.triangles>0&&file.triangles<15000);assert.ok(file.textured);assert.ok(gltf.buffers.every((b:{uri?:string})=>!b.uri));assert.ok(gltf.images.every((i:{bufferView?:number;uri?:string})=>i.bufferView!==undefined&&!i.uri));
  if(/walking|running/.test(file.path)){assert.ok(gltf.skins?.length&&gltf.animations?.length);assert.ok(file.skins>0&&file.animations.length>0)}
 }}
});
