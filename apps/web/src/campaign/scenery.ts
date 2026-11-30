import {spatialBins} from './spatialRendering.ts';
import {constructionMaterial,surfaceUVs} from './materials.ts';
import {mountains,mountainAt} from '../../../../packages/content/src/mountains.ts';
import * as THREE from 'three';
import {isLand,deposits,MAP_WIDTH,MAP_HEIGHT,type Point} from '../../../../packages/content/src/maps.ts';
import {BUILDINGS} from '../../../../packages/content/src/index.ts';
import type {BuildingState} from '../../../../packages/simulation/src/types.ts';
import type {Landscape} from './environment';
import {NatureInstances,type NatureKind} from './nature.ts';
interface Prop extends Point{scale:number;turn:number}
/** Supplied Quaternius meshes, instanced by species/material; scenery never changes navigation. */
export class TerrainScenery {
 readonly group=new THREE.Group();private batches:{batch:NatureInstances;props:Prop[]}[]=[];private seams:{mesh:THREE.InstancedMesh;props:Prop[]}[]=[];private pose=new THREE.Object3D();
 constructor(private landscape:Landscape,high=true){
  const bins=new Map<NatureKind,Prop[]>();let seed=482119;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  let trees=0,rocks=0,cover=0;
  for(let i=0;i<(high?60000:30000);i++){
   const x=random()*MAP_WIDTH,y=random()*MAP_HEIGHT;if(!isLand(landscape.map,x,y))continue;
   const distance=landscape.distance(x,y),slope=landscape.profile.slope(x,y),wet=landscape.profile.wetness(x,y),chance=random();let kind:NatureKind,scale:number;
   if(!mountainAt(landscape.map,{x,y},3)&&distance>12&&wet>.36&&trees<(high?2400:850)&&chance<.27&&!landscape.profile.centers.some(p=>Math.hypot(p.x-x,p.y-y)<26)){
    const species=random();kind=distance<22&&y>MAP_HEIGHT*.5?'palm':wet>.62?'willow':species<.3?'pine':species<.6?'birch':'oak';scale=3.2+random()*3.6;trees++;
   }else if(rocks<(high?1400:520)&&(distance<10||slope>.26)&&chance<.63){kind=wet>.58?'moss_rock':'rock';scale=.35+random()*.9;rocks++}
   else if(cover<(high?6000:1800)&&distance>8&&chance<.55){kind=chance<.14?'berry_bush':chance<.32?'plant':'grass';scale=kind==='berry_bush'?.5+random()*.4:.16+random()*.26;cover++}else continue;
   const list=bins.get(kind)??[];list.push({x,y,scale,turn:random()*Math.PI*2});bins.set(kind,list);
  }
  for(const m of mountains(landscape.map))for(let i=0;i<(high?70:28);i++){const a=random()*Math.PI*2,r=m.radius*(.45+random()*.85),p={x:m.x+Math.cos(a)*r,y:m.y+Math.sin(a)*r,scale:1.3+random()*2.8,turn:random()*Math.PI*2};const list=bins.get('rock')??[];list.push(p);bins.set('rock',list)}
  for(const [kind,all]of bins){let shared:{geometry:THREE.BufferGeometry;material:THREE.Material}[]|undefined;for(const props of spatialBins(all)){const batch=new NatureInstances(kind,props.length,high&&['oak','birch','pine','willow','palm'].includes(kind),shared);shared??=batch.meshes.map(mesh=>({geometry:mesh.geometry,material:mesh.material as THREE.Material}));this.batches.push({batch,props});this.group.add(batch.group)}}this.group.userData.natureKinds=[...bins.keys()];
  for(const [kind,color]of Object.entries({stone:'#a9aaa3',coal:'#3e4546',iron:'#a17656',gold:'#d2af55',gems:'#a083b0',copper:'#b4815b'})){
   const props:Prop[]=[];for(const d of deposits(landscape.map).filter(p=>p.kind===kind))for(let i=0;i<6;i++){const a=i*Math.PI/3+random(),r=1+random()*4;props.push({x:d.x+Math.cos(a)*r,y:d.y+Math.sin(a)*r,scale:.45+random()*.75,turn:random()*7})}
   if(!props.length)continue;for(const sector of spatialBins(props)){const indexed=new THREE.IcosahedronGeometry(1,0),geometry=indexed.index?indexed.toNonIndexed():indexed;surfaceUVs(geometry);const mesh=new THREE.InstancedMesh(geometry,constructionMaterial(color,'rock'),sector.length);mesh.receiveShadow=true;mesh.castShadow=high;mesh.frustumCulled=true;mesh.userData.deposit=kind;this.seams.push({mesh,props:sector});this.group.add(mesh);}
  }this.update([]);
 }
 update(buildings:BuildingState[]){
  const occupied=new Set<string>();for(const b of buildings){const size=BUILDINGS[b.kind].size,w=size[b.orientation?1:0],d=size[b.orientation?0:1];for(let y=b.y-2;y<=b.y+d+2;y++)for(let x=b.x-2;x<=b.x+w+2;x++)occupied.add(`${x},${y}`)}
  for(const {batch,props}of this.batches){for(const [i,p]of props.entries()){const radius=p.scale*.2,blocked=[[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius]].some(([dx,dy])=>occupied.has(`${Math.floor(p.x+dx)},${Math.floor(p.y+dy)}`));batch.place(i,p.x,this.landscape.surfaceHeight(p.x,p.y),p.y,p.scale,p.turn,blocked)}batch.finish(props.length)}
  for(const {mesh,props}of this.seams){for(const [i,p]of props.entries()){const hidden=occupied.has(`${Math.floor(p.x)},${Math.floor(p.y)}`);this.pose.position.set(p.x,this.landscape.surfaceHeight(p.x,p.y)+p.scale*.4,p.y);this.pose.rotation.set(.2,p.turn,.1);this.pose.scale.set(p.scale,hidden?0:p.scale*1.6,p.scale);this.pose.updateMatrix();mesh.setMatrixAt(i,this.pose.matrix)}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()}
 }
}
