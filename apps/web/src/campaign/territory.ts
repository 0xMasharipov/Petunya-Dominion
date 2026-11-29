import * as THREE from 'three';
import {isLand,type MapId} from '../../../../packages/content/src/maps.ts';
import type {Landscape} from './environment';
export interface Territory {id:string;nationId:string;name:string;x:number;y:number;claimRadius:number}
/** Public claim outlines contain no inventory, population, construction or hidden entities. */
export function territoryModel(claim:Territory,color:string,map:MapId,landscape:Pick<Landscape,'height'>){
 const group=new THREE.Group(),verts:number[]=[],lines:number[]=[],r=claim.claimRadius;
 for(let y=Math.floor(claim.y-r);y<claim.y+r;y+=4)for(let x=Math.floor(claim.x-r);x<claim.x+r;x+=4){if(Math.hypot(x+2-claim.x,y+2-claim.y)>r||![[0,0],[4,0],[0,4],[4,4]].every(([dx,dy])=>isLand(map,x+dx,y+dy)))continue;for(const [dx,dy]of [[0,0],[0,4],[4,0],[4,0],[0,4],[4,4]])verts.push(x+dx,landscape.height(x+dx,y+dy)+.1,y+dy)}
 for(let i=0;i<256;i++){const a=i/256*Math.PI*2,b=(i+1)/256*Math.PI*2,points=[{x:claim.x+Math.cos(a)*r,y:claim.y+Math.sin(a)*r},{x:claim.x+Math.cos(b)*r,y:claim.y+Math.sin(b)*r}];if(points.every(p=>isLand(map,p.x,p.y)))for(const p of points)lines.push(p.x,landscape.height(p.x,p.y)+.2,p.y)}
 const fill=new THREE.BufferGeometry();fill.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));group.add(new THREE.Mesh(fill,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.075,depthWrite:false})));
 const border=new THREE.BufferGeometry();border.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));group.add(new THREE.LineSegments(border,new THREE.LineBasicMaterial({color,transparent:true,opacity:.88,depthWrite:false})));
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=72;const ctx=canvas.getContext('2d')!;ctx.fillStyle='rgba(18,43,49,.85)';ctx.beginPath();ctx.roundRect(0,0,512,72,10);ctx.fill();ctx.fillStyle=color;ctx.fillRect(0,0,8,72);ctx.fillStyle='#f1e0bc';ctx.font='500 28px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(claim.name,260,37,470);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;const label=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));label.scale.set(19,2.67,1);label.position.set(claim.x,landscape.height(claim.x,claim.y)+3,claim.y+r*.7);label.userData.ownedTextures=[texture];group.add(label);return group;
}
