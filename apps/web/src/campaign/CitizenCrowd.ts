// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import * as THREE from 'three';
import {fitGeneratedUnit} from './meshyRendering.ts';
import {ADULT_HEIGHT} from './visualScale.ts';
import {CITIZEN_VARIANTS,citizenHeight,type CitizenKind} from './festivalAssets.ts';
import {type VillagerRoute,villagerPose} from './people.ts';
import {releaseModel} from './resources.ts';
import type {ModelLibrary} from './models.ts';
export interface CitizenActor {root:THREE.Group;model:THREE.Group;mixer:THREE.AnimationMixer;action:THREE.AnimationAction;kind:CitizenKind}
/** The same current, independently animated adults and children are used at every quality. */
export class CitizenCrowd {
 readonly group=new THREE.Group();private walkers:CitizenActor[]=[];private pending=false;private disposed=false;
 constructor(private capacity:number,private variants:readonly CitizenKind[]=CITIZEN_VARIANTS){this.group.name='animated-citizens'}
 async populate(models:ModelLibrary){
  if(this.pending||this.walkers.length||this.disposed)return;this.pending=true;
  try{
   const loaded=await Promise.allSettled(Array.from({length:this.capacity},(_,i)=>models.citizen(this.variants[i%this.variants.length])));
   for(const item of loaded){
    if(item.status!=='fulfilled'||!item.value)continue;const {model,animations,kind}=item.value;
    if(this.disposed||!animations.length){this.release(model);continue}
    const root=new THREE.Group(),fitted=fitGeneratedUnit(model,'citizen');fitted.scale.multiplyScalar(citizenHeight(kind)/ADULT_HEIGHT);root.add(fitted);root.name='citizen-'+kind;root.userData.citizenKind=kind;root.userData.child=kind.startsWith('child-');
    const mixer=new THREE.AnimationMixer(model),action=mixer.clipAction(animations.find(a=>/walk/i.test(a.name))??animations[0]);root.visible=false;action.play();action.time=(this.walkers.length*.173)%action.getClip().duration;
    this.walkers.push({root,model,mixer,action,kind});this.group.add(root);
   }
  }finally{this.pending=false}
 }
 actor(index:number){return this.walkers[index]}
 place(index:number,x:number,y:number,z:number,yaw:number,time:number,dt:number,moving:boolean,running:boolean,dancing=false){
  const walker=this.walkers[index];if(!walker)return false;walker.root.visible=true;walker.root.position.set(x,y+(dancing?Math.max(0,Math.sin(time*3+index))*.012:0),z);walker.root.rotation.y=yaw;
  walker.action.paused=!running||(!moving&&!dancing);walker.action.timeScale=dancing?.6:1;
  if(!moving&&!dancing){walker.action.time=0;walker.mixer.update(0)}else if(running)walker.mixer.update(dt);
  return true;
 }
 finish(count:number){for(let i=count;i<this.walkers.length;i++)this.walkers[i].root.visible=false;this.group.userData.people=Math.min(count,this.walkers.length);this.group.userData.children=this.walkers.slice(0,count).filter(w=>w.kind.startsWith('child-')).length}
 update(routes:VillagerRoute[],time:number,dt:number,running:boolean,ground:(x:number,y:number)=>number){
  let shown=0;for(let i=0;i<this.walkers.length&&i<routes.length;i++){
   const route=routes[i],pose=villagerPose(route,time),walker=this.walkers[i];this.place(i,pose.x,ground(pose.x,pose.y),pose.y,pose.yaw,time,dt,pose.moving,running);walker.root.userData.purpose=route.purpose;walker.root.userData.destinationId=route.destinationId;shown++;
  }this.finish(shown);return shown;
 }
 private release(model:THREE.Group){const skeletons=new Set<THREE.Skeleton>();model.traverse(node=>{if(node instanceof THREE.SkinnedMesh)skeletons.add(node.skeleton)});for(const skeleton of skeletons)skeleton.dispose();releaseModel(model)}
 dispose(){this.disposed=true;for(const walker of this.walkers){walker.mixer.stopAllAction();walker.mixer.uncacheRoot(walker.model);this.release(walker.root)}this.walkers=[];this.group.clear()}
}
