// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import * as THREE from 'three';
import {fitGeneratedUnit} from './meshyRendering.ts';
import {ADULT_HEIGHT} from './visualScale.ts';
import {releaseModel} from './resources.ts';
import type {ModelLibrary} from './models.ts';
/** The six generated pirates that live on the pirate island. */
export const PIRATE_CREW=['pirate-captain','pirate-bosun','pirate-gunner','pirate-lookout','pirate-cook','pirate-deckhand'] as const;
export const pirateAsset=(id:string)=>`/assets/pirates/v1/${id}.glb`;
/**
 * The supplied island is modelled at a larger scale than the towns: its rowing boats are four tiles long.
 * The crew is sized against those boats and huts, so a pirate stands three times as tall as a townsman.
 */
export const PIRATE_HEIGHT=ADULT_HEIGHT*3;
const CELL=.4,WALK_SPEED=.55,MAX_STEP=.22;
export interface PiratePost {a:THREE.Vector3;b:THREE.Vector3;path:THREE.Vector3[]}
/**
 * Sample the actual triangle surface at cell centres, then keep low beach/deck
 * cells connected to the shoreline. Canopies and roofs never become navigation
 * islands. Vertex buckets and unvalidated sideways fallback routes are avoided.
 */
export function piratePosts(root:THREE.Object3D,count:number,seaLevel:number):PiratePost[]{
 root.updateMatrixWorld(true);const inverse=root.matrixWorld.clone().invert(),top=new Map<string,{height:number;walkable:boolean}>(),key=(x:number,z:number)=>`${x},${z}`;
 const corners=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],ab=new THREE.Vector3(),ac=new THREE.Vector3();
 root.traverse(node=>{
  if(!(node instanceof THREE.Mesh)||node instanceof THREE.SkinnedMesh)return;
  const positions=node.geometry.attributes.position;if(!positions)return;const matrix=new THREE.Matrix4().multiplyMatrices(inverse,node.matrixWorld),index=node.geometry.index;
  for(let face=0;face<(index?index.count:positions.count)/3;face++){
   for(let c=0;c<3;c++)corners[c].fromBufferAttribute(positions,index?index.getX(face*3+c):face*3+c).applyMatrix4(matrix);
   const [a,b,c]=corners,normal=ab.subVectors(b,a).cross(ac.subVectors(c,a)).normalize(),walkable=normal.y>.72;
   const den=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);if(Math.abs(den)<1e-9)continue;
   const x0=Math.floor(Math.min(a.x,b.x,c.x)/CELL),x1=Math.floor(Math.max(a.x,b.x,c.x)/CELL),z0=Math.floor(Math.min(a.z,b.z,c.z)/CELL),z1=Math.floor(Math.max(a.z,b.z,c.z)/CELL);
   for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
    const px=(x+.5)*CELL,pz=(z+.5)*CELL,u=((b.z-c.z)*(px-c.x)+(c.x-b.x)*(pz-c.z))/den,v=((c.z-a.z)*(px-c.x)+(a.x-c.x)*(pz-c.z))/den,w=1-u-v;if(u<0||v<0||w<0)continue;
    const height=u*a.y+v*b.y+w*c.y,k=key(x,z),known=top.get(k);if(!known||height>known.height+.001||Math.abs(height-known.height)<=.001&&walkable)top.set(k,{height,walkable});
   }
  }
 });
 const height=(x:number,z:number)=>top.get(key(x,z))?.height;
 const floor=(x:number,z:number)=>{const hit=top.get(key(x,z));return !!hit?.walkable&&hit.height>=seaLevel+.35&&hit.height<=seaLevel+2.25};
 const safe=new Map<string,{x:number;z:number;h:number}>();
 for(const k of top.keys()){
  const [x,z]=k.split(',').map(Number);if(!floor(x,z))continue;const h=height(x,z)!;
  if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>!floor(x+dx,z+dz)||Math.abs(height(x+dx,z+dz)!-h)>MAX_STEP))continue;
  safe.set(k,{x,z,h});
 }
 // Ground must have a continuous, gently stepped route down to the beach.
 const nearWater=(c:{x:number;z:number})=>[[-3,0],[3,0],[0,-3],[0,3]].some(([dx,dz])=>{const h=height(c.x+dx,c.z+dz);return h===undefined||h<seaLevel+.25});
 const connected=new Set<string>(),queue=[...safe.values()].filter(c=>c.h<=seaLevel+1.35&&nearWater(c));for(const c of queue)connected.add(key(c.x,c.z));
 for(let i=0;i<queue.length;i++){const c=queue[i];for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const k=key(c.x+dx,c.z+dz),n=safe.get(k);if(n&&!connected.has(k)&&Math.abs(n.h-c.h)<=MAX_STEP){connected.add(k);queue.push(n)}}}
 const cells=[...safe.values()].filter(c=>connected.has(key(c.x,c.z))).sort((a,b)=>a.x-b.x||a.z-b.z);
 const route=(a:typeof cells[number],b:typeof cells[number])=>{
  const steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*3),path:THREE.Vector3[]=[];let previous=a.h;
  for(let i=0;i<=steps;i++){const t=i/steps,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,k=key(Math.round(x),Math.round(z)),cell=safe.get(k);if(!cell||!connected.has(k)||Math.abs(cell.h-previous)>MAX_STEP)return null;path.push(new THREE.Vector3((x+.5)*CELL,cell.h+.015,(z+.5)*CELL));previous=cell.h}
  return path;
 };
 const posts:PiratePost[]=[],taken:typeof cells=[];
 for(const separation of [4,3,2,1.2]){
  for(const start of cells){
   if(posts.length>=count)break;if(taken.some(t=>Math.hypot(t.x-start.x,t.z-start.z)*CELL<separation))continue;
   let best:THREE.Vector3[]|null=null,reach=0;
   for(const end of cells){const distance=Math.hypot(end.x-start.x,end.z-start.z)*CELL;if(distance<.9||distance>3||distance<=reach)continue;const path=route(start,end);if(path){best=path;reach=distance}}
   if(best){posts.push({a:best[0],b:best[best.length-1],path:best});taken.push(start)}
  }
  if(posts.length>=count)break;
 }
 // Reuse a proven beat with a different phase if the beach has too few routes.
 // Never invent offset coordinates that may intersect a palm, boat or the sea.
 const originals=[...posts];for(let i=0;posts.length<count&&originals.length;i++){const path=[...originals[i%originals.length].path].reverse().map(p=>p.clone());posts.push({a:path[0],b:path[path.length-1],path})}
 root.userData.pirateNavigation={sampledCells:top.size,safeCells:safe.size,shoreConnectedCells:cells.length,routes:posts.length};
 return posts;
}
/** Interpolate sampled surface heights, so a beat never cuts through a rise. */
export function piratePosition(post:PiratePost,progress:number,reverse=false){
 const t=Math.max(0,Math.min(1,reverse?1-progress:progress))*(post.path.length-1),i=Math.min(post.path.length-2,Math.floor(t));return post.path[i].clone().lerp(post.path[i+1],t-i);
}
interface Pirate {root:THREE.Group;model:THREE.Group;mixer:THREE.AnimationMixer;walk:THREE.AnimationAction;drink:THREE.AnimationAction;post:PiratePost;phase:number;drinking:boolean}
/** A dark glass rum bottle held in the right hand. `size` is its length in world units. */
function rumBottle(){
 const glass=new THREE.MeshStandardMaterial({color:'#3b2a14',roughness:.35,metalness:.1}),bottle=new THREE.Group(),body=new THREE.Mesh(new THREE.CylinderGeometry(.055,.06,.2,8),glass),neck=new THREE.Mesh(new THREE.CylinderGeometry(.022,.04,.11,8),glass),cork=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.03,6),new THREE.MeshStandardMaterial({color:'#c9a36a',roughness:1}));
 body.position.y=.1;neck.position.y=.255;cork.position.y=.325;bottle.add(body,neck,cork);bottle.name='rum-bottle';bottle.traverse(node=>{if(node instanceof THREE.Mesh)node.castShadow=true});return bottle;
}
/**
 * Six pirates pace short beats on the island and stop at each end for a pull of rum. They are scenery: nothing in the
 * rules depends on them, and they vanish with the island's defeat.
 */
