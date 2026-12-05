import {ADULT_HEIGHT} from './visualScale.ts';
import {MILITARY_STYLES} from './militaryStyles.ts';
import * as THREE from 'three';
import {isLand,type Point} from '../../../../packages/content/src/maps.ts';
import {campaignLakes,lakeAt} from '../../../../packages/content/src/lakes.ts';
import {BUILDINGS} from '../../../../packages/content/src/index.ts';
import {buildingTransform} from '../../../../packages/simulation/src/planning.ts';
import {isRoad} from '../../../../packages/simulation/src/roads.ts';
import type {PlayerView} from '../../../../packages/simulation/src/types.ts';

// Keep a standing adult comfortably below the smallest cottage lintel.
export const PERSON_SCALE=ADULT_HEIGHT/2.3;
export const PERSON_VISUAL_REVISION='village-scale-r4';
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
 person(index:number,x:number,y:number,z:number,yaw:number,time:number,moving:boolean,variant:number,uniform:string,celebrating=false){
  if(index>=this.capacity)return;
  const stride=moving?Math.sin(time*7+variant)*.56:Math.sin(time*1.8+variant)*.025;
  this.body.position.set(x,y+(moving?Math.abs(Math.sin(time*7+variant))*.045*PERSON_SCALE:0),z);this.body.rotation.set(0,yaw,0);this.body.scale.setScalar(PERSON_SCALE*(.88+(variant%3)*.06));this.body.updateMatrix();
  for(let p=0;p<this.parts.length;p++){
   const part=this.parts[p];this.pose.position.set(part.x,part.y,part.z);this.pose.rotation.set(part.arm?-stride*part.arm:part.leg?stride*part.leg:0,0,celebrating&&part.arm?-part.arm*(1.1+.2*Math.sin(time*3+variant)):0);this.pose.updateMatrix();this.matrix.multiplyMatrices(this.body.matrix,this.pose.matrix);part.mesh.setMatrixAt(index,this.matrix);
   if(p===0||part.arm){this.color.set(this.soldiers?(MILITARY_STYLES[this.role]?.coat??uniform):['#947958','#6b8a7a','#a8664c','#75869a','#c4ae77'][variant%5]);part.mesh.setColorAt(index,this.color)}
   if(p===1){this.color.set(['#d6a47b','#b77d57','#e2ba91','#916443'][variant%4]);part.mesh.setColorAt(index,this.color)}
  }
 }
 finish(){for(const {mesh} of this.parts){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}}
}

