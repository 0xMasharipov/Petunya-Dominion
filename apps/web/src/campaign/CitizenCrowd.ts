import * as THREE from 'three';
import {fitGeneratedUnit} from './meshyRendering.ts';
import {type VillagerRoute,villagerPose} from './people.ts';
import {releaseModel} from './resources.ts';
import type {ModelLibrary} from './models.ts';
interface Walker {root:THREE.Group;model:THREE.Group;mixer:THREE.AnimationMixer;action:THREE.AnimationAction}
/** Independent skeletons follow the same legal, authoritative-city routes as the instanced crowd. */
export class CitizenCrowd {
 readonly group=new THREE.Group();private walkers:Walker[]=[];private pending=false;private disposed=false;
 constructor(private capacity:number){this.group.name='animated-citizens'}
 async populate(models:ModelLibrary){
  if(this.pending||this.walkers.length||this.disposed)return;this.pending=true;
  try{
   const loaded=await Promise.allSettled(Array.from({length:this.capacity},(_,i)=>models.citizen(i%2?'citizen_woman':'citizen_man')));
   for(const item of loaded){
    if(item.status!=='fulfilled'||!item.value)continue;const {model,animations}=item.value;
    if(this.disposed||!animations.length){this.release(model);continue}
    const root=fitGeneratedUnit(model,'citizen'),mixer=new THREE.AnimationMixer(model),action=mixer.clipAction(animations[0]);
    root.visible=false;action.play();action.time=(this.walkers.length*.173)%animations[0].duration;
    this.walkers.push({root,model,mixer,action});this.group.add(root);
   }
  }finally{this.pending=false}
 }
 update(routes:VillagerRoute[],time:number,dt:number,running:boolean,ground:(x:number,y:number)=>number){
  let shown=0;for(let i=0;i<this.walkers.length;i++){
   const walker=this.walkers[i],route=routes[i];walker.root.visible=!!route;if(!route)continue;
   const pose=villagerPose(route,time);walker.root.position.set(pose.x,ground(pose.x,pose.y),pose.y);walker.root.rotation.y=pose.yaw;
   walker.root.userData.purpose=route.purpose;walker.root.userData.destinationId=route.destinationId;walker.action.paused=!running||!pose.moving;if(!pose.moving){walker.action.time=0;walker.mixer.update(0)}else if(running)walker.mixer.update(dt);shown++;
  }return shown;
 }
 private release(model:THREE.Group){model.traverse(node=>{if(node instanceof THREE.SkinnedMesh)node.skeleton.dispose()});releaseModel(model)}
 dispose(){this.disposed=true;for(const walker of this.walkers){walker.mixer.stopAllAction();walker.mixer.uncacheRoot(walker.model);this.release(walker.model)}this.walkers=[];this.group.clear()}
}
