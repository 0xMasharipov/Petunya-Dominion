import * as THREE from 'three';
import type {CivicPaving} from '../../../../packages/content/src/paving.ts';
import {surfaceTexture,surfaceUVs} from './materials.ts';
/** Each footprint gets a thin stone apron, with joints at the same physical scale. */
export function buildingFoundation(width:number,depth:number){
 const source=new THREE.BoxGeometry(width-.02,.12,depth-.02),geometry=source.toNonIndexed();source.dispose();surfaceUVs(geometry);
 const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({map:surfaceTexture('paving'),color:'#ece5d6',roughness:.95}));mesh.name='stone-foundation';mesh.position.y=.035;mesh.receiveShadow=true;return mesh;
}
/** Small independent slabs give civic forecourts joints, worn edges and a grounded base. */
export function civicCourtyard(width:number,depth:number,kind:CivicPaving){
 const group=new THREE.Group();group.name='civic-courtyard-'+kind;
 const marble=kind==='marble',cols=Math.ceil(width+1),rows=Math.ceil(depth+1),w=(width+1)/cols,d=(depth+1)/rows;
 const material=new THREE.MeshStandardMaterial({color:marble?'#d9d8c9':'#a4aaa4',roughness:marble?.44:.95,metalness:0});
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(w-.025,.065,d-.025),material,cols*rows),pose=new THREE.Object3D(),tone=new THREE.Color();
 for(let z=0;z<rows;z++)for(let x=0;x<cols;x++){const i=z*cols+x;pose.position.set(-(width+1)/2+w*(x+.5),-.035,-(depth+1)/2+d*(z+.5));pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);tone.set(marble?(x+z)%2?'#d8d7c8':'#eeebdd':(x*7+z*3)%3?'#aeb1a7':'#989e96');mesh.setColorAt(i,tone)}
 mesh.receiveShadow=true;group.add(mesh);
 if(marble){const border=new THREE.MeshStandardMaterial({color:'#667268',roughness:.6});for(const side of [-1,1]){const a=new THREE.Mesh(new THREE.BoxGeometry(width+1.2,.065,.12),border);a.position.set(0,-.03,side*(depth+.9)/2);const b=new THREE.Mesh(new THREE.BoxGeometry(.12,.065,depth+1.2),border);b.position.set(side*(width+.9)/2,-.03,0);group.add(a,b)}}
 return group;
}
