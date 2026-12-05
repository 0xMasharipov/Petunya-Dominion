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
const CELL=.5,WALK_SPEED=.55;
export interface PiratePost {a:THREE.Vector3;b:THREE.Vector3}
/**
 * Finds level ground on the fortress model, in the model root's own space, and pairs it into short beats to walk.
 * The surface is read from the model's vertices: the highest surface in each half-tile cell. Only low, level cells
 * that have level neighbours qualify, which keeps the crew on the beach, the jetty and the yards and off roofs and palms.
 */
export function piratePosts(root:THREE.Object3D,count:number,seaLevel:number):PiratePost[]{
 root.updateMatrixWorld(true);const inverse=root.matrixWorld.clone().invert(),top=new Map<string,number>(),key=(x:number,z:number)=>`${x},${z}`;
 root.traverse(node=>{if(!(node instanceof THREE.Mesh)||node instanceof THREE.SkinnedMesh)return;const positions=node.geometry.attributes.position;if(!positions)return;const matrix=new THREE.Matrix4().multiplyMatrices(inverse,node.matrixWorld);
  const index=node.geometry.index,corners=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],faces=(index?index.count:positions.count)/3,raise=(x:number,z:number,y:number)=>{const k=key(x,z),known=top.get(k);if(known===undefined||y>known)top.set(k,y)};
  for(let face=0;face<faces;face++){
   for(let c=0;c<3;c++)corners[c].fromBufferAttribute(positions,index?index.getX(face*3+c):face*3+c).applyMatrix4(matrix);
   const [a,b,c]=corners;for(const corner of corners)raise(Math.floor(corner.x/CELL),Math.floor(corner.z/CELL),corner.y);
   // Large triangles, such as a simplified beach, also cover cells that hold none of their corners.
   const x0=Math.floor(Math.min(a.x,b.x,c.x)/CELL),x1=Math.floor(Math.max(a.x,b.x,c.x)/CELL),z0=Math.floor(Math.min(a.z,b.z,c.z)/CELL),z1=Math.floor(Math.max(a.z,b.z,c.z)/CELL);if(x1-x0<1&&z1-z0<1)continue;
   const den=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);if(Math.abs(den)<1e-9)continue;
   for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const px=(x+.5)*CELL,pz=(z+.5)*CELL,u=((b.z-c.z)*(px-c.x)+(c.x-b.x)*(pz-c.z))/den,v=((c.z-a.z)*(px-c.x)+(a.x-c.x)*(pz-c.z))/den,w=1-u-v;if(u>=0&&v>=0&&w>=0)raise(x,z,u*a.y+v*b.y+w*c.y)}
  }});
 const height=(x:number,z:number)=>top.get(key(x,z)),low=seaLevel+.25,high=seaLevel+5.5;
 const level=(x:number,z:number)=>{const h=height(x,z);if(h===undefined||h<low||h>high)return false;for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const n=height(x+dx,z+dz);if(n===undefined||Math.abs(n-h)>.3)return false}return true};
 const cells:{x:number;z:number;h:number}[]=[];for(const k of top.keys()){const [x,z]=k.split(',').map(Number);if(level(x,z))cells.push({x,z,h:height(x,z)!})}
 // A fixed order makes the same island always post its crew in the same places.
 cells.sort((a,b)=>a.x-b.x||a.z-b.z);
 const clear=(a:{x:number;z:number},b:{x:number;z:number})=>{const steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z))*2;for(let i=0;i<=steps;i++){const t=i/steps;if(!level(Math.round(a.x+(b.x-a.x)*t),Math.round(a.z+(b.z-a.z)*t)))return false}return true};
 const posts:PiratePost[]=[],taken:{x:number;z:number}[]=[],point=(c:{x:number;z:number;h:number})=>new THREE.Vector3((c.x+.5)*CELL,c.h,(c.z+.5)*CELL);
 for(const separation of [9,7,5,3.5,2.5,1.8]){
  for(const start of cells){
   if(posts.length>=count)break;if(taken.some(t=>Math.hypot(t.x-start.x,t.z-start.z)<separation/CELL))continue;
   // The longest clear beat from here, up to four tiles.
   let best:typeof start|null=null,reach=0;for(const end of cells){const d=Math.hypot(end.x-start.x,end.z-start.z)*CELL;if(d<1||d>4||d<=reach||Math.abs(end.h-start.h)>.4||!clear(start,end))continue;best=end;reach=d}
   if(!best)continue;posts.push({a:point(start),b:point(best)});taken.push(start,best);
  }
  if(posts.length>=count)break;
 }
 // A small island may not have six separate beats; then two pirates share one and pass each other.
 for(let i=0;posts.length<count&&posts.length>0&&i<count;i++){const {a,b}=posts[i],side=new THREE.Vector3(b.z-a.z,0,a.x-b.x).normalize().multiplyScalar(.7);posts.push({a:b.clone().add(side),b:a.clone().add(side)})}
 return posts;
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
   pirate.root.position.lerpVectors(from,to,drinking?1:progress);pirate.root.rotation.y=Math.atan2(to.x-from.x,to.z-from.z);
   if(drinking!==pirate.drinking){pirate.drinking=drinking;if(drinking)pirate.drink.time=0}
   const weight=pirate.drink.getEffectiveWeight(),target=drinking?1:0,blended=weight+(target-weight)*Math.min(1,dt*6);pirate.drink.setEffectiveWeight(blended);pirate.walk.setEffectiveWeight(1-blended);
   pirate.root.userData.drinking=drinking;if(running)pirate.mixer.update(dt);
  }
 }
 private release(model:THREE.Object3D){const skeletons=new Set<THREE.Skeleton>();model.traverse(node=>{if(node instanceof THREE.SkinnedMesh)skeletons.add(node.skeleton)});for(const skeleton of skeletons)skeleton.dispose();releaseModel(model)}
 clear(){for(const pirate of this.pirates){pirate.mixer.stopAllAction();pirate.mixer.uncacheRoot(pirate.model);this.release(pirate.root)}this.pirates=[];this.group.clear();this.group.userData.pirates=0}
 dispose(){this.disposed=true;this.clear()}
}
