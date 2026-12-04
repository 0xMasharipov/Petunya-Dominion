// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import * as THREE from 'three';
import {PeopleBatch} from './people.ts';
interface DeckPath {ax:number;az:number;bx:number;bz:number;height:number}
/** Dock workers use the actual rendered decks. Birds and cargo are presentation, never inventory. */
export class HarborLife {
 readonly group=new THREE.Group();private workers=new PeopleBatch(32,false);private pose=new THREE.Object3D();
 private cargo=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,.1,.1),new THREE.MeshStandardMaterial({color:'#9c7954',roughness:1}),32);
 private gulls:THREE.InstancedMesh[]=[];private docks:{quay:THREE.Object3D;root:THREE.Group;paths:DeckPath[]}[]=[];
 constructor(){
  this.group.name='harbor-life';this.group.add(this.workers.group,this.cargo);this.cargo.count=0;this.cargo.frustumCulled=false;
  const body=new THREE.SphereGeometry(.045,6,4),wing=new THREE.BufferGeometry();wing.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,.23,0,-.04,.07,0,.06],3));wing.computeVertexNormals();
  for(const geometry of [body,wing,wing.clone().scale(-1,1,1)]){const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({color:'#e5e6d8',roughness:1,side:THREE.DoubleSide}),24);mesh.frustumCulled=false;mesh.count=0;this.gulls.push(mesh);this.group.add(mesh)}
 }
 setHarbors(roots:THREE.Group[]){
  this.docks=roots.filter(root=>root.userData.workingHarbor).slice(0,8).flatMap(root=>{const quay=root.getObjectByName('waterfront'),paths=quay?.userData.harborPaths as DeckPath[]|undefined;return quay&&paths?.length?[{quay,root,paths}]:[]});
  this.group.userData.harbors=this.docks.length;
 }
 update(time:number){
  let workers=0,birds=0,crates=0;
  for(const [port,dock]of this.docks.entries()){
   dock.root.updateMatrixWorld(true);
   for(const [lane,path]of dock.paths.entries())for(let shift=0;shift<2;shift++){
    if(workers>=32)break;const a=dock.quay.localToWorld(new THREE.Vector3(path.ax,path.height,path.az)),b=dock.quay.localToWorld(new THREE.Vector3(path.bx,path.height,path.bz)),length=a.distanceTo(b),duration=length/.3,pause=3,phase=(time+shift*(duration+pause)+lane*3+port*11)%(duration*2+pause*2),outbound=phase<duration+pause,moving=phase<duration||phase>=duration+pause&&phase<duration*2+pause;
    const progress=phase<duration?phase/duration:phase<duration+pause?1:phase<duration*2+pause?1-(phase-duration-pause)/duration:0,p=a.clone().lerp(b,progress),yaw=Math.atan2((b.x-a.x)*(outbound?1:-1),(b.z-a.z)*(outbound?1:-1));
    this.workers.person(workers++,p.x,p.y,p.z,yaw,time,moving,port*4+lane*2+shift,'#81917b');
    if(outbound){this.pose.position.set(p.x+Math.sin(yaw)*.1,p.y+.22,p.z+Math.cos(yaw)*.1);this.pose.rotation.set(0,yaw,0);this.pose.scale.setScalar(1);this.pose.updateMatrix();this.cargo.setMatrixAt(crates++,this.pose.matrix)}
   }
   const center=dock.root.getWorldPosition(new THREE.Vector3());
   for(let i=0;i<3&&birds<24;i++,birds++){
    const angle=time*(.11+i*.015)+i*2.1+port,radius=4.5+i*1.4,x=center.x+Math.cos(angle)*radius,z=center.z+Math.sin(angle)*radius,y=center.y+3+i*.35+Math.sin(time*.7+i)*.15;
    for(let part=0;part<3;part++){this.pose.position.set(x,y,z);this.pose.rotation.set(0,-angle,part===1?Math.sin(time*5+i)*.4:part===2?-Math.sin(time*5+i)*.4:0);this.pose.scale.setScalar(1);this.pose.updateMatrix();this.gulls[part].setMatrixAt(birds,this.pose.matrix)}
   }
  }
  this.workers.begin(workers);this.workers.finish();this.cargo.count=crates;this.cargo.instanceMatrix.needsUpdate=true;for(const mesh of this.gulls){mesh.count=birds;mesh.instanceMatrix.needsUpdate=true}
  this.group.userData.workers=workers;this.group.userData.birds=birds;
 }
}
