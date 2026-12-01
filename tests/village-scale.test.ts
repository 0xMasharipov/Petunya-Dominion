import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {defaultHeraldry} from '../packages/content/src/heraldry.ts';
import {BUILDINGS} from '../packages/content/src/index.ts';
import {PeopleBatch} from '../apps/web/src/campaign/people.ts';
import {residenceModel,mainStructureModel} from '../apps/web/src/campaign/architecture.ts';
import {constructionImage,NAVIGATION_ICONS,navigationImage} from '../apps/web/src/campaign/buildingArtwork.ts';
const flag=defaultHeraldry('#537858');
test('animated villagers and soldiers fit through the normalized cottage doorway',()=>{
 const house=residenceModel(1,0,flag),bounds=new THREE.Box3().setFromObject(house),size=bounds.getSize(new THREE.Vector3()),fit=Math.min(1.88/size.x,1.88/size.z),doorHeight=house.userData.doorHeight*fit;
 for(const soldiers of [false,true]){const batch=new PeopleBatch(3,soldiers);batch.begin(3);for(const time of [0,1,3,8]){
  for(let i=0;i<3;i++)batch.person(i,0,0,0,0,time,true,i,flag.primary);batch.finish();batch.group.updateMatrixWorld(true);
  const people=new THREE.Box3();for(const mesh of batch.group.children as THREE.InstancedMesh[]){mesh.computeBoundingBox();people.union(mesh.boundingBox!)}
  assert.ok(people.max.y<doorHeight*.8,`${soldiers?'Soldier':'Villager'} ${people.max.y} must leave headroom beneath doorway ${doorHeight}`);assert.ok(people.max.y>.3);
 }}
});
test('house upgrades change silhouette, preserve warm panes and batch static detail',()=>{
 const heights:number[]=[];for(let level=1;level<=4;level++){const house=residenceModel(level,level-1,flag);heights.push(new THREE.Box3().setFromObject(house).max.y);assert.ok(house.userData.warmWindowCount>=3);let draws=0,lit=0;
 house.traverse(node=>{if(node instanceof THREE.Mesh){draws++;const material=node.material as THREE.MeshStandardMaterial;if(material.emissiveIntensity>.3&&material.emissive.getHex()!==0)lit++;assert.ok(Array.from(node.geometry.attributes.position.array).every(Number.isFinite))}});assert.ok(lit>0);assert.ok(draws<=24,`Too many static draws: ${draws}`)}assert.ok(heights[1]>heights[0]);assert.ok(heights[2]>heights[1]);
});
test('main civic, storage and military buildings have finite footprint-contained variants',()=>{
 for(const kind of ['marketplace','warehouse','school','university','hospital','bank','tavern','barracks','watchtower','trading_harbor','shipyard','customs_house','repair_dock','bakery','apothecary','fire_station','freight_depot'])for(const level of [1,2,3]){const model=mainStructureModel(kind,level,flag)!;assert.equal(model.userData.structureKind,kind);const size=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());assert.ok(size.x<=BUILDINGS[kind].size[0]*1.05,`${kind} width ${size.x}`);assert.ok(size.z<=BUILDINGS[kind].size[1]*1.05,`${kind} depth ${size.z}`);assert.ok(model.userData.warmWindowCount>=4)}assert.equal(mainStructureModel('grain_farm',1,flag),null);
});
test('all construction choices have readable illustrations and menu symbols preserve alpha',()=>{
 const seen=new Set<string>();for(const kind of Object.keys(BUILDINGS)){const file='apps/web/public'+constructionImage(kind);const bytes=readFileSync(file);if(kind==='bank'){assert.equal(bytes.subarray(1,4).toString(),'PNG');assert.ok(bytes.readUInt32BE(16)>=1024)}else{assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP')}assert.ok(bytes.length>1000);seen.add(file)}assert.equal(seen.size,89);
 for(const kind of NAVIGATION_ICONS){const bytes=readFileSync('apps/web/public'+navigationImage(kind));assert.equal(bytes[25],6);assert.equal(bytes.readUInt32BE(16),128)}
});
