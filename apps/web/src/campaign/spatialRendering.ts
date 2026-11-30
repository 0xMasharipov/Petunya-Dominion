import * as THREE from 'three';
export const SCENERY_CELL=128;
export function spatialBins<T extends {x:number;y:number}>(items:T[],size=SCENERY_CELL){const bins=new Map<string,T[]>();for(const item of items){const key=`${Math.floor(item.x/size)},${Math.floor(item.y/size)}`,bin=bins.get(key)??[];bin.push(item);bins.set(key,bin)}return [...bins.values()]}
/** Indexed draw ranges share the source attributes, preserving picking and foundation interpolation exactly. */
export function terrainChunks(source:THREE.BufferGeometry,material:THREE.Material,size=SCENERY_CELL){
 const group=new THREE.Group(),indices=source.index!,positions=source.attributes.position,bins=new Map<string,number[]>();
 for(let i=0;i<indices.count;i+=3){const a=indices.getX(i),b=indices.getX(i+1),c=indices.getX(i+2),x=(positions.getX(a)+positions.getX(b)+positions.getX(c))/3,z=(positions.getZ(a)+positions.getZ(b)+positions.getZ(c))/3,key=`${Math.floor(x/size)},${Math.floor(z/size)}`,list=bins.get(key)??[];list.push(a,b,c);bins.set(key,list)}
 for(const [key,list]of bins){const geometry=new THREE.BufferGeometry();for(const [name,attribute]of Object.entries(source.attributes))geometry.setAttribute(name,attribute);geometry.setIndex(list);const mesh=new THREE.Mesh(geometry,material);mesh.name='terrain-sector-'+key;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)}refreshTerrainBounds(group);return group;
}
export function refreshTerrainBounds(group:THREE.Group){const point=new THREE.Vector3();for(const child of group.children){const mesh=child as THREE.Mesh,geometry=mesh.geometry,index=geometry.index!,positions=geometry.attributes.position,box=new THREE.Box3();for(let i=0;i<index.count;i++)box.expandByPoint(point.fromBufferAttribute(positions,index.getX(i)));geometry.boundingBox=box;geometry.boundingSphere=box.getBoundingSphere(new THREE.Sphere())}}
