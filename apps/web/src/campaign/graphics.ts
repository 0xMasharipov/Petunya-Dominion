import * as THREE from 'three';
import {MeshoptSimplifier} from 'meshoptimizer';
export type Quality='low'|'medium'|'high';
export interface GraphicsOptions {shadows:boolean;resolution:number;textureDetail:'standard'|'high'}
/** Presets choose polygon budgets. The world's content, textures and lighting stay intact. */
export function graphicsPreset(_quality:string):GraphicsOptions{return {shadows:true,resolution:1.5,textureDetail:'high'}}
/** Upgrade the former automatic presets without erasing deliberately customised controls. */
export function restoreGraphics(quality:string,value:unknown):GraphicsOptions{
 const defaults=graphicsPreset(quality);if(!value||typeof value!=='object')return defaults;
 const saved=value as Partial<GraphicsOptions>,old={shadows:quality!=='low',resolution:quality==='low'?1:quality==='medium'?1.25:1.5,textureDetail:quality==='low'?'standard':'high'};
 if(saved.shadows===old.shadows&&saved.resolution===old.resolution&&saved.textureDetail===old.textureDetail)return defaults;
 return {shadows:typeof saved.shadows==='boolean'?saved.shadows:defaults.shadows,resolution:[.75,1,1.25,1.5].includes(saved.resolution??0)?saved.resolution!:defaults.resolution,textureDetail:saved.textureDetail==='standard'?'standard':'high'};
}
/** Keep vertex attributes, material groups, UV seams and skeletons; remove triangles only. */
export async function reduceModelPolygons(root:THREE.Object3D,quality:Quality,includeInstances=false,active=()=>true){
 if(quality==='high')return;await MeshoptSimplifier.ready;if(!active())return;
 const geometries=new Map<THREE.BufferGeometry,THREE.BufferGeometry>(),ratio=quality==='low'?.42:.7;
 root.traverse(node=>{
  if(!(node instanceof THREE.Mesh)||node instanceof THREE.InstancedMesh&&!includeInstances)return;
  const source=node.geometry;if(source.morphAttributes.position?.length)return;
  const kept=geometries.get(source);if(kept){node.geometry=kept;return}
  const position=source.getAttribute('position');if(!position||position.count<(includeInstances?18:150))return;
  const positions=new Float32Array(position.count*3);for(let i=0;i<position.count;i++){positions[i*3]=position.getX(i);positions[i*3+1]=position.getY(i);positions[i*3+2]=position.getZ(i)}
  const indices=source.index?new Uint32Array(source.index.array):Uint32Array.from({length:position.count},(_,i)=>i),uv=source.getAttribute('uv'),skin=source.getAttribute('skinWeight'),stride=(uv?2:0)+(skin?4:0),attributes=new Float32Array(position.count*stride),weights=[...(uv?[.1,.1]:[]),...(skin?[.5,.5,.5,.5]:[])];
  for(let i=0;i<position.count;i++){let at=i*stride;if(uv){attributes[at++]=uv.getX(i);attributes[at++]=uv.getY(i)}if(skin){attributes[at++]=skin.getX(i);attributes[at++]=skin.getY(i);attributes[at++]=skin.getZ(i);attributes[at++]=skin.getW(i)}}
  const groups=source.groups.length?source.groups:[{start:0,count:indices.length,materialIndex:0}],parts:Uint32Array[]=[],replacementGroups:{start:number;count:number;materialIndex:number}[]=[];let count=0;
  for(const group of groups){const original=indices.slice(group.start,group.start+group.count),target=Math.max(12,Math.floor(original.length*ratio/3)*3);let reduced:Uint32Array=original;
   if(target<original.length){
    if(stride)[reduced]=MeshoptSimplifier.simplifyWithAttributes(original,positions,3,attributes,stride,weights,null,target,.02,['LockBorder']);
    else [reduced]=MeshoptSimplifier.simplify(original,positions,3,target,.02,['LockBorder']);
    // Natural instanced foliage has duplicated flat-shaded corners rather than UV seams.
    if(includeInstances&&!stride&&reduced.length>target*1.2){const [candidate]=MeshoptSimplifier.simplifySloppy(original,positions,3,null,target,quality==='low'?.08:.04);if(candidate.length>=12&&candidate.length<reduced.length)reduced=candidate}
   }
   parts.push(reduced);replacementGroups.push({start:count,count:reduced.length,materialIndex:group.materialIndex??0});count+=reduced.length;
  }
  if(count>=indices.length)return;const reduced=new Uint32Array(count);let offset=0;for(const part of parts){reduced.set(part,offset);offset+=part.length}
  const geometry=source.clone();geometry.setIndex(new THREE.BufferAttribute(reduced,1));geometry.clearGroups();if(source.groups.length)for(const group of replacementGroups)geometry.addGroup(group.start,group.count,group.materialIndex);geometry.userData={...source.userData,sourceTriangles:indices.length/3,triangles:count/3,quality};geometries.set(source,geometry);node.geometry=geometry;
 });
 for(const source of geometries.keys())source.dispose();
}
