import {dominionBuildingAsset} from '../apps/web/src/campaign/dominionAssets.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {ModelLibrary,releaseModel} from '../apps/web/src/campaign/models.ts';
import {fitImportedFishingBoat,fitImportedWaterfront} from '../apps/web/src/campaign/importedModels.ts';
import registry from '../apps/web/src/campaign/assets/imported-meshy.json' with {type:'json'};
import releaseAssets from '../apps/web/src/campaign/assets/release-models.json' with {type:'json'};

test('supplied models have bounded self-contained geometry, valid indices and source provenance',async()=>{
 const manifest=JSON.parse(await readFile('apps/web/public/assets/imported-meshy/v1/manifest.json','utf8'));assert.equal(manifest.models.length,8);
 for(const model of manifest.models){const bytes=await readFile('apps/web/public'+model.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),model.sha256);assert.equal(bytes.readUInt32LE(8),bytes.length);assert.ok(model.sourceTriangles>model.triangles*6);assert.match(model.sourceSha256,/^[a-f0-9]{64}$/);assert.equal(model.processingCredits,0);assert.ok(model.bytes<20_000_000);
  const jsonLength=bytes.readUInt32LE(12),gltf=JSON.parse(bytes.toString('utf8',20,20+jsonLength)),bin=20+jsonLength+8;assert.ok(gltf.buffers.every((b:{uri?:string})=>!b.uri));assert.ok(gltf.images.every((i:{bufferView?:number;uri?:string})=>i.bufferView!==undefined&&!i.uri));let triangles=0;
  for(const mesh of gltf.meshes)for(const primitive of mesh.primitives){const position=gltf.accessors[primitive.attributes.POSITION],normal=gltf.accessors[primitive.attributes.NORMAL],uv=gltf.accessors[primitive.attributes.TEXCOORD_0],index=gltf.accessors[primitive.indices],view=gltf.bufferViews[index.bufferView];assert.equal(normal.count,position.count);assert.equal(uv.count,position.count);triangles+=index.count/3;assert.equal(index.componentType,5125);for(let i=0;i<index.count;i++)assert.ok(bytes.readUInt32LE(bin+(view.byteOffset??0)+(index.byteOffset??0)+i*4)<position.count,model.id+' index outside vertex buffer')}
  assert.equal(triangles,model.triangles);assert.ok(triangles>0&&triangles<=model.triangleBudget);
 }
});
test('supplied scenery stays cached while the new harbor takes precedence',async()=>{
 const library=new ModelLibrary(),loaded:string[]=[];Object.assign(library,{loader:{loadAsync:async(url:string)=>{loaded.push(url);const scene=new THREE.Group();scene.add(new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial()));return {scene,animations:[]}}}});
 const [shop,a,harbor,tavern,boat]=await Promise.all([library.meshyBuilding('fishing_hut'),library.meshyBuilding('fishing_hut'),library.meshyBuilding('trading_harbor'),library.meshyWorld('pirate-cove'),library.importedProp('fishing-boat')]);assert.ok(shop&&a&&harbor&&tavern&&boat);assert.notEqual(shop,a);assert.equal(loaded.filter(url=>url===registry.buildings.fishing_hut).length,1);assert.ok(loaded.includes(dominionBuildingAsset('trading_harbor')!.path));await library.meshyBuilding('trading_harbor',2);assert.ok(loaded.includes(releaseAssets.buildings.trading_harbor));assert.ok(loaded.includes(registry.world['pirate-cove']));assert.ok(loaded.includes(registry.props['fishing-boat']));assert.equal(harbor.userData.shoreFacing,true);assert.equal(harbor.userData.importedMeshy,false);for(const model of [shop,tavern,boat])assert.equal(model.userData.importedMeshy,true);library.dispose();
});
test('imported fishing boats are grounded, kept small and aligned to their mooring',()=>{
 const model=new THREE.Group();model.add(new THREE.Mesh(new THREE.BoxGeometry(8,3,2),new THREE.MeshStandardMaterial()));const boat=fitImportedFishingBoat(model),bounds=new THREE.Box3().setFromObject(boat),size=bounds.getSize(new THREE.Vector3());assert.ok(size.z>size.x);assert.ok(size.z<=3.6+1e-6&&size.x<=1.25+1e-6);assert.ok(Math.abs(bounds.min.y)<1e-6);assert.equal(boat.name,'imported-moored-boat');releaseModel(boat);
});


test('imported fish-shop awnings and harbor boats face open water for either saved footprint rotation',async()=>{
 const {shoreFacing,harborPoint}=await import('../packages/content/src/maps.ts'),{buildingTransform}=await import('../packages/simulation/src/planning.ts');
 for(const kind of ['fishing_hut','trading_harbor'])for(const orientation of [0,1]){
  const b={kind,orientation,...harborPoint('crown_seas',{x:400,y:300})},transform=buildingTransform(b),facing=shoreFacing('crown_seas',b.x,b.y,transform.width,transform.depth,9);assert.ok(facing);
  const model=new THREE.Group();model.add(new THREE.Mesh(new THREE.BoxGeometry(2,1,1),new THREE.MeshBasicMaterial()));const visual=fitImportedWaterfront(model,'crown_seas',b),root=new THREE.Group();root.rotation.y=transform.rotationY;root.add(visual);root.updateMatrixWorld(true);
  const front=new THREE.Vector3(0,0,1).transformDirection(model.matrixWorld);assert.ok(front.dot(new THREE.Vector3(facing.x,0,facing.y))>.9999);
  const size=new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());assert.ok(size.x<=transform.width&&size.z<=transform.depth);releaseModel(root);
 }
});
