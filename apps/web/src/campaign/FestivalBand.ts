// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import * as THREE from 'three';
import {CitizenCrowd,type CitizenActor} from './CitizenCrowd.ts';
import {villagerPose,type VillagerRoute} from './people.ts';
import type {ModelLibrary} from './models.ts';
import {releaseModel} from './resources.ts';
const INSTRUMENTS=['parade-drum','parade-fiddle','parade-flute'] as const;
/** Fit actual generated instruments in visual metres, independently of the imported rig's units. */
export function fitFestivalProp(model:THREE.Group,width:number,height:number,depth:number){
 model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());model.position.sub(center);const fitted=new THREE.Group();fitted.add(model);fitted.scale.setScalar(Math.min(width/Math.max(.001,size.x),height/Math.max(.001,size.y),depth/Math.max(.001,size.z)));return fitted;
}
interface Player {actor:CitizenActor;instrument:THREE.Group;hands:(THREE.Bone|undefined)[];sticks:THREE.Mesh[];role:number}
/** Independent walking legs and hand targets let a three-piece band play while it parades. */
export class FestivalBand {
 readonly group=new THREE.Group();private people=new CitizenCrowd(12,['festival-man','festival-woman','festival-man']);private players:Player[]=[];private pending=false;private disposed=false;
 constructor(){this.group.name='festival-band';this.group.add(this.people.group)}
 async populate(models:ModelLibrary){
  if(this.pending||this.players.length||this.disposed)return;this.pending=true;
  try{
   await this.people.populate(models);const templates=await Promise.all(INSTRUMENTS.map(id=>models.festivalPart(id)));if(this.disposed)return;
   for(let i=0;i<12;i++){
    const actor=this.people.actor(i),role=i%3,template=templates[role];if(!actor||!template)continue;const source=template.clone(true);if(role===0)source.rotation.x=-Math.PI/2;
    // The generated drum's skin faces +Z. The fiddle is upright and the flute runs along X.
    const instrument=role===0?fitFestivalProp(source,.16,.11,.16):role===1?fitFestivalProp(source,.10,.16,.06):fitFestivalProp(source,.23,.035,.035);
    instrument.name=INSTRUMENTS[role];instrument.position.set(role===1?.02:0,role===0?.20:role===1?.37:.38,role===0?.10:.075);if(role===1)instrument.rotation.z=Math.PI/2;actor.root.add(instrument);
    const bones:THREE.Bone[]=[];actor.model.traverse(n=>{if(n instanceof THREE.Bone)bones.push(n)});const hands=['Left','Right'].map(side=>bones.find(b=>new RegExp(side+'Hand$|hand_'+side[0]+'$','i').test(b.name)));
    const sticks:THREE.Mesh[]=[];for(let j=0;j<(role===0?2:role===1?1:0);j++){const stick=new THREE.Mesh(new THREE.CylinderGeometry(.0015,.0015,role===0?.12:.19,5),new THREE.MeshStandardMaterial({color:role===0?'#c2a175':'#4e3423',roughness:.8}));stick.name=role===0?'drumstick':'fiddle-bow';actor.root.add(stick);sticks.push(stick)}
    this.players.push({actor,instrument,hands,sticks,role});
   }
  }finally{this.pending=false}
 }
 private aimHand(hand:THREE.Bone|undefined,target:THREE.Vector3){
  if(!hand)return;const chain=[hand.parent,hand.parent?.parent].filter((b):b is THREE.Bone=>b instanceof THREE.Bone),a=new THREE.Vector3(),b=new THREE.Vector3(),pivot=new THREE.Vector3(),delta=new THREE.Quaternion(),world=new THREE.Quaternion(),parent=new THREE.Quaternion();
  for(let pass=0;pass<3;pass++)for(const bone of chain){bone.updateWorldMatrix(true,true);bone.getWorldPosition(pivot);hand.getWorldPosition(a);a.sub(pivot).normalize();b.copy(target).sub(pivot).normalize();if(!a.lengthSq()||!b.lengthSq())continue;delta.setFromUnitVectors(a,b);bone.getWorldQuaternion(world);world.premultiply(delta);bone.parent?.getWorldQuaternion(parent);bone.quaternion.copy(parent.invert().multiply(world));bone.updateWorldMatrix(false,true)}
 }
 update(routes:VillagerRoute[],time:number,dt:number,running:boolean,ground:(x:number,z:number)=>number){
  let shown=0,walking=0;
  for(const [site,route]of routes.entries())for(let role=0;role<3;role++){
   const index=site*3+role,player=this.players[index];if(!player||!route.points.length)continue;
   const pose=villagerPose({...route,variant:-role*.23},time+3),side=(role-1)*.22,x=pose.x+Math.cos(pose.yaw)*side,z=pose.y-Math.sin(pose.yaw)*side;
   this.people.place(index,x,ground(x,z),z,pose.yaw,time,dt,pose.moving,running);player.actor.root.userData.instrument=INSTRUMENTS[role];player.actor.root.userData.playing=true;if(pose.moving)walking++;
   const beat=Math.sin(time*Math.PI*3.2+role),root=player.actor.root,left=role===0?new THREE.Vector3(-.055,.28+beat*.018,.13):role===1?new THREE.Vector3(-.055,.37,.11):new THREE.Vector3(-.055,.37,.10),right=role===0?new THREE.Vector3(.055,.28-beat*.018,.13):role===1?new THREE.Vector3(.04+beat*.014,.35+beat*.026,.12):new THREE.Vector3(.055,.37,.10);
   root.updateMatrixWorld(true);this.aimHand(player.hands[0],root.localToWorld(left.clone()));this.aimHand(player.hands[1],root.localToWorld(right.clone()));
   for(const [i,stick]of player.sticks.entries()){stick.position.copy(i===0?left:right);stick.rotation.set(role===0?Math.PI/3+beat*(i?-1:1)*.3:0,0,0)}shown=index+1;
  }
  this.people.finish(shown);this.group.userData.musicians=shown;this.group.userData.walking=walking;
 }
 dispose(){this.disposed=true;this.people.dispose();this.players=[];releaseModel(this.group)}
}
