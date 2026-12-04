import * as THREE from 'three';
import {isLand,MAP_WIDTH,MAP_HEIGHT,type MapId} from '../../../../packages/content/src/maps.ts';
import {mountains,mountainAt,MOUNTAIN_FOOTHILLS} from '../../../../packages/content/src/mountains.ts';
import {buildingSize} from '../../../../packages/content/src/index.ts';
import type {BuildingState} from '../../../../packages/simulation/src/types.ts';
import type {Landscape} from './environment.ts';
import type {AnimalKind} from './farmAnimals.ts';
export interface Herd {kind:AnimalKind;x:number;y:number;count:number}
/** Wild animals are a touch sturdier than penned stock, but stay in scale with villagers, houses and trees. */
export const WILD_SCALE=1.3;
const ROAM=6.5,PACE=.3;
function generator(map:MapId,seed:number){let n=(Math.imul(seed|0,0x9e3779b1)^Array.from(map).reduce((v,c)=>Math.imul(v,31)+c.charCodeAt(0),29))>>>0;return()=>{n=(n+0x6d2b79f5)>>>0;let t=Math.imul(n^(n>>>15),1|n);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}}
/**
 * Where the wild herds of one campaign live. The campaign seed moves them, so every game has different country to explore;
 * the terrain picks the species: llamas below the mountains, pigs in wet woodland, horses and sheep on open grass.
 * Herds are scenery: they never affect rules, navigation or other players' views.
 */
