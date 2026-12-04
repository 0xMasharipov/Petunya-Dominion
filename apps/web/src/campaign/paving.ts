import * as THREE from 'three';
import type {CivicPaving} from '../../../../packages/content/src/paving.ts';
import {snowCapped} from './materials.ts';
export type GroundKind='earth'|'cobble'|'gravel'|'soil'|'shore';
const GROUND_TONES:Record<GroundKind,{base:[number,number,number];speck:[number,number,number];grout?:[number,number,number]}>={
 earth:{base:[132,112,82],speck:[104,88,62]},cobble:{base:[142,137,124],speck:[118,113,102],grout:[84,78,66]},gravel:{base:[126,119,107],speck:[92,86,76]},soil:{base:[104,80,56],speck:[78,58,40]},shore:{base:[172,140,92],speck:[128,102,66]},
};
/** Housing stands on trodden earth, farms on tilled soil, workshops on gravel and public buildings on worn cobbles. */
export function groundKind(kind:string,category:string,crop=false):GroundKind{
 if(crop||['sheep_farm','cattle_farm','garden'].includes(kind))return 'soil';
 if(kind==='residence'||['lumber_camp','forester','hunting_lodge','fishing_hut'].includes(kind))return 'earth';
 return category==='production'||category==='military'?'gravel':'cobble';
}
const groundTextures=new Map<string,THREE.Texture>();
const cell=(x:number,y:number,seed:number)=>{const v=Math.sin(x*127.1+y*311.7+seed*74.7)*43758.5453;return v-Math.floor(v)};
function smooth(x:number,y:number,seed:number){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return (cell(ix,iy,seed)*(1-u)+cell(ix+1,iy,seed)*u)*(1-v)+(cell(ix,iy+1,seed)*(1-u)+cell(ix+1,iy+1,seed)*u)*v}
/** The patch is painted once per ground type, variant and proportion: worn in the middle, ragged and fading at the rim so it reads as used ground and never as a slab. */
function groundTexture(kind:GroundKind,variant:number,aspect:number){
 if(typeof document==='undefined')return null;const key=`${kind}:${variant}:${aspect.toFixed(1)}`;let texture=groundTextures.get(key);if(texture)return texture;
 const size=192,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const context=canvas.getContext('2d')!,image=context.createImageData(size,size),tone=GROUND_TONES[kind],seed=variant*17+kind.length;
 // The mask follows the footprint's proportions, so a long hall and a square well both keep an even margin.
 const sx=Math.max(1,aspect),sy=Math.max(1,1/aspect),stones=kind==='cobble'?15:0;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size*2-1,v=y/size*2-1,px=u*sx,py=v*sy,ex=Math.max(0,Math.abs(px)-(sx-1)),ey=Math.max(0,Math.abs(py)-(sy-1));
  const rim=Math.pow(Math.pow(ex,3.2)+Math.pow(ey,3.2),1/3.2)+(smooth(x/17,y/17,seed)-.5)*.34+(smooth(x/6,y/6,seed+3)-.5)*.14;
  let alpha=Math.max(0,Math.min(1,(1-rim)/.3));alpha=alpha*alpha*(3-2*alpha);
  const wear=.82+.3*smooth(x/23,y/23,seed+5),grain=cell(x,y,seed)<.1?1:0;let r=tone.base[0],g=tone.base[1],b=tone.base[2];
  if(grain){r=tone.speck[0];g=tone.speck[1];b=tone.speck[2]}
  if(stones){
   // Each cobble takes its own shade; the gaps between neighbours become the grout.
   const gx=x/size*stones*sx,gy=y/size*stones*sy,cx=Math.floor(gx),cy=Math.floor(gy);let first=9,second=9,shade=0;
   for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){const qx=cx+ox+.15+.7*cell(cx+ox,cy+oy,seed+9),qy=cy+oy+.15+.7*cell(cx+ox,cy+oy,seed+11),distance=Math.hypot(gx-qx,gy-qy);if(distance<first){second=first;first=distance;shade=cell(cx+ox,cy+oy,seed+13)}else if(distance<second)second=distance}
   const lift=.86+.26*shade;r=tone.base[0]*lift;g=tone.base[1]*lift;b=tone.base[2]*lift;
   if(second-first<.11){r=tone.grout![0];g=tone.grout![1];b=tone.grout![2]}
   // Towards the rim the paving breaks up into single stones set in the turf.
   if(alpha<.75&&cell(cx,cy,seed+21)>alpha*1.25)alpha=0;
  }
  if(kind==='soil'){const furrow=.86+.14*Math.sin(py*34+smooth(x/30,y/30,seed)*2);r*=furrow;g*=furrow;b*=furrow}
  const i=(y*size+x)*4;image.data[i]=Math.min(255,r*wear);image.data[i+1]=Math.min(255,g*wear);image.data[i+2]=Math.min(255,b*wear);image.data[i+3]=Math.round(alpha*255);
 }
 context.putImageData(image,0,0);texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;texture.name='ground-'+key;groundTextures.set(key,texture);return texture;
}
const groundMaterials=new Map<THREE.Texture,THREE.Material>(),groundGeometries=new Map<string,THREE.BufferGeometry>();
/** Worn ground under a building: it follows the footprint and turns with it, spills a little past the walls and fades into the turf. */
export function buildingGround(kind:GroundKind,width:number,depth:number,seed=0){
 const texture=groundTexture(kind,Math.abs(Math.round(seed))%4,width/depth),margin=kind==='soil'?.5:.9;
 let material=texture?groundMaterials.get(texture):undefined;
 if(!material){material=snowCapped(new THREE.MeshStandardMaterial({map:texture,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),.9);if(texture)groundMaterials.set(texture,material)}
 const shape=`${width}:${depth}:${margin}`;let geometry=groundGeometries.get(shape);if(!geometry){geometry=new THREE.PlaneGeometry(width+margin*2,depth+margin*2);geometry.rotateX(-Math.PI/2);groundGeometries.set(shape,geometry)}
 // Geometry and material are shared by every building of the same shape and ground, so removing one building must not release them.
 const mesh=new THREE.Mesh(geometry,material);mesh.position.y=-.045;mesh.renderOrder=1;mesh.receiveShadow=true;mesh.name='building-ground';mesh.userData.ground=kind;mesh.userData.sharedResource=true;return mesh;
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
