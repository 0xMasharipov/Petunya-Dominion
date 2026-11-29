import * as THREE from 'three';
import type {Heraldry} from '../../../../packages/content/src/heraldry.ts';
export const flagWind={value:0};
export {drawFlag} from './flagDrawing.ts';
import {drawFlag,loadFlagArtwork} from './flagDrawing.ts';
export function animatedFlag(flag:Heraldry,height=4,long=false){
 const group=new THREE.Group(),gold=new THREE.MeshStandardMaterial({color:'#b99a60',metalness:.42,roughness:.45}),base=new THREE.MeshStandardMaterial({color:'#d4c8ad',roughness:.9});
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.065,height,8),gold);pole.position.y=height/2;group.add(pole);
 const foot=new THREE.Mesh(new THREE.CylinderGeometry(.21,.3,.22,8),base);foot.position.y=.11;group.add(foot);
 const finial=new THREE.Mesh(new THREE.SphereGeometry(.11,8,6),gold);finial.position.y=height+.08;group.add(finial);
 const canvas=document.createElement('canvas');drawFlag(canvas,flag);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 let disposed=false;texture.addEventListener('dispose',()=>{disposed=true});void loadFlagArtwork(flag.emblem).then(image=>{if(image&&!disposed){drawFlag(canvas,flag);texture.needsUpdate=true}});
 const width=height*(long?.5:.43),length=width*canvas.height/canvas.width,geometry=new THREE.PlaneGeometry(width,length,16,10);geometry.translate(width/2,-length/2,0);
 const material=new THREE.MeshStandardMaterial({map:texture,side:THREE.DoubleSide,transparent:true,alphaTest:.2,roughness:.9});
 material.onBeforeCompile=shader=>{shader.uniforms.flagTime=flagWind;shader.vertexShader='uniform float flagTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nfloat edge=position.x/${width.toFixed(5)};transformed.z+=sin(edge*7.0-flagTime*3.1+position.y*2.0)*edge*${(width*.12).toFixed(5)};transformed.y+=sin(edge*4.5-flagTime*2.4)*edge*${(width*.03).toFixed(5)};`)};
 material.customProgramCacheKey=()=>`petunya-flag-${width}-${length}`;
 const cloth=new THREE.Mesh(geometry,material);cloth.position.y=height-.12;cloth.name='animated-banner';cloth.userData.ownedTextures=[texture];group.add(cloth);group.userData.dynamicFlag=true;return group;
}