export function herds(landscape:Landscape,seed:number,limit:number):Herd[]{
 const map=landscape.map,random=generator(map,seed),result:Herd[]=[],peaks=mountains(map);
 for(let attempt=0;attempt<6000&&result.length<limit;attempt++){
  const x=20+random()*(MAP_WIDTH-40),y=20+random()*(MAP_HEIGHT-40),roll=random(),size=random();
  if(!isLand(map,x,y)||landscape.distance(x,y)<16||mountainAt(map,{x,y},MOUNTAIN_FOOTHILLS+2)||landscape.lakeside(x,y)<ROAM+2)continue;
  if(landscape.profile.centers.some(p=>Math.hypot(p.x-x,p.y-y)<46)||result.some(h=>Math.hypot(h.x-x,h.y-y)<52))continue;
  const highland=peaks.some(m=>Math.hypot(m.x-x,m.y-y)<m.radius+38),wet=landscape.profile.wetness(x,y);
  const kind:AnimalKind=highland&&roll<.75?'llama':wet>.58&&roll<.8?'pig':roll<.5?'horse':'sheep';
  result.push({kind,x,y,count:3+Math.floor(size*4)});
 }
 return result;
}
interface Animal {speed:number;root:THREE.Object3D;mixer:THREE.AnimationMixer;walk:THREE.AnimationAction|null;rest:THREE.AnimationAction|null;herd:Herd;x:number;y:number;tx:number;ty:number;wait:number;moving:boolean;yaw:number}
type Loaded={model:THREE.Group;mixer:THREE.AnimationMixer;clips:THREE.AnimationClip[];stride?:number}|null;
export class Wildlife {
 readonly group=new THREE.Group();readonly herds:Herd[];private animals:Animal[]=[];private random:()=>number;private hidden=new Set<Herd>();private disposed=false;
 private frustum=new THREE.Frustum();private projection=new THREE.Matrix4();private bounds=new THREE.Sphere(new THREE.Vector3(),2.5);
 constructor(private landscape:Landscape,seed:number,high:boolean){this.group.name='wildlife';this.herds=herds(landscape,seed,high?20:8);if(!high)for(const herd of this.herds)herd.count=Math.min(3,herd.count);this.random=generator(landscape.map,seed+7919)}
 /** Loads one animated model per animal. Returns the jobs so that the world can wait for them before its first frame. */
 populate(load:(kind:AnimalKind)=>Promise<Loaded>){
  return this.herds.flatMap(herd=>Array.from({length:herd.count},()=>load(herd.kind).then(animal=>{
   if(!animal)return;if(this.disposed){Wildlife.release(animal.model,animal.mixer);return}
   animal.mixer.stopAllAction();const find=(pattern:RegExp)=>animal.clips.find(clip=>pattern.test(clip.name)),walkClip=find(/walk/i),restClip=find(/eat/i)??find(/idle/i)??animal.clips[0];
   const angle=this.random()*Math.PI*2,reach=this.random()*ROAM*.7,x=herd.x+Math.cos(angle)*reach,y=herd.y+Math.sin(angle)*reach,root=new THREE.Group();root.add(animal.model);root.scale.setScalar(WILD_SCALE);
   // Skinned bounds are measured in the bind pose of the source file, which is not where the herd stands.
   animal.model.traverse(node=>{if(node instanceof THREE.Mesh)node.frustumCulled=false});
   // One walk cycle carries the animal exactly one stride, so planted hooves do not skate.
   const stride=(animal.stride??0)*WILD_SCALE,speed=walkClip&&stride>0?stride/walkClip.duration:PACE;
   const entry:Animal={speed,root,mixer:animal.mixer,walk:walkClip?animal.mixer.clipAction(walkClip):null,rest:restClip?animal.mixer.clipAction(restClip):null,herd,x,y,tx:x,ty:y,wait:this.random()*8,moving:false,yaw:this.random()*Math.PI*2};
   entry.rest?.play();animal.mixer.setTime(this.random()*4);root.position.set(x,this.landscape.height(x,y),y);root.rotation.y=entry.yaw;root.visible=!this.hidden.has(herd);this.group.add(root);this.animals.push(entry);
  }).catch(()=>{/* A herd that cannot load is simply absent. */})));
 }
 /** Herds make way for settlement: one whose range has been built on leaves the map. */
 setBuildings(buildings:BuildingState[]){
  this.hidden.clear();for(const herd of this.herds)if(buildings.some(b=>{const size=buildingSize(b);return Math.hypot(b.x+size[0]/2-herd.x,b.y+size[1]/2-herd.y)<ROAM+5}))this.hidden.add(herd);
  for(const animal of this.animals)animal.root.visible=!this.hidden.has(animal.herd);
 }
 /** FBX skin bounds are unreliable, so cull the placed animal root instead. Also runs while paused. */
 cull(camera:THREE.Camera){
  camera.updateMatrixWorld();this.frustum.setFromProjectionMatrix(this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));let visible=0;
  for(const animal of this.animals){this.bounds.center.copy(animal.root.position);this.bounds.center.y+=.6;animal.root.visible=!this.hidden.has(animal.herd)&&this.frustum.intersectsSphere(this.bounds);if(animal.root.visible)visible++}
  this.group.userData.visibleAnimals=visible;this.group.userData.totalAnimals=this.animals.length;
 }
 /** Animals graze, then amble to another spot inside their range. Only herds near the view are animated. */
 update(dt:number,focus:THREE.Vector3,zoom:number){
  const reach=zoom*2.2+60;
  for(const animal of this.animals){
   if(!animal.root.visible||Math.hypot(animal.x-focus.x,animal.y-focus.z)>reach)continue;
   if(animal.moving){
    const dx=animal.tx-animal.x,dy=animal.ty-animal.y,distance=Math.hypot(dx,dy);
    if(distance<.15){animal.moving=false;animal.wait=4+this.random()*9;if(animal.walk&&animal.rest){animal.rest.reset().play();animal.walk.crossFadeTo(animal.rest,.4,false)}}
    else{const step=Math.min(distance,animal.speed*dt);animal.x+=dx/distance*step;animal.y+=dy/distance*step;const heading=Math.atan2(dx,dy);let turn=heading-animal.yaw;turn=Math.atan2(Math.sin(turn),Math.cos(turn));animal.yaw+=turn*Math.min(1,dt*3);animal.root.position.set(animal.x,this.landscape.height(animal.x,animal.y),animal.y);animal.root.rotation.y=animal.yaw}
   }else if((animal.wait-=dt)<=0){
    const angle=this.random()*Math.PI*2,range=1.5+this.random()*(ROAM-1.5),tx=animal.herd.x+Math.cos(angle)*range,ty=animal.herd.y+Math.sin(angle)*range;
    if(isLand(this.landscape.map,tx,ty)&&this.landscape.distance(tx,ty)>6&&this.landscape.lakeside(tx,ty)>1&&!mountainAt(this.landscape.map,{x:tx,y:ty},MOUNTAIN_FOOTHILLS)){animal.tx=tx;animal.ty=ty;animal.moving=true;if(animal.walk&&animal.rest){animal.walk.reset().play();animal.rest.crossFadeTo(animal.walk,.4,false)}}else animal.wait=1;
   }
   animal.mixer.update(dt);
  }
 }
 private static release(model:THREE.Object3D,mixer:THREE.AnimationMixer){mixer.stopAllAction();mixer.uncacheRoot(mixer.getRoot());model.traverse(node=>{if(node instanceof THREE.SkinnedMesh)node.skeleton.dispose()})}
 dispose(){this.disposed=true;for(const animal of this.animals)Wildlife.release(animal.root,animal.mixer);this.animals=[]}
}
