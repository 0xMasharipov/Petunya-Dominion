import {constructionMaterial,snowCapped,surfaceUVs} from './materials.ts';
import * as THREE from 'three';
import data from './assets/nature-meshes.json' with {type:'json'};
export type NatureKind=keyof typeof data.assets;
export function sourceNature(kind:NatureKind){return data.assets[kind]}
/** Independently owned geometry allows normal world teardown to dispose every instance batch. */
export function natureParts(kind:NatureKind){return data.assets[kind].parts.map(part=>{const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(part.positions,3));geometry.computeVertexNormals();return {geometry,color:part.color}})}
export function natureObject(kind:NatureKind,height=1){const group=new THREE.Group();for(const {geometry,color}of natureParts(kind)){const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:1,flatShading:true}));mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)}group.scale.setScalar(height);group.userData.source=data.assets[kind].source;return group}
export class NatureInstances {
 readonly group=new THREE.Group();readonly meshes:THREE.InstancedMesh[]=[];private pose=new THREE.Object3D();
 constructor(readonly kind:NatureKind,readonly capacity:number,shadows=false,shared?:{geometry:THREE.BufferGeometry;material:THREE.Material}[]){for(const part of shared??natureParts(kind)){const {geometry}=part,color='color' in part?part.color:'#ffffff';const rocky=String(kind).includes('rock');if(rocky)surfaceUVs(geometry);const mesh=new THREE.InstancedMesh(geometry,'material' in part?part.material:rocky?constructionMaterial(color,'rock'):snowCapped(new THREE.MeshStandardMaterial({color,roughness:1,flatShading:true}),.6),capacity);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=true;mesh.castShadow=shadows;mesh.receiveShadow=true;mesh.count=0;this.meshes.push(mesh);this.group.add(mesh)}this.group.userData.source=data.assets[kind].source;this.group.userData.assetKind=kind}
 place(index:number,x:number,y:number,z:number,height:number,turn:number,hidden=false){if(index>=this.capacity)return;this.pose.position.set(x,y,z);this.pose.rotation.set(0,turn,0);this.pose.scale.setScalar(hidden?0:height);this.pose.updateMatrix();for(const mesh of this.meshes)mesh.setMatrixAt(index,this.pose.matrix)}
 finish(count:number){for(const mesh of this.meshes){mesh.count=Math.min(count,this.capacity);mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()}}
}
