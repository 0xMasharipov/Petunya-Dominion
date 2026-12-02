import * as THREE from 'three';
import {dominionBazaarStalls} from './dominionAssets.ts';
/** A single buildable square, with the five supplied stalls facing its open center. */
export async function bazaarSquare(load:(id:string)=>Promise<THREE.Group|null>){
 const group=new THREE.Group();group.name='bazaar-square';
 const pavingJob=new THREE.TextureLoader().loadAsync('/assets/city-polish/v1/textures/stone.webp');
 const paving=new THREE.Mesh(new THREE.BoxGeometry(6,.08,6),new THREE.MeshStandardMaterial({color:'#ece5d6',roughness:.95}));paving.position.y=.04;paving.receiveShadow=true;group.add(paving);
 const places=[[-1.8,-1.8,0],[0,-1.8,0],[1.8,-1.8,0],[-1.1,1.8,Math.PI],[1.1,1.8,Math.PI]];
 const models=await Promise.all(dominionBazaarStalls.map(load));
 const pavingMap=await pavingJob;pavingMap.colorSpace=THREE.SRGBColorSpace;pavingMap.wrapS=pavingMap.wrapT=THREE.RepeatWrapping;pavingMap.repeat.set(2,2);paving.material.map=pavingMap;paving.material.needsUpdate=true;
 models.forEach((model,i)=>{if(!model)throw new Error('Missing bazaar stall '+dominionBazaarStalls[i]);const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());model.position.sub(new THREE.Vector3(center.x,box.min.y,center.z));const stall=new THREE.Group(),[x,z,yaw]=places[i];stall.name='bazaar-stall-'+dominionBazaarStalls[i];stall.add(model);stall.scale.setScalar(Math.min(1.6/size.x,1.35/size.z,1.65/size.y));stall.position.set(x,.09,z);stall.rotation.y=yaw;group.add(stall)});
 group.userData.bazaarStalls=[...dominionBazaarStalls];return group;
}
export function fitRoadLantern(model:THREE.Group){
 const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());model.position.sub(new THREE.Vector3(center.x,box.min.y,center.z));
 const group=new THREE.Group();group.name='roadside-lantern';const wrapper=new THREE.Group();wrapper.add(model);wrapper.scale.setScalar(1.6/Math.max(.01,size.y));group.add(wrapper);
 const flame=new THREE.Mesh(new THREE.SphereGeometry(.035,6,4),new THREE.MeshStandardMaterial({color:'#ffe6ad',emissive:'#ffcc77',emissiveIntensity:1.6}));flame.position.set(-.23,1.18,0);group.add(flame);return group;
}