export interface VillagerRoute {id:string;points:Point[];variant:number;purpose?:'shopping'|'work'|'social'|'stroll'|'play';destinationId?:string;pause?:number}
/** Cosmetic errands use reachable roads and open market aisles; they never change simulation residents. */
export function villagerRoutes(view:PlayerView,limit=96):VillagerRoute[]{
 const blocked=new Set<string>(),roads=new Set<string>(),tile=(p:Point)=>`${p.x},${p.y}`,lakes=campaignLakes(view.config);
 const live=view.buildings.filter(b=>b.health>0),around=(b:typeof live[number])=>{const d=buildingTransform(b),points:Point[]=[];
  if(b.kind==='bazaar_square'&&!b.construction){if(b.orientation){for(let y=b.y+1;y<b.y+d.depth-1;y++)points.push({x:b.x+Math.floor(d.width/2)-1,y},{x:b.x+Math.floor(d.width/2),y})}else for(let x=b.x+1;x<b.x+d.width-1;x++)points.push({x,y:b.y+Math.floor(d.depth/2)-1},{x,y:b.y+Math.floor(d.depth/2)});return points}
  for(let x=b.x-1;x<=b.x+d.width;x++)points.push({x,y:b.y-1},{x,y:b.y+d.depth});
  for(let y=b.y;y<b.y+d.depth;y++)points.push({x:b.x-1,y},{x:b.x+d.width,y});return points;
 };
 for(const b of live){
  if(isRoad(b.kind)){if(!b.construction)roads.add(tile(b));continue}
  const d=buildingTransform(b);for(let y=b.y;y<b.y+d.depth;y++)for(let x=b.x;x<b.x+d.width;x++){
   const aisle=b.kind==='bazaar_square'&&!b.construction&&(b.orientation?(x-b.x===Math.floor(d.width/2)-1||x-b.x===Math.floor(d.width/2)):(y-b.y===Math.floor(d.depth/2)-1||y-b.y===Math.floor(d.depth/2)));
   if(!aisle)blocked.add(`${x},${y}`);
  }
 }
 const walkable=(p:Point)=>!blocked.has(tile(p))&&isLand(view.config.map,p.x+.5,p.y+.5)&&!lakeAt(lakes,{x:p.x+.5,y:p.y+.5},.2);
 const routes:VillagerRoute[]=[],homes=live.filter(b=>b.nationId===view.nation.id&&b.kind==='residence'&&b.residents>0&&!b.construction);
 const services=live.filter(b=>b.nationId===view.nation.id&&b.kind!=='residence'&&!isRoad(b.kind)&&!b.construction&&b.enabled);
 for(let round=0;round<6&&routes.length<limit;round++)for(const home of homes){
  if(routes.length>=limit)break;if(round>=Math.ceil(home.residents/3))continue;
  const starts=around(home).filter(walkable).sort((a,b)=>Number(roads.has(tile(b)))-Number(roads.has(tile(a)))),start=starts[round%Math.max(1,starts.length)];if(!start)continue;
  const purpose:VillagerRoute['purpose']=routes.length%6>=4?'play':round%3===0?'shopping':round%3===1?'work':'social';
  const preferred=(kind:string)=>purpose==='play'?['garden','town_square','plaza','school','bazaar_square','well'].includes(kind):purpose==='shopping'?['bazaar_square','marketplace','general_store'].includes(kind):purpose==='work'?BUILDINGS[kind]?.category==='production'||['warehouse','trading_harbor'].includes(kind):['tavern','well','garden','town_square','plaza','chapel','small_church','church'].includes(kind);
  const targets=services.filter(b=>b.settlementId===home.settlementId&&Math.hypot(b.x-home.x,b.y-home.y)<42).sort((a,b)=>Number(preferred(b.kind))-Number(preferred(a.kind))||Math.hypot(a.x-home.x,a.y-home.y)-Math.hypot(b.x-home.x,b.y-home.y));
  const destination=targets.length?targets[(Math.abs(home.x*7+home.y*3)+homes.indexOf(home)+round)%Math.min(3,targets.length)]:undefined,goals=new Set(destination?around(destination).filter(walkable).map(tile):[]);
  let path:Point[]=[];
  if(goals.size){
   const queue=[start],parents=new Map<string,Point|null>([[tile(start),null]]);let end:Point|undefined;
   for(let at=0;at<queue.length&&at<1800;at++){
    const p=queue[at];if(goals.has(tile(p))){end=p;break}
    const next=[{x:p.x+1,y:p.y},{x:p.x,y:p.y+1},{x:p.x-1,y:p.y},{x:p.x,y:p.y-1}].sort((a,b)=>Number(roads.has(tile(b)))-Number(roads.has(tile(a))));
    for(const q of next)if(!parents.has(tile(q))&&Math.hypot(q.x-home.x,q.y-home.y)<45&&walkable(q)){parents.set(tile(q),p);queue.push(q)}
   }
   if(end){for(let p:Point|null=end;p;p=parents.get(tile(p))??null)path.push(p);path.reverse()}
  }
  if(!path.length){path=[start];const seen=new Set([tile(start)]);for(let i=0;i<12;i++){const p=path.at(-1)!,next=[{x:p.x+1,y:p.y},{x:p.x,y:p.y+1},{x:p.x-1,y:p.y},{x:p.x,y:p.y-1}].filter(q=>!seen.has(tile(q))&&walkable(q)).sort((a,b)=>Number(roads.has(tile(b)))-Number(roads.has(tile(a))))[0];if(!next)break;path.push(next);seen.add(tile(next))}}
  routes.push({id:`${home.id}:${round}`,points:path.map(p=>({x:p.x+.5,y:p.y+.5})),variant:routes.length,purpose:path.length>1&&goals.has(tile(path.at(-1)!))?purpose:'stroll',destinationId:destination?.id,pause:6+round*2});
 }
 return routes;
}
export function villagerPose(route:VillagerRoute,time:number){
 if(route.points.length===1)return {...route.points[0],yaw:0,moving:false};
 const length=route.points.length-1,travelTime=length/.35,pause=route.pause??0,phase=(time+route.variant*3.7)%(travelTime*2+pause*2);
 const outbound=phase<travelTime+pause,moving=phase<travelTime||(phase>=travelTime+pause&&phase<travelTime*2+pause);
 const progress=phase<travelTime?phase*.35:phase<travelTime+pause?length:phase<travelTime*2+pause?length-(phase-travelTime-pause)*.35:0;
 const i=Math.min(length-1,Math.floor(progress)),a=route.points[i],b=route.points[i+1],fraction=progress-i,direction=outbound?1:-1;
 return {x:a.x+(b.x-a.x)*fraction,y:a.y+(b.y-a.y)*fraction,yaw:Math.atan2((b.x-a.x)*direction,(b.y-a.y)*direction),moving};
}
