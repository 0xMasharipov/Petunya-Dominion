import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import kit from './assets/modular-pieces.json' with {type:'json'};
export const KIT_SOURCE=kit.source;
const templates=new Map<string,THREE.BufferGeometry>();
for(const [name,positions]of Object.entries(kit.pieces)){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();templates.set(name,g)}
/** Clone a real source mesh with a centered X/Z origin and its foot at Y=0. */
export function kitGeometry(name:string){const geometry=templates.get(name);if(!geometry)throw new Error('Unknown modular piece: '+name);return geometry.clone()}
export class Assembly {
 readonly group=new THREE.Group();readonly tags=new Set<string>();private bins=new Map<string,THREE.BufferGeometry[]>();private matrix=new THREE.Matrix4();private pose=new THREE.Object3D();
 piece(name:string,x:number,y:number,z:number,w:number,h:number,d:number,color:string,rx=0,ry=0,rz=0){
  const geometry=kitGeometry(name);this.pose.position.set(x,y,z);this.pose.scale.set(w,h,d);this.pose.rotation.set(rx,ry,rz);this.pose.updateMatrix();this.matrix.copy(this.pose.matrix);geometry.applyMatrix4(this.matrix);this.geometry(geometry,color);this.tags.add(name);return this;
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,color:string){return this.piece('cube',x,y,z,w,h,d,color)}
 geometry(geometry:THREE.BufferGeometry,color:string){let g=geometry;if(g.index){g=g.toNonIndexed();geometry.dispose()}for(const key of Object.keys(g.attributes))if(key!=='position'&&key!=='normal')g.deleteAttribute(key);if(!g.attributes.normal)g.computeVertexNormals();const list=this.bins.get(color)??[];list.push(g);this.bins.set(color,list);return this}
 finish(){for(const [color,geos]of this.bins){const geometry=mergeGeometries(geos,false)!;geos.forEach(g=>g.dispose());const emissive=color==='#ffc977'||color==='#eb8c43',material=new THREE.MeshStandardMaterial({color,roughness:emissive?.45:.84,metalness:['#424b50','#8a8f88','#c5a45c'].includes(color)?.35:.05,...(emissive?{emissive:color,emissiveIntensity:.45}:{})});const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=true;this.group.add(mesh)}this.bins.clear();this.group.userData.source=KIT_SOURCE;this.group.userData.pieces=[...this.tags];return this.group}
}
export function fitBuilding(group:THREE.Group,width:number,depth:number){group.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(group),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),scale=Math.min(1,width*.96/Math.max(.01,size.x),depth*.96/Math.max(.01,size.z));for(const child of group.children){child.position.x-=center.x;child.position.z-=center.z;child.position.y-=box.min.y}group.scale.setScalar(scale);group.userData.fit=scale;return group}
