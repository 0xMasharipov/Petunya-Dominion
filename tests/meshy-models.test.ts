import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {BUILDINGS,UNITS} from '../packages/content/src/index.ts';
import {ModelLibrary,releaseModel} from '../apps/web/src/campaign/models.ts';
import {fitGeneratedUnit,inPlaceClip} from '../apps/web/src/campaign/meshyRendering.ts';
import registry from '../apps/web/src/campaign/assets/meshy-models.json' with {type:'json'};
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';
import {articulatedWindmill} from '../apps/web/src/campaign/movingBuildings.ts';
import {installFlagBody} from '../apps/web/src/campaign/heraldry.ts';

test('generated bank is a verified textured GLB with bounded geometry and no external dependencies',async()=>{
 const manifest=JSON.parse(await readFile('apps/web/public/assets/meshy/v1/manifest.json','utf8')),bank=manifest.models.find((m:{id:string})=>m.id==='bank');assert.ok(bank);
 const bytes=await readFile('apps/web/public'+bank.path);assert.equal(bytes.toString('utf8',0,4),'glTF');assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);assert.equal(createHash('sha256').update(bytes).digest('hex'),bank.sha256);
 const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)).trim());assert.ok(gltf.meshes.length>0);assert.ok(gltf.materials.some((m:{pbrMetallicRoughness?:{baseColorTexture?:unknown}})=>m.pbrMetallicRoughness?.baseColorTexture));assert.ok(gltf.buffers.every((b:{uri?:string})=>!b.uri));assert.ok(gltf.images.every((i:{bufferView?:number;uri?:string})=>i.bufferView!==undefined||i.uri?.startsWith('data:')));assert.ok(bank.triangles>0&&bank.triangles<=3450);assert.equal(bank.consumedCredits,15);
});
test('the generated library covers every building and unit and all delivered GLBs are self-contained',async()=>{
 const native=new Set(['dirt_road','paved_road','cobblestone_road','concrete_road','bridge','railway','flagpole','statue','fountain','hedge','town_square','flowering_bush','arcade_plaza','chapel','small_church','church','mosque','ancient_temple','royal_pavilion','bazaar_square','government_agency']);
 assert.deepEqual(Object.keys(registry.buildings).sort(),Object.keys(BUILDINGS).filter(id=>!native.has(id)).sort());assert.deepEqual(Object.keys(registry.units).sort(),Object.keys(UNITS).sort());assert.ok(registry.world['pirate-cove']);assert.equal(Object.keys(registry.rigs).length,6);
 let models=0;
 for(const file of ['manifest.json','units-manifest.json','parts-manifest.json','rigs-manifest.json']){
  const manifest=JSON.parse(await readFile('apps/web/public/assets/meshy/v1/'+file,'utf8'));
  const entries=manifest.models??manifest.rigs.flatMap((rig:any)=>Object.entries(rig.files).map(([motion,model])=>({...model as object,id:rig.id,motion})));
  for(const model of entries){
   const bytes=await readFile('apps/web/public'+model.path);assert.equal(bytes.toString('utf8',0,4),'glTF',model.id);assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);assert.equal(bytes.length,model.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),model.sha256);
   const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)).trim());assert.ok(gltf.meshes.length);assert.ok(gltf.buffers.every((b:any)=>!b.uri));assert.ok(gltf.images.length);assert.ok(gltf.images.every((i:any)=>i.bufferView!==undefined||i.uri?.startsWith('data:')));assert.ok(model.triangles>0&&model.triangles<7000);
   if(model.motion){assert.ok(gltf.skins.length);if(model.motion!=='rigged')assert.ok(gltf.animations.length)}else models++;
  }
 }
 assert.equal(models,103);assert.ok(registry.parts['windmill-body']);assert.ok(registry.parts['flagpole-body']);
});
test('windmill sails rotate independently while the generated tower remains fixed',()=>{
 const model=new THREE.Group();model.add(new THREE.Mesh(new THREE.BoxGeometry(2,6,2),new THREE.MeshStandardMaterial()));const content=articulatedWindmill(model,5,5),tower=content.getObjectByName('windmill-tower')!,rotor=content.getObjectByName('windmill')!;content.updateMatrixWorld(true);const before=tower.matrixWorld.clone(),rotorBefore=rotor.quaternion.clone();rotor.rotation.z=.7;content.updateMatrixWorld(true);assert.ok(tower.matrixWorld.equals(before));assert.ok(!rotor.quaternion.equals(rotorBefore));assert.equal(rotor.children.length,5);const mount=content.getObjectByName('windmill-axle')!;assert.ok(mount.position.y>0);releaseModel(content);
});
test('generated flag hardware preserves the editable cloth and its texture',()=>{
 const flag=new THREE.Group(),old=new THREE.Group(),cloth=new THREE.Mesh(new THREE.PlaneGeometry(2,1),new THREE.MeshStandardMaterial({map:new THREE.Texture()}));old.name='flag-body';flag.add(old);cloth.name='animated-banner';flag.add(cloth);flag.userData.flagHeight=4.5;const texture=cloth.material.map;const model=new THREE.Group();model.add(new THREE.Mesh(new THREE.BoxGeometry(.5,10,.5),new THREE.MeshStandardMaterial()));installFlagBody(flag,model);assert.equal(cloth.parent,flag);assert.equal(cloth.material.map,texture);assert.equal(old.parent,null);assert.equal(flag.getObjectByName('flag-body')?.userData.meshy,true);const bounds=new THREE.Box3().setFromObject(flag.getObjectByName('flag-body')!);assert.ok(Math.abs(bounds.getSize(new THREE.Vector3()).y-4.69)<1e-6);releaseModel(flag);texture?.dispose();
});
test('imported walking clips preserve vertical motion and limb tracks while removing root travel',()=>{
 const source=new THREE.AnimationClip('walk',1,[new THREE.VectorKeyframeTrack('Hips.position',[0,1],[1,2,3,4,5,6]),new THREE.VectorKeyframeTrack('LeftHand.position',[0,1],[7,8,9,10,11,12])]);
 const clip=inPlaceClip(source);assert.deepEqual([...clip.tracks[0].values],[1,2,3,1,5,3]);assert.deepEqual([...clip.tracks[1].values],[7,8,9,10,11,12]);assert.deepEqual([...source.tracks[0].values],[1,2,3,4,5,6]);
});
test('generated units have grounded heights and ships keep their long axis along the direction of travel',()=>{
 const person=new THREE.Group();person.add(new THREE.Mesh(new THREE.BoxGeometry(2,4,2)));const unit=fitGeneratedUnit(person,'militia'),bounds=new THREE.Box3().setFromObject(unit);assert.ok(Math.abs(bounds.min.y)<1e-6);assert.ok(Math.abs(bounds.getSize(new THREE.Vector3()).y-.4375)<1e-6);
 const vessel=new THREE.Group();vessel.add(new THREE.Mesh(new THREE.BoxGeometry(20,5,6)));const ship=fitGeneratedUnit(vessel,'frigate'),size=new THREE.Box3().setFromObject(ship).getSize(new THREE.Vector3());assert.ok(size.z>size.x);assert.equal(ship.position.y,-.55);releaseModel(unit);releaseModel(ship);
 const cannon=new THREE.Group();cannon.add(new THREE.Mesh(new THREE.BoxGeometry(8,3,3)));const gun=fitGeneratedUnit(cannon,'field_guns'),gunSize=new THREE.Box3().setFromObject(gun).getSize(new THREE.Vector3());assert.ok(gunSize.z>gunSize.x);assert.ok(gunSize.z<=1.1+1e-6);releaseModel(gun);
});
test('rigged units reuse the cached template while keeping independent skeletons and animation state',async()=>{
 const library=new ModelLibrary(),template=new THREE.Group(),bone=new THREE.Bone();bone.name='Hips';const mesh=new THREE.SkinnedMesh(new THREE.BoxGeometry(1,2,1),new THREE.MeshStandardMaterial());mesh.add(bone);mesh.bind(new THREE.Skeleton([bone]));template.add(mesh);let loads=0;
 Object.assign(library,{loader:{loadAsync:async()=>{loads++;return {scene:template,animations:[new THREE.AnimationClip('walk',1,[new THREE.VectorKeyframeTrack('Hips.position',[0,1],[0,0,0,1,1,1])])]}}}});
 const [a,b]=await Promise.all([library.meshyUnit('line_infantry'),library.meshyUnit('line_infantry')]);assert.ok(a&&b);assert.equal(loads,1);const ma=a.model.children[0] as THREE.SkinnedMesh,mb=b.model.children[0] as THREE.SkinnedMesh;assert.notEqual(ma.skeleton,mb.skeleton);assert.notEqual(ma.skeleton.bones[0],mb.skeleton.bones[0]);ma.skeleton.bones[0].position.x=5;assert.equal(mb.skeleton.bones[0].position.x,0);assert.deepEqual([...a.animations[0].tracks[0].values],[0,0,0,0,1,0]);ma.skeleton.dispose();mb.skeleton.dispose();library.dispose();
});
test('delivered centimeter rigs retain human scale after binding and animation updates',async()=>{
 // Keep the delivered geometry, skin and motion; omit textures for a CPU-only test.
 const bytes=await readFile('apps/web/public'+'/assets/festival/v1/festival-man-walking.glb'),oldLength=bytes.readUInt32LE(12),gltf=JSON.parse(bytes.toString('utf8',20,20+oldLength));delete gltf.images;delete gltf.textures;delete gltf.materials;for(const mesh of gltf.meshes)for(const primitive of mesh.primitives)delete primitive.material;
 const text=JSON.stringify(gltf),json=Buffer.from(text+' '.repeat((4-Buffer.byteLength(text)%4)%4)),binary=bytes.subarray(20+oldLength),data=Buffer.alloc(20+json.length+binary.length);data.write('glTF');data.writeUInt32LE(2,4);data.writeUInt32LE(data.length,8);data.writeUInt32LE(json.length,12);data.writeUInt32LE(0x4e4f534a,16);json.copy(data,20);binary.copy(data,20+json.length);
 const parsed=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),''),model=cloneSkinned(parsed.scene) as THREE.Group,unit=fitGeneratedUnit(model,'militia'),mixer=new THREE.AnimationMixer(model);mixer.clipAction(inPlaceClip(parsed.animations[0])).play();mixer.update(.1);unit.updateMatrixWorld(true);unit.traverse(node=>{if(node instanceof THREE.SkinnedMesh)node.computeBoundingBox()});const size=new THREE.Box3().setFromObject(unit).getSize(new THREE.Vector3());assert.ok(size.y>.38&&size.y<.52,`animated infantry height ${size.y}`);unit.traverse(node=>{if(node instanceof THREE.SkinnedMesh)node.skeleton.dispose()});releaseModel(unit);
});
test('Meshy models share one cached load while returning distinct grounded footprint-sized instances',async()=>{
 const library=new ModelLibrary(),template=new THREE.Group(),geometry=new THREE.BoxGeometry(10,12,8),material=new THREE.MeshStandardMaterial();template.add(new THREE.Mesh(geometry,material));let loads=0,disposed=0;geometry.addEventListener('dispose',()=>disposed++);
 Object.assign(library,{loader:{loadAsync:async()=>{loads++;return {scene:template}}}});
 const [a,b]=await Promise.all([library.meshyBuilding('warehouse'),library.meshyBuilding('warehouse')]);assert.ok(a&&b);assert.notEqual(a,b);assert.equal(loads,1);
 const normalized=library.normalize(a,BUILDINGS.bank.size[0],BUILDINGS.bank.size[1]),bounds=new THREE.Box3().setFromObject(normalized),size=bounds.getSize(new THREE.Vector3());assert.ok(size.x<=BUILDINGS.bank.size[0]);assert.ok(size.z<=BUILDINGS.bank.size[1]);assert.ok(Math.abs(bounds.min.y)<1e-8);
 releaseModel(normalized);assert.equal(disposed,0);library.dispose();assert.equal(disposed,1);assert.equal(await library.meshyBuilding('warehouse'),null);
});


test('pirate crew ships self-contained textured rigs with both walking and drinking clips',async()=>{
 const manifest=JSON.parse(await readFile('apps/web/public/assets/pirates/v1/manifest.json','utf8'));assert.equal(manifest.models.length,6);
 for(const model of manifest.models){
  const bytes=await readFile('apps/web/public'+model.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),model.sha256,model.id);assert.equal(bytes.length,model.bytes);
  const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)).trim());assert.ok(gltf.skins.length>0);assert.deepEqual(gltf.animations.map((a:any)=>a.name).sort(),['drinking','walking']);assert.ok(gltf.buffers.every((b:any)=>!b.uri));assert.ok(gltf.images.every((i:any)=>i.bufferView!==undefined||i.uri?.startsWith('data:')));assert.ok(gltf.materials.some((m:any)=>m.pbrMetallicRoughness?.baseColorTexture));
 }
});
