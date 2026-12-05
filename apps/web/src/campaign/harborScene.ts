// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import * as THREE from 'three';
export const harborPierAsset=(level:number)=>level<=1?'lanternlit-wooden-dock':'lanternlit-harbor-pier';
export interface PierPlacement {x:number;z:number;width:number;yaw:number;deck:number}
/** Find the broad upward-facing deck, so piles remain below water rather than sitting on top of it. */
export function fitHarborPier(model:THREE.Group,placement:PierPlacement){
 model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),slices=new Map<number,{area:number;height:number}>(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),ab=new THREE.Vector3(),ac=new THREE.Vector3();
 model.traverse(node=>{if(!(node instanceof THREE.Mesh))return;const g=node.geometry,p=g.attributes.position,indices=g.index;for(let i=0;i<(indices?.count??p.count);i+=3){a.fromBufferAttribute(p,indices?indices.getX(i):i).applyMatrix4(node.matrixWorld);b.fromBufferAttribute(p,indices?indices.getX(i+1):i+1).applyMatrix4(node.matrixWorld);c.fromBufferAttribute(p,indices?indices.getX(i+2):i+2).applyMatrix4(node.matrixWorld);const normal=ab.subVectors(b,a).cross(ac.subVectors(c,a)),area=normal.length()/2;if(area===0||normal.y/(area*2)<.85)continue;const height=(a.y+b.y+c.y)/3,key=Math.round((height-bounds.min.y)/Math.max(.0001,size.y)*120),slice=slices.get(key)??{area:0,height:0};slice.height+=height*area;slice.area+=area;slices.set(key,slice)}});
 const deck=[...slices.values()].sort((a,b)=>b.area-a.area)[0],height=deck?deck.height/deck.area:bounds.min.y+size.y*.3;
 model.position.sub(new THREE.Vector3(center.x,height,center.z));const group=new THREE.Group();group.name='supplied-harbor-pier';group.add(model);group.scale.setScalar(placement.width/Math.max(.01,size.x));group.position.set(placement.x,placement.deck,placement.z);group.rotation.y=placement.yaw;group.userData.deckHeight=placement.deck;return group;
}
/** A working timber warehouse and separate supplied crane, with their entrances facing +Z. */
export async function workingHarbor(load:(id:string)=>Promise<THREE.Group|null>,level=1,loadOffice?:()=>Promise<THREE.Group|null>){
 level=Math.min(3,Math.max(1,level));
 const [warehouse,crane,office]=await Promise.all([load(level===3?'brickworks-port':level===1?'storage-shack':'harbor-warehouse'),load('harbor-crane'),loadOffice?.()??null]);
 if(!warehouse||!crane)throw new Error('Missing supplied harbor components');
 const group=new THREE.Group();group.name='working-harbor';
 const place=(model:THREE.Group,width:number,depth:number,height:number,x:number,z:number,name:string)=>{
  const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());model.position.sub(new THREE.Vector3(center.x,box.min.y,center.z));
  const fitted=new THREE.Group();fitted.name=name;fitted.add(model);fitted.scale.setScalar(Math.min(width/size.x,depth/size.z,height/size.y));fitted.position.set(x,0,z);group.add(fitted);return fitted;
 };
 if(level===1){
  // The cargo hall takes two thirds of the yard; the crane and the harbourmaster share the quay end.
  place(warehouse,3.9,3.7,3.0,-.95,-.05,'harbor-warehouse');place(crane,1.85,1.3,2.2,1.98,1.05,'harbor-crane');if(office)place(office,1.6,1.5,1.7,2.05,-1.05,'harbormaster-office');
 }else if(level===2){
  place(warehouse,4.1,3.9,3.4,-.9,0,'harbor-warehouse');place(crane,1.75,1.4,2.5,2.07,1.1,'harbor-crane');if(office)place(office,1.6,1.6,1.9,2.1,-1.05,'harbormaster-office');
 }else{
  // The brick station is long and shallow, so it spans the back of the yard with the crane and office on the quayside.
  place(warehouse,5.95,2.75,3.9,0,-.6,'harbor-warehouse');place(crane,2.2,1.2,2.7,1.85,1.38,'harbor-crane');if(office)place(office,1.6,1.2,1.8,-2.05,1.38,'harbormaster-office');
 }
 group.userData.dominionModel='working-harbor';group.userData.maxHeight=level===3?4:level===2?3.5:3.1;group.userData.meshy=true;group.userData.shoreFacing=true;group.userData.harborLevel=level;group.userData.harborStyle=['timber-landing','cargo-yard','brick-port'][level-1];
 return group;
}
