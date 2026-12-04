// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import * as THREE from 'three';
import {snowCapped} from './materials.ts';
const HOST_TINTS:Record<string,string>={coal:'#52585c',iron:'#969087',gold:'#999180',gems:'#8d8a99',copper:'#a09381'};
const MINERALS:Record<string,string>={coal:'#252b30',iron:'#a15c35',gold:'#dcb54b',gems:'#9274b5',copper:'#b87345'};
/** Preserve the supplied UV atlas; mineral seams cover only part of the host rock. */
function rockMaterial(source:THREE.MeshStandardMaterial,kind?:string){
 const material=source.clone();material.roughness=.94;material.metalness=0;material.userData={...source.userData,deposit:kind??'stone'};
 if(kind&&MINERALS[kind]){
  material.color.multiply(new THREE.Color(HOST_TINTS[kind]));
  const ore=new THREE.Color(MINERALS[kind]);
  material.onBeforeCompile=shader=>{
   shader.uniforms.mineralColor={value:ore};
   shader.vertexShader='varying vec3 vMineralPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMineralPosition=position;');
   shader.fragmentShader='varying vec3 vMineralPosition;uniform vec3 mineralColor;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float fold=sin(dot(vMineralPosition,vec3(11.,7.,4.)))+sin(dot(vMineralPosition,vec3(3.,19.,9.)))*.6;
    float seam=1.-smoothstep(.025,.11,abs(sin(dot(vMineralPosition,vec3(26.,8.,17.))+fold*2.)));
    float fleck=step(.965,fract(sin(dot(floor(vMineralPosition*65.),vec3(12.9898,78.233,37.719)))*43758.5453));
    float mineral=max(seam*.8,fleck*.65);
    diffuseColor.rgb=mix(diffuseColor.rgb,mineralColor*(.65+diffuseColor.rgb*.6),mineral);
   `);
  };
  material.customProgramCacheKey=()=>`supplied-mineral-${kind}-v1`;
 }
 return snowCapped(material,.8);
}
/** Supplied rock geometry is baked once per spatial batch; instances share the decoded atlas. */
export class SuppliedRockBatch {
 readonly group=new THREE.Group();readonly meshes:THREE.InstancedMesh[]=[];private pose=new THREE.Object3D();
 constructor(template:THREE.Group,readonly capacity:number,kind?:string,shadows=false){
  template.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(template),center=bounds.getCenter(new THREE.Vector3()),height=Math.max(.01,...bounds.getSize(new THREE.Vector3()).toArray());
  const fit=new THREE.Matrix4().makeScale(1/height,1/height,1/height).multiply(new THREE.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z));
  template.traverse(node=>{if(!(node instanceof THREE.Mesh))return;
   const geometry=node.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(fit,node.matrixWorld));
   const materials=(Array.isArray(node.material)?node.material:[node.material]).map(m=>rockMaterial(m as THREE.MeshStandardMaterial,kind));
   const mesh=new THREE.InstancedMesh(geometry,Array.isArray(node.material)?materials:materials[0],capacity);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.castShadow=shadows;mesh.receiveShadow=true;mesh.count=0;mesh.userData.deposit=kind;this.meshes.push(mesh);this.group.add(mesh);
  });this.group.userData.suppliedRock=true;
 }
 place(index:number,x:number,y:number,z:number,height:number,turn:number,hidden=false){this.pose.position.set(x,y-height*.05,z);this.pose.rotation.set(0,turn,0);this.pose.scale.setScalar(hidden?0:height);this.pose.updateMatrix();for(const mesh of this.meshes)mesh.setMatrixAt(index,this.pose.matrix)}
 finish(count:number){for(const mesh of this.meshes){mesh.count=Math.min(count,this.capacity);mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()}}
}
