import {dominionBuildingAsset,dominionModelPath,hasDominionBuilding,dominionLampPath} from './dominionAssets.ts';
import {EXTRA_BUILDINGS,EXTRA_UNITS,extraModelPath} from './extraAssets.ts';
import {workingHarbor} from './harborScene.ts';
import {BUILDING_HEIGHTS} from './visualScale.ts';
import {bazaarSquare} from './dominionScenes.ts';
import {pirateAsset} from './pirateCrew.ts';
import {reduceModelPolygons,type Quality} from './graphics.ts';
import {festivalAsset,type CitizenKind} from './festivalAssets.ts';
import {ANIMAL_BOUNDS,type AnimalKind} from './farmAnimals.ts';
import {releaseModel} from './resources.ts';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {defaultHeraldry} from '../../../../packages/content/src/heraldry.ts';
import {animatedFlag} from './heraldry.ts';
import {BUILDINGS} from '../../../../packages/content/src/index.ts';
import importedMeshy from './assets/imported-meshy.json' with {type:'json'};
import releaseAssets from './assets/release-models.json' with {type:'json'};
import {inPlaceClip} from './meshyRendering.ts';
import {walkCycle} from './animalGait.ts';
import {buildingModel} from '../game/world.ts';
import type {BuildingKind} from '../game/data.ts';
const path='/assets/campaign/models/';
const imported:Record<string,string>={residence:'home_A',town_hall:'castle',marketplace:'market',general_store:'market',warehouse:'home_B',lumber_camp:'lumbermill',sawmill:'watermill',stone_quarry:'mine',clay_pit:'mine',coal_mine:'mine',iron_mine:'mine',copper_mine:'mine',flour_mill:'windmill',tavern:'tavern',barracks:'barracks',well:'well',school:'home_B',university:'castle',hospital:'church',chapel:'church',watchtower:'castle',bank:'home_B',parliament:'castle'};
const fallbacks:Record<string,BuildingKind>={residence:'house',warehouse:'warehouse',marketplace:'market',general_store:'market',lumber_camp:'lumber',sawmill:'lumber',flour_mill:'windmill',barracks:'barracks',garden:'garden',plaza:'garden',frontier_outpost:'tower',coastal_battery:'tower',stone_wall:'wall',gatehouse:'wall',shipyard:'shipyard'};
const material=(color:string)=>new THREE.MeshStandardMaterial({color,roughness:.88});
function box(g:THREE.Group,w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);return mesh}
function pole(g:THREE.Group,r:number,h:number,x:number,y:number,z:number,m:THREE.Material){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,8),m);mesh.position.set(x,y,z);mesh.castShadow=true;g.add(mesh);return mesh}
/** Prepared by tools/prepare-government-agency.mjs. */
export const governmentAgencyPath=(level:number)=>`/assets/government-agency/v1/level-${level}.glb`;
export function nationFlag(color:string,height=3){return animatedFlag(defaultHeraldry(color),height)}
export {merchantShip} from './ships.ts';

