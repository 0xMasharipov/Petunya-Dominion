// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ModelLibrary} from '../apps/web/src/campaign/models.ts';
import {piratePosts,piratePosition} from '../apps/web/src/campaign/pirateCrew.ts';
import {PirateDefences} from '../apps/web/src/campaign/navalCombat.ts';

test('pirates use connected ground rather than roofs or isolated low canopies',()=>{
 const root=new THREE.Group(),floor=new THREE.Mesh(new THREE.PlaneGeometry(8,6),new THREE.MeshBasicMaterial());floor.rotation.x=-Math.PI/2;floor.position.y=.8;root.add(floor);
 const canopy=new THREE.Mesh(new THREE.BoxGeometry(2,.1,2));canopy.position.set(0,4,0);root.add(canopy);
 const lowCanopy=new THREE.Mesh(new THREE.BoxGeometry(1,.1,1));lowCanopy.position.set(2,1.9,0);root.add(lowCanopy);
 const routes=piratePosts(root,6,0);assert.equal(routes.length,6);
 for(const post of routes)for(const p of post.path){assert.ok(Math.abs(p.y-.815)<1e-5);assert.ok(!(Math.abs(p.x)<1.2&&Math.abs(p.z)<1.2),'no route through the canopy projection');assert.ok(!(Math.abs(p.x-2)<.65&&Math.abs(p.z)<.65))}
 const sliver=new THREE.Group();sliver.add(new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,.8,0),new THREE.Vector3(.05,.8,.05),new THREE.Vector3(.05,.8,0)])));
 assert.deepEqual(piratePosts(sliver,6,0),[],'no invented sideways fallback on a tiny surface');
});
test('pirate beats follow sampled heights in both directions',()=>{
 const path=[new THREE.Vector3(0,1,0),new THREE.Vector3(1,1.2,0),new THREE.Vector3(2,1,0)],post={a:path[0],b:path[2],path};
 assert.deepEqual(piratePosition(post,.5).toArray(),[1,1.2,0]);assert.deepEqual(piratePosition(post,.25,true).toArray(),[1.5,1.1,0]);assert.deepEqual(piratePosition(post,-1).toArray(),post.a.toArray());assert.deepEqual(piratePosition(post,2).toArray(),post.b.toArray());
});
test('all six crew routes rest on the actual fortress dock mesh',async()=>{
 // Parse geometry without browser-only texture decoding; the binary mesh is unchanged.
 const bytes=await readFile('apps/web/public/assets/imported-meshy/v1/skull-island-fortress.glb'),length=bytes.readUInt32LE(12),json=JSON.parse(bytes.toString('utf8',20,20+length));delete json.images;delete json.textures;delete json.materials;for(const mesh of json.meshes)for(const primitive of mesh.primitives)delete primitive.material;
 const raw=JSON.stringify(json),chunk=Buffer.from(raw+' '.repeat((4-Buffer.byteLength(raw)%4)%4)),binary=bytes.subarray(20+length),data=Buffer.alloc(20+chunk.length+binary.length);data.write('glTF');data.writeUInt32LE(2,4);data.writeUInt32LE(data.length,8);data.writeUInt32LE(chunk.length,12);data.writeUInt32LE(0x4e4f534a,16);chunk.copy(data,20);binary.copy(data,20+chunk.length);
 const gltf=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),''),root=new THREE.Group();root.add(new ModelLibrary().normalize(gltf.scene,28,28));root.updateMatrixWorld(true);
 const posts=piratePosts(root,6,.12),ray=new THREE.Raycaster();assert.equal(posts.length,6);
 for(const post of posts)for(let i=0;i<=12;i++){
  const point=piratePosition(post,i/12);assert.ok(point.y<2.4,'crew never occupies the former palm-top route');ray.set(new THREE.Vector3(point.x,30,point.z),new THREE.Vector3(0,-1,0));const hit=ray.intersectObject(root,true)[0];assert.ok(hit);assert.ok(Math.abs(point.y-hit.point.y-.015)<.08,'feet follow real deck triangles');
 }
});
test('pirate bastion foundations reach below the sea even on a raised terrain rim',()=>{
 const defences=new PirateDefences();defences.sync({x:100,y:100,health:1600,maxHealth:1600,defeated:false,revealed:true,guns:[]},()=>4);
 for(const gun of defences.group.children.filter(g=>g.name==='pirate-gun')){const foundation=gun.getObjectByName('bastion-foundation')!;assert.ok(new THREE.Box3().setFromObject(foundation).min.y<-.55,'masonry reaches the water');}
});
