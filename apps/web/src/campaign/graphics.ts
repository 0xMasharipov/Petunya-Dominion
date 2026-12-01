import * as THREE from 'three';
import {MeshoptSimplifier} from 'meshoptimizer';
export type Quality='low'|'medium'|'high';
export interface GraphicsOptions {shadows:boolean;resolution:number;textureDetail:'standard'|'high'}
export function graphicsPreset(quality:string):GraphicsOptions{return {shadows:quality!=='low',resolution:quality==='low'?1:quality==='medium'?1.25:1.5,textureDetail:quality==='low'?'standard':'high'}}
/** Keep the original vertex attributes, UV seams, materials and skeleton; remove triangles only. */
export async function reduceModelPolygons(root:THREE.Object3D,quality:Quality){
 if(quality==='high')return;await MeshoptSimplifier.ready;
 const geometries=new Map<THREE.BufferGeometry,THREE.BufferGeometry>();
 root.traverse(node=>{
  if(!(node instanceof THREE.Mesh)||node instanceof THREE.InstancedMesh)return;
  const source=node.geometry;if(source.groups.length>1||source.morphAttributes.position?.length)return;
  let geometry=geometries.get(source);if(geometry){node.geometry=geometry;return}
  const position=source.getAttribute('position');if(!position||position.count<150)return;
  const positions=new Float32Array(position.count*3);for(let i=0;i<position.count;i++){positions[i*3]=position.getX(i);positions[i*3+1]=position.getY(i);positions[i*3+2]=position.getZ(i)}
  const indices=source.index?new Uint32Array(source.index.array):Uint32Array.from({length:position.count},(_,i)=>i);
  const target=Math.max(36,Math.floor(indices.length*(quality==='low'?.42:.7)/3)*3);
  const uv=source.getAttribute('uv');let reduced:Uint32Array;
  if(uv){const attributes=new Float32Array(position.count*2);for(let i=0;i<position.count;i++){attributes[i*2]=uv.getX(i);attributes[i*2+1]=uv.getY(i)}[reduced]=MeshoptSimplifier.simplifyWithAttributes(indices,positions,3,attributes,2,[.1,.1],null,target,.015,['LockBorder']);}
  else [reduced]=MeshoptSimplifier.simplify(indices,positions,3,target,.015,['LockBorder']);
  if(reduced.length>=indices.length)return;
  const replacement:THREE.BufferGeometry=source.clone();replacement.setIndex(new THREE.BufferAttribute(reduced,1));replacement.userData={...source.userData,sourceTriangles:indices.length/3,triangles:reduced.length/3,quality};geometries.set(source,replacement);node.geometry=replacement;
 });
 // Templates own the replacement buffers, and can now free the replaced source buffers.
 for(const source of geometries.keys())source.dispose();
}