function harbor(){const g=new THREE.Group(),wood=material('#94714b'),dark=material('#61482f'),plaster=material('#dec89c'),roof=material('#aa6245');
 for(let z=-1.8;z<=1.8;z+=.22)box(g,3,.1,.19,0,.3,z,wood);
 for(const x of [-1.25,1.25])for(const z of [-1.5,0,1.5])pole(g,.09,.9,x,.05,z,dark);
 box(g,1.65,1.15,1.5,0,.95,-.8,plaster);const r=new THREE.Mesh(new THREE.ConeGeometry(1.6,.85,4),roof);r.rotation.y=Math.PI/4;r.position.set(0,1.9,-.8);r.scale.z=.8;g.add(r);
 pole(g,.08,2,1,1.3,.6,dark);box(g,1.1,.1,.12,.65,2.2,.6,dark);box(g,.5,.5,.5,-.8,.6,.9,wood);return g;
}
export class ModelLibrary {
 private loader:GLTFLoader;
 constructor(private manager?:THREE.LoadingManager,private quality:Quality='high',private textureDetail='high'){this.loader=new GLTFLoader(manager)}private loaded=new Map<string,THREE.Group>();private pending=new Map<string,Promise<THREE.Group>>();disposed=false;
 async load(name:string){
  if(this.loaded.has(name))return this.loaded.get(name)!;
  let job=this.pending.get(name);if(!job){job=this.loader.loadAsync(path+name+'.gltf').then(async({scene})=>{await reduceModelPolygons(scene,this.quality);scene.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;o.userData.sharedResource=true}});if(!this.disposed)this.loaded.set(name,scene);else releaseModel(scene,true);return scene});this.pending.set(name,job);job.catch(()=>this.pending.delete(name))}return job;
 }
 hasDominionBuilding(kind:string,level=1,residenceClass=0){return !!EXTRA_BUILDINGS[kind]||hasDominionBuilding(kind,level,residenceClass)}
 hasMeshyBuilding(kind:string){return this.hasDominionBuilding(kind)||!!((releaseAssets.buildings as Record<string,string>)[kind]||(importedMeshy.buildings as Record<string,string>)[kind])}
 hasMeshyUnit(kind:string){return !!EXTRA_UNITS[kind]||!!(releaseAssets.units as Record<string,string>)[kind]}
 hasMeshyWorld(kind:string){return !!((importedMeshy.world as Record<string,string>)[kind])}
 hasImportedProp(kind:string){return !!(importedMeshy.props as Record<string,string>)[kind]}
 hasMeshyPart(_kind:string){return false}
 private async meshyTemplate(key:string,url:string|undefined){
  if(!url||this.disposed)return null;let template=this.loaded.get(key);
  if(!template){let job=this.pending.get(key);if(!job){job=this.loader.loadAsync(url).then(async({scene,animations})=>{await reduceModelPolygons(scene,this.quality);scene.animations=(animations??[]).map(inPlaceClip);scene.traverse(node=>{if(node instanceof THREE.Mesh){node.castShadow=node.receiveShadow=true;node.userData.sharedResource=true;for(const material of Array.isArray(node.material)?node.material:[node.material])for(const value of Object.values(material))if(value instanceof THREE.Texture)value.anisotropy=this.textureDetail==='high'?8:2}});if(this.disposed){releaseModel(scene,true);return scene}this.loaded.set(key,scene);return scene});this.pending.set(key,job);job.catch(()=>this.pending.delete(key))}template=await job}
  return this.disposed?null:template;
 }
 async roadLantern(){const template=await this.meshyTemplate('dominion-lantern',dominionLampPath);return template?.clone(true)??null}
 async extraPart(id:string){const template=await this.meshyTemplate('extra-part:'+id,extraModelPath(id));return template?.clone(true)??null}
 async dominionPart(id:string){const template=await this.meshyTemplate('dominion-part:'+id,dominionModelPath(id));return template?.clone(true)??null}
 private bazaarJob?:Promise<THREE.Group>;private harborJobs=new Map<number,Promise<THREE.Group>>();
 async meshyBuilding(kind:string,level=1,residenceClass=0,variation=0){
  if(kind==='trading_harbor'){
   let job=this.harborJobs.get(level);if(!job){job=workingHarbor(id=>this.extraPart(id),level,()=>this.dominionPart('half-timbered-townhouse')).then(scene=>{scene.traverse(n=>{if(n instanceof THREE.Mesh)n.userData.sharedResource=true});if(!this.disposed)this.loaded.set('working-harbor:'+level,scene);else releaseModel(scene,true);return scene});this.harborJobs.set(level,job);job.catch(()=>this.harborJobs.delete(level))}
   const template=await job;return this.disposed?null:template.clone(true);
  }
  if(kind==='bazaar_square'){
   this.bazaarJob??=bazaarSquare(async id=>{const template=await this.meshyTemplate('dominion-part:'+id,dominionModelPath(id));return template?.clone(true)??null},undefined,id=>id==='market-square'?this.meshyTemplate('bazaar-market-square',importedMeshy.buildings.marketplace).then(m=>m?.clone(true)??null):this.extraPart(id)).then(scene=>{scene.traverse(n=>{if(n instanceof THREE.Mesh||n instanceof THREE.Line)n.userData.sharedResource=true});if(!this.disposed)this.loaded.set('dominion-bazaar',scene);else releaseModel(scene,true);return scene});
   const template=await this.bazaarJob;if(this.disposed)return null;const model=template.clone(true);model.userData.meshy=true;model.userData.bazaarStalls=[...template.userData.bazaarStalls];model.userData.fittedSquare=true;return model;
  }
  if(kind==='government_agency'){
   // One prepared model per level; the caller fits it to that level's envelope inside the reserved plot.
   const stage=Math.min(3,Math.max(1,level)),template=await this.meshyTemplate('government-agency:'+stage,governmentAgencyPath(stage));if(!template)return null;
   const model=template.clone(true);model.userData.meshy=true;model.userData.dominionModel='government-agency-level-'+stage;model.userData.agencyLevel=stage;return model;
  }
  const extraBuilding=EXTRA_BUILDINGS[kind];
  const selected=dominionBuildingAsset(kind,level,residenceClass,variation),current=(releaseAssets.buildings as Record<string,string>)[kind],supplied=(importedMeshy.buildings as Record<string,string>)[kind],url=selected?.path??(extraBuilding?extraModelPath(extraBuilding):undefined)??current??supplied,template=await this.meshyTemplate('meshy:'+kind+':'+url,url);
  if(!template)return null;const model=template.clone(true);model.userData.meshy=true;model.userData.dominionModel=selected?.id??extraBuilding??url?.split('/').pop()?.replace('.glb','');model.userData.fitScale=selected?.fitScale??1;model.userData.importedMeshy=!selected&&!current&&!!supplied;model.userData.shoreFacing=!!BUILDINGS[kind]?.coastal;return model;
 }

 async meshyWorld(kind:string){const supplied=(importedMeshy.world as Record<string,string>)[kind],template=await this.meshyTemplate('meshy-world:'+kind,supplied);if(!template)return null;const model=template.clone(true);model.userData.importedMeshy=!!supplied;return model}
 async importedProp(kind:string){const template=await this.meshyTemplate('imported-prop:'+kind,(importedMeshy.props as Record<string,string>)[kind]);if(!template)return null;const model=template.clone(true);model.userData.importedMeshy=true;return model}
 async meshyPart(_kind:string):Promise<THREE.Group|null>{return null}
 async meshyUnit(kind:string){const url=(EXTRA_UNITS[kind]?extraModelPath(EXTRA_UNITS[kind]):undefined)??(releaseAssets.units as Record<string,string>)[kind],template=await this.meshyTemplate('meshy-unit:'+kind,url);if(!template)return null;return {model:cloneSkinned(template) as THREE.Group,animations:template.animations}}
 async festivalPart(id:string){const template=await this.meshyTemplate('festival-part:'+id,festivalAsset(id));return template?.clone(true)??null}
 /** One of the generated island pirates, with its walking and drinking clips. */
 async pirate(id:string){const template=await this.meshyTemplate('pirate:'+id,pirateAsset(id));return template?{model:cloneSkinned(template) as THREE.Group,animations:template.animations,id}:null}
 async citizen(kind:CitizenKind){const url=kind==='citizen_man'||kind==='citizen_woman'?releaseAssets.citizens[kind]:festivalAsset(kind+'-walking'),template=await this.meshyTemplate('citizen:'+kind,url);return template?{model:cloneSkinned(template) as THREE.Group,animations:template.animations,kind}:null}
 async animal(kind:AnimalKind){
  const key='animal_'+kind;let template=this.loaded.get(key);
  if(!template){let job=this.pending.get(key);if(!job){job=import('three/addons/loaders/FBXLoader.js').then(({FBXLoader})=>new FBXLoader(this.manager).loadAsync(path+key+'.fbx')).then(async model=>{model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=o.receiveShadow=true;o.userData.sharedResource=true;
   // The exporter splits each animal into hundreds of tiny draw ranges, one draw call each. Ranges that share a material are joined.
   compactDrawGroups(o);
   // The source files carry a transparency factor that the loader reads as fully see-through; these animals are opaque.
   for(const m of Array.isArray(o.material)?o.material:[o.material]){m.transparent=false;m.opacity=1;m.depthWrite=true}}});
   // The exported walk and run clips only slide the hooves; every species gets a walk baked from its own rig instead.
   await reduceModelPolygons(model,this.quality);const gait=walkCycle(model);model.animations=model.animations.filter(clip=>!/walk|run/i.test(clip.name));if(gait){model.animations.push(gait.clip);model.userData.stride=gait.stride}
   if(this.disposed){releaseModel(model,true);return model}this.loaded.set(key,model);return model});this.pending.set(key,job);job.catch(()=>this.pending.delete(key))}template=await job;}
  if(this.disposed)return null;
  const model=cloneSkinned(template) as THREE.Group,mixer=new THREE.AnimationMixer(model),idle=template.animations.find(a=>/Idle/.test(a.name))??template.animations[0];if(idle)mixer.clipAction(idle).play();
  const fitted=this.normalize(model,ANIMAL_BOUNDS[kind].width,ANIMAL_BOUNDS[kind].depth);
  return {model:fitted,mixer,clips:template.animations,stride:(template.userData.stride??0)*fitted.scale.x};
 }
 async building(kind:string,variant:number){const name=kind==='residence'?(variant%2?'home_A':'home_B'):imported[kind];if(!name)return null;const template=await this.load('building_'+name+'_green');if(this.disposed)return null;return template.clone(true)}
 fallback(kind:string){if(kind==='trading_harbor')return harbor();const model=buildingModel(fallbacks[kind]??(BUILDINGS[kind].recipe?.crop?'farm':BUILDINGS[kind].category==='production'?'smithy':'townhall'),9,1),copies=new Map<THREE.Material,THREE.Material>();const owned=(m:THREE.Material)=>{let copy=copies.get(m);if(!copy){copy=m.clone();copies.set(m,copy)}return copy};model.traverse(o=>{if(o instanceof THREE.Mesh)o.material=Array.isArray(o.material)?o.material.map(owned):owned(o.material)});return model}
 normalize(model:THREE.Group,width:number,depth:number){if(model.userData.fittedSquare){const [w,d]=model.userData.squareSize??[6,6],scale=Math.min(1,width/w,depth/d);if(scale===1)return model;const wrapper=new THREE.Group();wrapper.add(model);wrapper.scale.setScalar(scale);return wrapper;}const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());model.position.set(-center.x,-bounds.min.y,-center.z);const wrapper=new THREE.Group();wrapper.add(model);const scale=Math.min(width*.94/Math.max(.01,size.x),depth*.94/Math.max(.01,size.z),(BUILDING_HEIGHTS[model.userData.dominionModel]??Infinity)/Math.max(.01,size.y));wrapper.scale.setScalar(scale);return wrapper}
 templates(){return [...this.loaded.values()]}
 dispose(){this.disposed=true;for(const scene of this.loaded.values())releaseModel(scene,true);this.loaded.clear();this.pending.clear()}
}
export {releaseModel} from './resources.ts';

