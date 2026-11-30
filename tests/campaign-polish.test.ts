import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {terrainChunks,refreshTerrainBounds,spatialBins} from '../apps/web/src/campaign/spatialRendering.ts';
import {WorldLoading} from '../apps/web/src/campaign/WorldLoading.ts';
import {FARM_ANIMALS} from '../apps/web/src/campaign/farmAnimals.ts';
import {NatureInstances} from '../apps/web/src/campaign/nature.ts';
import {modularBuilding} from '../apps/web/src/campaign/modular.ts';
import {defaultHeraldry} from '../packages/content/src/heraldry.ts';
import {releaseModel} from '../apps/web/src/campaign/resources.ts';

test('terrain sectors preserve every picking triangle and track changed foundation bounds',()=>{
 const source=new THREE.PlaneGeometry(512,512,16,16);source.rotateX(-Math.PI/2);const group=terrainChunks(source,new THREE.MeshBasicMaterial());
 const actual=group.children.flatMap(o=>Array.from((o as THREE.Mesh).geometry.index!.array));
 const triangleKeys=(values:number[])=>Array.from({length:values.length/3},(_,i)=>values.slice(i*3,i*3+3).join(',')).sort();
 assert.deepEqual(triangleKeys(actual),triangleKeys(Array.from(source.index!.array)));
 assert.ok(group.children.length>8);for(const o of group.children){const geometry=(o as THREE.Mesh).geometry;assert.equal(geometry.attributes.position,source.attributes.position);assert.ok(geometry.boundingSphere!.radius<150)}
 source.attributes.position.setY(0,40);refreshTerrainBounds(group);assert.ok(group.children.some(o=>(o as THREE.Mesh).geometry.boundingBox!.max.y===40));
 const camera=new THREE.PerspectiveCamera(45,1,.5,3000);camera.position.set(0,70,80);camera.lookAt(0,0,0);camera.updateMatrixWorld();const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const visible=group.children.filter(o=>frustum.intersectsObject(o)).reduce((sum,o)=>sum+(o as THREE.Mesh).geometry.index!.count,0);assert.ok(visible>0&&visible<source.index!.count*.6);releaseModel(group);source.dispose();
});
test('scenery sectors and instance bounds follow world coordinates, including removed trees',()=>{
 assert.equal(spatialBins([{x:0,y:0},{x:5,y:5},{x:260,y:5}]).length,2);const batch=new NatureInstances('oak',2);batch.place(0,100,0,100,3,0);batch.place(1,110,0,100,3,0);batch.finish(2);
 for(const mesh of batch.meshes){assert.ok(mesh.frustumCulled);assert.ok(mesh.boundingSphere!.center.x>90);assert.ok(mesh.boundingSphere!.radius<25)}
 batch.place(1,100,0,100,0,0,true);batch.finish(1);for(const mesh of batch.meshes)assert.equal(mesh.count,1);releaseModel(batch.group);
});
test('optional asset failure completes real loading and later requests form another wait cycle',async()=>{
 const updates:any[]=[];const loading=new WorldLoading(p=>updates.push(p));loading.manager.itemStart('cow');loading.manager.itemStart('horse');let complete=false;const wait=loading.wait().then(()=>complete=true);loading.manager.itemError('horse');loading.manager.itemEnd('horse');await Promise.resolve();assert.equal(complete,false);loading.manager.itemEnd('cow');await wait;assert.equal(complete,true);assert.equal(updates.at(-1).loaded,2);assert.deepEqual(updates.at(-1).failed,['horse']);
 loading.manager.itemStart('prop');let later=false;const next=loading.wait().then(()=>later=true);await Promise.resolve();assert.equal(later,false);loading.manager.itemEnd('prop');await next;assert.equal(later,true);
});
test('farms select their named animals and working buildings have purpose-specific equipment',()=>{
 assert.equal(FARM_ANIMALS.sheep_farm.kind,'sheep');assert.equal(FARM_ANIMALS.cattle_farm.kind,'cow');assert.equal(FARM_ANIMALS.stables.kind,'horse');
 for(const [kind,tag]of Object.entries({stone_quarry:'open_excavation',clay_pit:'open_excavation',sand_pit:'open_excavation',coal_mine:'excavation',power_station:'generator_flywheel',weaving_workshop:'loom_equipment',printing_house:'printing_equipment',toolmaker:'anvil_equipment',parliament:'parliament_dome',school:'school_books',bank:'coin_stacks',fire_station:'fire_pump',commercial_exchange:'trade_scales'})){const model=modularBuilding(kind,1,0,defaultHeraldry())!;assert.ok(model.userData.pieces.includes(tag),kind);releaseModel(model)}
});