export class PirateCrew {
 readonly group=new THREE.Group();private pirates:Pirate[]=[];private disposed=false;private generation=0;
 constructor(){this.group.name='pirate-crew'}
 /** Posts the crew on a freshly loaded island. `island` is the placed island group; it is moved but neither turned nor scaled. */
 async station(models:ModelLibrary,island:THREE.Object3D,seaLevel:number){
  const generation=++this.generation;this.clear();this.group.position.copy(island.position);
  const usable=piratePosts(island,PIRATE_CREW.length,seaLevel-island.position.y);this.group.userData.posts=usable.length;
  const loaded=await Promise.allSettled(PIRATE_CREW.map(id=>models.pirate(id)));if(this.disposed||generation!==this.generation){for(const item of loaded)if(item.status==='fulfilled'&&item.value)this.release(item.value.model);return}
  let index=0;for(const item of loaded){
   if(item.status!=='fulfilled'||!item.value)continue;const {model:body,animations,id}=item.value,post=usable[index];if(!post||animations.length<2){this.release(body);continue}
   const root=new THREE.Group(),fitted=fitGeneratedUnit(body,'citizen');fitted.scale.multiplyScalar(PIRATE_HEIGHT/ADULT_HEIGHT);root.add(fitted);root.name=id;
   const mixer=new THREE.AnimationMixer(body),walk=mixer.clipAction(animations.find(a=>/walk/i.test(a.name))??animations[0]),drink=mixer.clipAction(animations.find(a=>/drink/i.test(a.name))??animations[1]);walk.play();drink.play();drink.setEffectiveWeight(0);
   // The bottle rides in the right hand, sized in world units whatever scale the rig was authored at.
   let hand:THREE.Object3D|undefined;body.traverse(node=>{if(!hand&&(node as THREE.Bone).isBone&&/right.?hand$/i.test(node.name))hand=node});
   if(hand){root.updateMatrixWorld(true);const bottle=rumBottle(),scale=hand.getWorldScale(new THREE.Vector3()).x||1;bottle.scale.setScalar(PIRATE_HEIGHT*.62/scale);bottle.rotation.set(0,0,-Math.PI/2);hand.add(bottle)}
   this.pirates.push({root,model:body,mixer,walk,drink,post,phase:index*3.7,drinking:false});this.group.add(root);index++;
  }
  this.group.userData.pirates=this.pirates.length;
 }
 /** One beat: walk out, drink, walk back, drink. */
 update(time:number,dt:number,running:boolean){
  for(const pirate of this.pirates){
   const {a,b}=pirate.post,walkTime=a.distanceTo(b)/WALK_SPEED,drinkTime=pirate.drink.getClip().duration,cycle=(walkTime+drinkTime)*2,t=(time+pirate.phase)%cycle;
   const leg=t<walkTime?0:t<walkTime+drinkTime?1:t<walkTime*2+drinkTime?2:3,drinking=leg%2===1,progress=leg===0?t/walkTime:leg===2?(t-walkTime-drinkTime)/walkTime:1,from=leg<2?a:b,to=leg<2?b:a;
   pirate.root.position.copy(piratePosition(pirate.post,drinking?1:progress,leg>=2));pirate.root.rotation.y=Math.atan2(to.x-from.x,to.z-from.z);
   if(drinking!==pirate.drinking){pirate.drinking=drinking;if(drinking)pirate.drink.time=0}
   const weight=pirate.drink.getEffectiveWeight(),target=drinking?1:0,blended=weight+(target-weight)*Math.min(1,dt*6);pirate.drink.setEffectiveWeight(blended);pirate.walk.setEffectiveWeight(1-blended);
   pirate.root.userData.drinking=drinking;if(running)pirate.mixer.update(dt);
  }
 }
 private release(model:THREE.Object3D){const skeletons=new Set<THREE.Skeleton>();model.traverse(node=>{if(node instanceof THREE.SkinnedMesh)skeletons.add(node.skeleton)});for(const skeleton of skeletons)skeleton.dispose();releaseModel(model)}
 clear(){for(const pirate of this.pirates){pirate.mixer.stopAllAction();pirate.mixer.uncacheRoot(pirate.model);this.release(pirate.root)}this.pirates=[];this.group.clear();this.group.userData.pirates=0}
 dispose(){this.disposed=true;this.clear()}
}
