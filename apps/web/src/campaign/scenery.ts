import * as THREE from 'three';
import {isLand,MAP_WIDTH,MAP_HEIGHT,type Point} from '../../../../packages/content/src/maps.ts';
import {BUILDINGS} from '../../../../packages/content/src/index.ts';
import type {BuildingState} from '../../../../packages/simulation/src/types.ts';
import type {Landscape} from './environment';
import {NatureInstances,type NatureKind} from './nature.ts';
interface Prop extends Point{scale:number;turn:number}
/** Supplied Quaternius meshes, instanced by species/material; scenery never changes navigation. */
export class TerrainScenery {
 readonly group=new THREE.Group();private batches:{batch:NatureInstances;props:Prop[]}[]=[];
 constructor(private landscape:Landscape,high=true){
  const bins=new Map<NatureKind,Prop[]>();let seed=482119;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  let trees=0,rocks=0,cover=0;
  for(let i=0;i<(high?12000:6000);i++){
   const x=random()*MAP_WIDTH,y=random()*MAP_HEIGHT;if(!isLand(landscape.map,x,y))continue;
   const distance=landscape.distance(x,y),slope=landscape.profile.slope(x,y),wet=landscape.profile.wetness(x,y),chance=random();let kind:NatureKind,scale:number;
   if(distance>12&&wet>.36&&trees<(high?650:240)&&chance<.27&&!landscape.profile.centers.some(p=>Math.hypot(p.x-x,p.y-y)<26)){
    const species=random();kind=distance<22&&y>MAP_HEIGHT*.5?'palm':wet>.62?'willow':species<.3?'pine':species<.6?'birch':'oak';scale=3.2+random()*3.6;trees++;
   }else if(rocks<(high?230:95)&&(distance<10||slope>.26)&&chance<.63){kind=wet>.58?'moss_rock':'rock';scale=.35+random()*.9;rocks++}
   else if(cover<(high?1000:350)&&distance>8&&chance<.55){kind=chance<.14?'berry_bush':chance<.32?'plant':'grass';scale=kind==='berry_bush'?.5+random()*.4:.16+random()*.26;cover++}else continue;
   const list=bins.get(kind)??[];list.push({x,y,scale,turn:random()*Math.PI*2});bins.set(kind,list);
  }
  for(const [kind,props]of bins){const batch=new NatureInstances(kind,props.length,high&&['oak','birch','pine','willow','palm'].includes(kind));this.batches.push({batch,props});this.group.add(batch.group)}this.group.userData.natureKinds=[...bins.keys()];this.update([]);
 }
 update(buildings:BuildingState[]){
  const occupied=new Set<string>();for(const b of buildings){const size=BUILDINGS[b.kind].size,w=size[b.orientation?1:0],d=size[b.orientation?0:1];for(let y=b.y-2;y<=b.y+d+2;y++)for(let x=b.x-2;x<=b.x+w+2;x++)occupied.add(`${x},${y}`)}
  for(const {batch,props}of this.batches){for(const [i,p]of props.entries()){const radius=p.scale*.2,blocked=[[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius]].some(([dx,dy])=>occupied.has(`${Math.floor(p.x+dx)},${Math.floor(p.y+dy)}`));batch.place(i,p.x,this.landscape.surfaceHeight(p.x,p.y),p.y,p.scale,p.turn,blocked)}batch.finish(props.length)}
 }
}
