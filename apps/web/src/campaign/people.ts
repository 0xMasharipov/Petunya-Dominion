import {MILITARY_STYLES} from './militaryStyles.ts';
import * as THREE from 'three';
import {isLand,type Point} from '../../../../packages/content/src/maps.ts';
import {buildingTransform} from '../../../../packages/simulation/src/planning.ts';
import {isRoad} from '../../../../packages/simulation/src/roads.ts';
import type {PlayerView} from '../../../../packages/simulation/src/types.ts';

// Keep a standing adult comfortably below the smallest cottage lintel.
export const PERSON_SCALE=.19;
export const PERSON_VISUAL_REVISION='village-scale-r3';
interface Part {mesh:THREE.InstancedMesh;x:number;y:number;z:number;arm?:number;leg?:number}
/** One instanced draw per body part for the whole crowd, with shared geometry. */
export class PeopleBatch {
 readonly group=new THREE.Group();private parts:Part[]=[];private pose=new THREE.Object3D();private body=new THREE.Object3D();private matrix=new THREE.Matrix4();private color=new THREE.Color();
 constructor(readonly capacity:number,private soldiers:boolean,private role='militia'){
  const style=MILITARY_STYLES[role]??MILITARY_STYLES.militia;
  const add=(geometry:THREE.BufferGeometry,color:string,x:number,y:number,z:number,limb?:{arm?:number;leg?:number})=>{
   const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({color,flatShading:true,roughness:.92}),capacity);
   mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.count=0;mesh.castShadow=true;this.group.add(mesh);this.parts.push({mesh,x,y,z,...limb});return mesh;
  };
  add(new THREE.CylinderGeometry(.29,.36,.7,5),'#ffffff',0,1.05,0);
  add(new THREE.DodecahedronGeometry(.27,0),'#ffffff',0,1.72,0);
  add(new THREE.CylinderGeometry(soldiers?.28:.37,.3,soldiers?(style.hat==='shako'?.5:style.hat==='hood'?.38:.2):.13,soldiers?8:7),soldiers?(style.hat==='helmet'?'#a99262':style.hat==='hood'?'#3c6045':'#35434a'):'#c4a468',0,1.98,0);
  if(!soldiers)add(new THREE.ConeGeometry(.25,.25,6),'#c4a468',0,2.14,0);
  add(new THREE.BoxGeometry(.63,.08,.44),'#514233',0,.81,0);
  for(const side of [-1,1]){
   const arm=new THREE.BoxGeometry(.18,.56,.2);arm.translate(0,-.22,0);add(arm,'#ffffff',side*.4,1.36,0,{arm:side});
   const leg=new THREE.BoxGeometry(.21,.57,.24);leg.translate(0,-.26,0);add(leg,'#4d514d',side*.17,.72,0,{leg:side});
   add(new THREE.BoxGeometry(.23,.15,.36),'#45382f',side*.17,.13,.06,{leg:side});
  }
  if(soldiers){
   if(style.hat==='tricorn'){add(new THREE.ConeGeometry(.46,.16,3),'#413e34',0,2.04,0)}
   if(['kepi','cap','helmet','shako'].includes(style.hat))add(new THREE.BoxGeometry(.48,.045,.24),'#302f29',0,1.95,.21);
   if(style.plume){add(new THREE.ConeGeometry(.11,.48,5),'#e7d4ae',0,2.32,-.07);add(new THREE.BoxGeometry(.48,.42,.10),'#a99c7b',0,1.18,.25)}
   add(new THREE.BoxGeometry(.08,.63,.48),style.straps,-.15,1.16,0);if(style.weapon!=='tools')add(new THREE.BoxGeometry(.08,.63,.48),style.straps,.15,1.16,0);
   if(style.backpack){add(new THREE.BoxGeometry(.44,.5,.22),'#6c5743',0,1.22,-.33);add(new THREE.CylinderGeometry(.11,.11,.48,6),'#aaa38a',0,1.54,-.33)}
   if(['musket','rifle','carbine'].includes(style.weapon)){
    const length=style.weapon==='carbine'?.85:style.weapon==='rifle'?1.17:1.34;add(new THREE.BoxGeometry(.09,length,.11),'#765239',.49,1.15,.19);add(new THREE.CylinderGeometry(.035,.035,length*.53,6),'#adb5af',.49,1.15+length*.46,.19);
    if(role==='line_infantry')add(new THREE.ConeGeometry(.025,.34,4),'#cbd0bf',.49,2.23,.19);
   }else if(style.weapon==='sabre'){add(new THREE.BoxGeometry(.035,1.2,.075),'#d4d4bc',.52,1.28,.17);add(new THREE.BoxGeometry(.26,.045,.15),'#bca05e',.52,.81,.17)}
   else if(style.weapon==='tools'){add(new THREE.BoxGeometry(.5,.64,.045),'#72533b',0,1.03,.3);add(new THREE.BoxGeometry(.08,1.1,.07),'#8b6e47',.5,1.15,.12);add(new THREE.BoxGeometry(.35,.38,.055),'#9ca19a',.5,.62,.12);add(new THREE.BoxGeometry(.38,.3,.26),'#795c3d',-.49,.86,.11)}
   else add(new THREE.CylinderGeometry(.035,.035,1.5,5),'#a38f6a',.5,1.1,.18);
   this.group.userData.role=role;this.group.userData.equipment=[style.hat,style.weapon,...(style.backpack?['backpack']:[]),...(style.mounted?['horse']:[])];
  }else add(new THREE.BoxGeometry(.38,.52,.035),'#e2d0a3',0,.99,.28);
 }
 begin(count:number){for(const {mesh} of this.parts)mesh.count=Math.min(count,this.capacity)}
 person(index:number,x:number,y:number,z:number,yaw:number,time:number,moving:boolean,variant:number,uniform:string){
  if(index>=this.capacity)return;
  const stride=moving?Math.sin(time*7+variant)*.56:Math.sin(time*1.8+variant)*.025;
  this.body.position.set(x,y+(moving?Math.abs(Math.sin(time*7+variant))*.045*PERSON_SCALE:0),z);this.body.rotation.set(0,yaw,0);this.body.scale.setScalar(PERSON_SCALE*(.88+(variant%3)*.06));this.body.updateMatrix();
  for(let p=0;p<this.parts.length;p++){
   const part=this.parts[p];this.pose.position.set(part.x,part.y,part.z);this.pose.rotation.set(part.arm?-stride*part.arm:part.leg?stride*part.leg:0,0,0);this.pose.updateMatrix();this.matrix.multiplyMatrices(this.body.matrix,this.pose.matrix);part.mesh.setMatrixAt(index,this.matrix);
   if(p===0||part.arm){this.color.set(this.soldiers?(MILITARY_STYLES[this.role]?.coat??uniform):['#947958','#6b8a7a','#a8664c','#75869a','#c4ae77'][variant%5]);part.mesh.setColorAt(index,this.color)}
   if(p===1){this.color.set(['#d6a47b','#b77d57','#e2ba91','#916443'][variant%4]);part.mesh.setColorAt(index,this.color)}
  }
 }
 finish(){for(const {mesh} of this.parts){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}}
}

