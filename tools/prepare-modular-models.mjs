/** Convert the supplied CC0 FBX meshes into small, texture-free normalized geometry. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import * as THREE from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const root=resolve('models/Free 3D Modular Game Assets For Prototyping');
// Source textures are prototyping swatches; runtime uses the game palette.
THREE.TextureLoader.prototype.load=function(){return new THREE.Texture()};
const pieces={};
for(const name of ['wall','wall window','wall window1','wall door','wall corner','wall corner top','wall corner bottom','cube','cube4','cube5','cone','cone1','cone2','cone3','cone4','ground','fence','fence wood','railing','window','door','stairs','stairs1','pillar','pillar1','pillar2','cylinder','cylinder1','cylinder2','cylinder3','cylinder4','torus','sphere','ramp','box','ladder','spike']){
 const bytes=readFileSync(resolve(root,'Pieces',name+'.fbx')),model=new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),root+'/');model.updateMatrixWorld(true);const geos=[];
 model.traverse(o=>{if(o.isMesh){const geometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geometry.applyMatrix4(o.matrixWorld);for(const key of Object.keys(geometry.attributes))if(key!=='position')geometry.deleteAttribute(key);geos.push(geometry)}});
 const merged=mergeGeometries(geos,false);merged.computeBoundingBox();const box=merged.boundingBox,size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());merged.translate(-center.x,-box.min.y,-center.z);merged.scale(1/Math.max(.001,size.x),1/Math.max(.001,size.y),1/Math.max(.001,size.z));
 pieces[name]=Array.from(merged.attributes.position.array,v=>Math.round(v*1e6)/1e6);
}
mkdirSync('apps/web/src/campaign/assets',{recursive:true});writeFileSync('apps/web/src/campaign/assets/modular-pieces.json',JSON.stringify({source:'Free 3D Modular Game Assets For Prototyping by Rgsdev',license:'CC0',pieces})+'\n');
console.log('Converted',Object.keys(pieces).length,'source meshes');
