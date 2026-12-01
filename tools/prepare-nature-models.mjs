/** Bake supplied CC0 assets once for instanced rendering; runtime never fetches full FBX scenery. */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {SimplifyModifier} from 'three/addons/modifiers/SimplifyModifier.js';
THREE.TextureLoader.prototype.load=function(){return new THREE.Texture()};
const root=resolve('models'),assets={};
const selections={oak:'CommonTree_1',birch:'BirchTree_1',pine:'PineTree_2',palm:'PalmTree_1',willow:'Willow_1',rock:'Rock_1',moss_rock:'Rock_Moss_1',berry_bush:'BushBerries_1',grass:'Grass_2',plant:'Plant_1',stump:'TreeStump',
 // Second and third silhouettes per species, autumn crowns and ground cover keep forests from repeating.
 oak_2:'CommonTree_3',oak_3:'CommonTree_5',oak_autumn:'CommonTree_Autumn_2',birch_2:'BirchTree_3',birch_autumn:'BirchTree_Autumn_4',pine_2:'PineTree_4',pine_3:'PineTree_1',palm_2:'PalmTree_3',willow_2:'Willow_4',
 rock_2:'Rock_4',rock_3:'Rock_6',moss_rock_2:'Rock_Moss_5',bush:'Bush_1',bush_2:'Bush_2',flowers:'Flowers',plant_2:'Plant_4',grass_short:'Grass_Short',log:'WoodLog_Moss',stump_moss:'TreeStump_Moss'};
for(const [id,name]of [...Object.entries(selections),['horse','Horse']]){
 const relative=id==='horse'?`Farm Animals Animated by Quaternius/FBX/${name}.fbx`:`Ultimate Nature Pack by Quaternius/FBX/${name}.fbx`,bytes=readFileSync(resolve(root,relative)),model=new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');model.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),scale=1/size.y,bins=new Map();
 model.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);g.translate(-center.x,-bounds.min.y,-center.z);g.scale(scale,scale,scale);
  const materials=Array.isArray(o.material)?o.material:[o.material],groups=g.groups.length?g.groups:[{start:0,count:g.attributes.position.count,materialIndex:0}];
  for(const part of groups){const material=materials[part.materialIndex??0],color=id==='horse'?(material.name==='Material.006'?'#25231f':'#79523a'):({Wood:'#76563c',Green:'#708b4e',DarkGreen:'#436746',LightGreen:'#a4b36a',Rock:'#a09f90',Grey:'#9c9e91'}[material.name]??'#'+material.color.getHexString()),array=g.attributes.position.array.slice(part.start*3,(part.start+part.count)*3),geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(array,3));const list=bins.get(color)??[];list.push(geometry);bins.set(color,list)}g.dispose();
 });
 const parts=[];
 for(const [color,geos]of bins){let geometry=mergeGeometries(geos,false);geos.forEach(g=>g.dispose());let indexed=mergeVertices(geometry,1e-5);geometry.dispose();const count=indexed.attributes.position.count,target=id==='horse'?count:Math.max(36,Math.floor(count*.48));if(count-target>0){const simplified=new SimplifyModifier().modify(indexed,count-target);indexed.dispose();indexed=simplified}geometry=indexed.index?indexed.toNonIndexed():indexed.clone();indexed.dispose();parts.push({color,positions:Array.from(geometry.attributes.position.array,v=>Math.round(v*1e5)/1e5)});geometry.dispose();}
 assets[id]={source:relative,sha256:createHash('sha256').update(bytes).digest('hex'),size:size.toArray().map(v=>v*scale),parts};console.log(id,parts.reduce((n,p)=>n+p.positions.length/9,0),'triangles');
}
writeFileSync('apps/web/src/campaign/assets/nature-meshes.json',JSON.stringify({source:'Quaternius Ultimate Nature Pack and Farm Animals',license:'CC0',assets})+'\n');