export interface VillagerRoute {id:string;points:Point[];variant:number}
/** Cosmetic residents use walkable tiles; roads are preferred and buildings/water are excluded. */
export function villagerRoutes(view:PlayerView,limit=72):VillagerRoute[]{
 const blocked=new Set<string>(),roads=new Set<string>(),tile=(p:Point)=>`${p.x},${p.y}`;
 for(const b of view.buildings){
  if(b.health<=0)continue;
  if(isRoad(b.kind)){if(!b.construction)roads.add(tile(b));continue}
  const d=buildingTransform(b);for(let y=b.y;y<b.y+d.depth;y++)for(let x=b.x;x<b.x+d.width;x++)blocked.add(`${x},${y}`);
 }
 const routes:VillagerRoute[]=[];
 const homes=view.buildings.filter(b=>b.nationId===view.nation.id&&b.kind==='residence'&&b.residents>0&&!b.construction&&b.health>0);
 // Round-robin homes so the visual budget covers every district fairly.
 for(let round=0;round<4&&routes.length<limit;round++)for(const home of homes){
  if(routes.length>=limit)break;if(round>=Math.ceil(home.residents/6))continue;
  const dims=buildingTransform(home),candidates:Point[]=[];
  for(let x=home.x-1;x<=home.x+dims.width;x++){candidates.push({x,y:home.y-1},{x,y:home.y+dims.depth})}
  for(let y=home.y;y<home.y+dims.depth;y++)candidates.push({x:home.x-1,y},{x:home.x+dims.width,y});
  const walkable=(p:Point)=>!blocked.has(tile(p))&&isLand(view.config.map,p.x+.5,p.y+.5);
  const available=candidates.filter(walkable).sort((a,b)=>Number(roads.has(tile(b)))-Number(roads.has(tile(a))));
  const start=available[round%Math.max(1,available.length)];if(!start)continue;
  const path=[start],seen=new Set([tile(start)]);let current=start;
  for(let step=0;step<28;step++){
   const next=[{x:current.x+1,y:current.y},{x:current.x,y:current.y+1},{x:current.x-1,y:current.y},{x:current.x,y:current.y-1}]
    .filter(p=>walkable(p)&&!seen.has(tile(p))&&Math.hypot(p.x-home.x,p.y-home.y)<18)
    .sort((a,b)=>Number(roads.has(tile(b)))-Number(roads.has(tile(a)))||((a.x*13+a.y*7+round)%11)-((b.x*13+b.y*7+round)%11));
   if(!next.length)break;current=next[0];path.push(current);seen.add(tile(current));
  }
  routes.push({id:`${home.id}:${round}`,points:path.map(p=>({x:p.x+.5,y:p.y+.5})),variant:routes.length});
 }
 return routes;
}
export function villagerPose(route:VillagerRoute,time:number){
 if(route.points.length===1)return {...route.points[0],yaw:0,moving:false};
 const length=route.points.length-1,travel=(time*.85+route.variant*3.7)%(length*2),progress=travel>length?length*2-travel:travel;
 const i=Math.min(length-1,Math.floor(progress)),a=route.points[i],b=route.points[i+1],fraction=progress-i,direction=travel>length?-1:1;
 return {x:a.x+(b.x-a.x)*fraction,y:a.y+(b.y-a.y)*fraction,yaw:Math.atan2((b.x-a.x)*direction,(b.y-a.y)*direction),moving:true};
}
