import * as THREE from 'three';
import type {Heraldry} from '../../../../packages/content/src/heraldry.ts';
export const flagWind={value:0};
export {drawFlag} from './flagDrawing.ts';
import {drawFlag,loadFlagArtwork} from './flagDrawing.ts';
import {releaseModel} from './resources.ts';
export function animatedFlag(flag:Heraldry,height=4,long=false){
 const group=new THREE.Group(),gold=new THREE.MeshStandardMaterial({color:'#b99a60',metalness:.42,roughness:.45}),base=new THREE.MeshStandardMaterial({color:'#d4c8ad',roughness:.9});
 const body=new THREE.Group();body.name='flag-body';group.add(body);
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.065,height,8),gold);pole.position.y=height/2;body.add(pole);
 const foot=new THREE.Mesh(new THREE.CylinderGeometry(.21,.3,.22,8),base);foot.position.y=.11;body.add(foot);
 const finial=new THREE.Mesh(new THREE.SphereGeometry(.11,8,6),gold);finial.position.y=height+.08;body.add(finial);
 const canvas=document.createElement('canvas');drawFlag(canvas,flag);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 let disposed=false;texture.addEventListener('dispose',()=>{disposed=true});void loadFlagArtwork(flag.emblem).then(image=>{if(image&&!disposed){drawFlag(canvas,flag);texture.needsUpdate=true}});
 const width=height*(long?.5:.43),length=width*canvas.height/canvas.width,geometry=new THREE.PlaneGeometry(width,length,16,10);geometry.translate(width/2,-length/2,0);
 const material=new THREE.MeshStandardMaterial({map:texture,side:THREE.DoubleSide,transparent:true,alphaTest:.2,roughness:.9});
 material.onBeforeCompile=shader=>{shader.uniforms.flagTime=flagWind;shader.vertexShader='uniform float flagTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nfloat edge=position.x/${width.toFixed(5)};transformed.z+=sin(edge*7.0-flagTime*3.1+position.y*2.0)*edge*${(width*.12).toFixed(5)};transformed.y+=sin(edge*4.5-flagTime*2.4)*edge*${(width*.03).toFixed(5)};`)};
 material.customProgramCacheKey=()=>`petunya-flag-${width}-${length}`;
 const cloth=new THREE.Mesh(geometry,material);cloth.position.y=height-.12;cloth.name='animated-banner';cloth.userData.ownedTextures=[texture];group.add(cloth);group.userData.dynamicFlag=true;group.userData.flagHeight=height;return group;
}
/** Replace only hardware; the player's canvas, material and waving cloth stay intact. */
export function installFlagBody(flag:THREE.Group,model:THREE.Group){
 const old=flag.getObjectByName('flag-body');if(old){releaseModel(old);old.removeFromParent()}
 const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());model.position.set(-center.x,-bounds.min.y,-center.z);
 const body=new THREE.Group();body.name='flag-body';body.add(model);body.scale.setScalar(((flag.userData.flagHeight??4)+.19)/Math.max(.01,size.y));body.userData.meshy=true;flag.add(body);
}
