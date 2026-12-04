// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {fitGeneratedUnit} from '../apps/web/src/campaign/meshyRendering.ts';
import {bazaarSquare} from '../apps/web/src/campaign/dominionScenes.ts';
import {ModelLibrary} from '../apps/web/src/campaign/models.ts';
import {SuppliedRockBatch} from '../apps/web/src/campaign/suppliedRocks.ts';
function model(w:number,h:number,d:number){const g=new THREE.Group(),m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial());m.position.set(2,h/2,-3);g.add(m);return g}
const bounds=(g:THREE.Object3D)=>new THREE.Box3().setFromObject(g);
test('imported citizens, infantry and officers share an adult scale, with grounded feet',()=>{
 const sizes=['citizen','line_infantry','militia','officer'].map((kind,i)=>{const fitted=fitGeneratedUnit(model(10+i,100+i*20,12),kind),b=bounds(fitted);assert.ok(Math.abs(b.min.y)<1e-6);assert.ok(Math.abs(b.getCenter(new THREE.Vector3()).x)<1e-6);return b.getSize(new THREE.Vector3()).y});
 assert.ok(sizes.every(h=>h>.4&&h<.48));assert.ok(Math.max(...sizes)-Math.min(...sizes)<.01);
 const rider=bounds(fitGeneratedUnit(model(2,3,2),'dragoons')).getSize(new THREE.Vector3()).y;assert.ok(rider>sizes[0]&&rider<sizes[0]*1.8);
 const gun=bounds(fitGeneratedUnit(model(3,2,5),'field_guns')).getSize(new THREE.Vector3());assert.ok(gun.x<.6&&gun.z<1.2);
});
test('bazaar stalls sit on their paving, face the aisle and never overlap or leave the square',async()=>{
 let i=0;const square=await bazaarSquare(async()=>model(1.1+(i++%2)*.9,1.6,1),async()=>new THREE.Texture());
 const stalls=square.children.filter(n=>n.name.startsWith('bazaar-stall-'));assert.equal(stalls.length,5);
 const boxes=stalls.map(s=>bounds(s));
 for(const b of boxes){assert.ok(b.min.x>-5&&b.max.x<5&&b.min.z>-4&&b.max.z<4);assert.ok(b.min.y>.06&&b.min.y<.08);assert.ok(b.max.y<1.1);assert.ok(b.max.z<-.9||b.min.z>.9,'Clear central aisle')}
 for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++)assert.equal(boxes[a].intersectsBox(boxes[b]),false);
 assert.deepEqual(stalls.map(n=>n.rotation.y),[0,0,0,Math.PI,Math.PI]);
 const library=new ModelLibrary();assert.equal(library.normalize(square,10,8),square,'Already fitted ground must not be scaled twice');library.dispose();
});
test('tall supplied buildings keep proportions while staying inside their placement footprint',()=>{
 const library=new ModelLibrary(),source=model(2,30,2);source.userData.dominionModel='stonekeep-castle';const fitted=library.normalize(source,4,4),size=bounds(fitted).getSize(new THREE.Vector3());
 assert.ok(size.y<=3.21&&size.x<4&&size.z<4);assert.ok(Math.abs(size.y/size.x-15)<1e-6);library.dispose();
});
test('supplied rock batches preserve UVs and atlas textures without expanding flat sources into giant boulders',()=>{
 const source=model(8,.3,2),map=new THREE.Texture();(source.children[0] as THREE.Mesh).material=new THREE.MeshStandardMaterial({map});
 const batch=new SuppliedRockBatch(source,2,'gold');batch.place(0,0,0,0,1,0);batch.place(1,5,0,0,1,0,true);batch.finish(2);
 const mesh=batch.meshes[0];mesh.geometry.computeBoundingBox();assert.ok(mesh.geometry.boundingBox!.max.x-mesh.geometry.boundingBox!.min.x<=1.01);const hidden=new THREE.Matrix4();mesh.getMatrixAt(1,hidden);assert.equal(hidden.determinant(),0);assert.equal((mesh.material as THREE.MeshStandardMaterial).map,map);assert.ok(mesh.geometry.getAttribute('uv'));assert.equal((mesh.material as THREE.MeshStandardMaterial).userData.deposit,'gold');
});
test('selected extra models and derived textures retain verifiable runtime and source records',async()=>{
 const {readFile}=await import('node:fs/promises'),{createHash}=await import('node:crypto'),hash=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
 const manifest=JSON.parse(await readFile('apps/web/public/assets/dominion-extras/v1/manifest.json','utf8'));
 assert.equal(manifest.newGeneration,false);assert.equal(manifest.models.length,24);
 for(const m of manifest.models){
  const bytes=await readFile('apps/web/public'+m.path);assert.equal(hash(bytes),m.sha256);assert.equal(bytes.length,m.bytes);assert.match(m.sourceSha256,/^[a-f0-9]{64}$/);assert.equal(m.processingCredits,0);
  const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));assert.equal(gltf.buffers.length,1);assert.ok(gltf.images.every((i:{uri?:string;bufferView?:number})=>!i.uri&&i.bufferView!==undefined));assert.ok(!gltf.animations?.length&&!gltf.skins?.length);
  let triangles=0;for(const mesh of gltf.meshes)for(const p of mesh.primitives){triangles+=gltf.accessors[p.indices].count/3;const a=gltf.accessors[p.attributes.POSITION];assert.ok(a.min.every(Number.isFinite)&&a.max.every(Number.isFinite));assert.ok(p.attributes.TEXCOORD_0!==undefined)}assert.equal(triangles,m.triangles);
 }
 for(const image of manifest.images){const bytes=await readFile('apps/web/public'+image.path);assert.equal(hash(bytes),image.sha256);assert.equal(image.newGeneration,false)}
});


test('new landmarks reserve larger ground while old placements keep their original bounds',async()=>{
 const {BUILDINGS,buildingSize}=await import('../packages/content/src/index.ts'),{makeBuilding}=await import('../packages/simulation/src/state.ts'),{developedCampaign}=await import('../packages/simulation/test/fixtures.ts'),{buildingTransform}=await import('../packages/simulation/src/planning.ts'),{dimensions}=await import('../packages/simulation/src/visibility.ts');
 const state=developedCampaign('size-migration','Sizing','crown_seas',42,'verdant');
 for(const kind of ['ancient_temple','bazaar_square']){const b=makeBuilding(state,'settlement-1',kind,350,740);assert.deepEqual(buildingSize(b),BUILDINGS[kind].size);assert.deepEqual(dimensions(b),BUILDINGS[kind].size);const saved=JSON.parse(JSON.stringify(b));assert.deepEqual(buildingSize(saved),BUILDINGS[kind].size);delete saved.footprint;assert.deepEqual(buildingSize(saved),[6,6]);assert.equal(buildingTransform(saved).width,6);assert.equal(buildingTransform(saved).centerX,353);b.orientation=1;assert.deepEqual(dimensions(b),[BUILDINGS[kind].size[1],BUILDINGS[kind].size[0]])}
 const temple=BUILDINGS.ancient_temple;assert.ok(Object.values(BUILDINGS).filter(b=>b.id!==temple.id).every(b=>b.size[0]*b.size[1]<temple.size[0]*temple.size[1]),'Temple has the largest reserved ground');
});