/** Joins draw ranges that use the same material. Triangles are reordered by material when ranges are interleaved, which skinning does not mind. */
export function compactDrawGroups(mesh:THREE.Mesh){
 const geometry=mesh.geometry,groups=geometry.groups;if(!Array.isArray(mesh.material)||groups.length<2)return;
 const materials=mesh.material,used=[...new Set(groups.map(g=>g.materialIndex??0))];
 // Identical-looking duplicates of one material are common in these files; they are treated as one.
 const same=(a:THREE.Material,b:THREE.Material)=>a===b||(a.type===b.type&&(a as THREE.MeshPhongMaterial).map===(b as THREE.MeshPhongMaterial).map&&(a as THREE.MeshPhongMaterial).color?.equals((b as THREE.MeshPhongMaterial).color)&&a.side===b.side&&a.vertexColors===b.vertexColors),slot=new Map<number,number>(),kept:number[]=[];
 for(const index of used){const match=kept.find(k=>same(materials[k],materials[index]));if(match===undefined){kept.push(index);slot.set(index,kept.length-1)}else slot.set(index,slot.get(match)!)}
 const ordered=[...groups].sort((a,b)=>slot.get(a.materialIndex??0)!-slot.get(b.materialIndex??0)!||a.start-b.start),total=groups.reduce((n,g)=>n+g.count,0);
 if(geometry.index){const source=geometry.index,next=new (source.array.constructor as Uint32ArrayConstructor)(total);let at=0;for(const g of ordered){next.set((source.array as Uint32Array).subarray(g.start,g.start+g.count),at);at+=g.count}geometry.setIndex(new THREE.BufferAttribute(next,1))}
 else{const next=new Uint32Array(total);let at=0;for(const g of ordered)for(let i=0;i<g.count;i++)next[at++]=g.start+i;geometry.setIndex(new THREE.BufferAttribute(next,1))}
 geometry.clearGroups();let start=0;for(let k=0;k<kept.length;k++){const count=ordered.filter(g=>slot.get(g.materialIndex??0)===k).reduce((n,g)=>n+g.count,0);if(count)geometry.addGroup(start,count,k);start+=count}
 mesh.material=kept.length===1?materials[kept[0]]:kept.map(k=>materials[k]);if(kept.length===1)geometry.clearGroups();
}
