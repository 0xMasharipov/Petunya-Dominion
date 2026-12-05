// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import * as THREE from 'three';
import {CitizenCrowd} from './CitizenCrowd.ts';
import {FestivalBand,fitFestivalProp} from './FestivalBand.ts';
import {festivalParadeRoute} from './festivalRoute.ts';
import type {VillagerRoute} from './people.ts';
import type {ModelLibrary} from './models.ts';
import {releaseModel} from './resources.ts';
import {buildingTransform} from '../../../../packages/simulation/src/planning.ts';
import type {PlayerView,BuildingState} from '../../../../packages/simulation/src/types.ts';
export function festivalSite(view:PlayerView,settlementId:string){return view.buildings.filter(b=>b.settlementId===settlementId&&b.nationId===view.nation.id&&!b.construction&&b.health>0&&b.enabled).sort((a,b)=>['bazaar_square','town_square','plaza','tavern','town_hall','marketplace'].indexOf(a.kind)-['bazaar_square','town_square','plaza','tavern','town_hall','marketplace'].indexOf(b.kind)).find(b=>['bazaar_square','town_square','plaza','tavern','town_hall','marketplace'].includes(b.kind))}
/** Saved festival state drives removable decorations and a bounded crowd; pause freezes the dance. */
export class FestivalLife {
 readonly group=new THREE.Group();private crowd=new CitizenCrowd(64);private band=new FestivalBand();private arch:THREE.Group|null=null;private pending=false;private disposed=false;private routes:VillagerRoute[]=[];private decor=new THREE.Group();private key='';private sites:{building:BuildingState;count:number}[]=[];private lastSync?:{view:PlayerView;ground:(x:number,z:number)=>number;routes:VillagerRoute[]};
 constructor(){this.group.name='town-festivals';this.group.add(this.crowd.group,this.decor,this.band.group)}
 async populate(models:ModelLibrary){
  if(this.pending||this.arch||this.disposed||!this.sites.length)return;this.pending=true;
  try{await Promise.all([this.crowd.populate(models),this.band.populate(models)]);const arch=await models.festivalPart('festival-arch');if(this.disposed){if(arch)releaseModel(arch);return}this.arch=arch;this.key='';if(this.lastSync)this.sync(this.lastSync.view,this.lastSync.ground,this.lastSync.routes);}finally{this.pending=false}
 }
 sync(view:PlayerView,ground:(x:number,z:number)=>number,townRoutes:VillagerRoute[]=[]){
  this.lastSync={view,ground,routes:townRoutes};
  this.sites=(view.world?.unrest??[]).filter(u=>(u.festivalUntil??0)>view.time).flatMap(u=>{const building=festivalSite(view,u.settlementId),population=view.buildings.filter(b=>b.settlementId===u.settlementId&&b.kind==='residence').reduce((n,b)=>n+b.residents,0);return building?[{building,count:Math.min(18,Math.max(6,Math.ceil(population*.3)))}]:[]}).slice(0,4);
  const key=this.sites.map(s=>s.building.id+':'+s.building.x+':'+s.building.y+':'+s.building.orientation+':'+s.building.footprint).join('|')+':'+view.buildings.filter(b=>b.health>0).map(b=>`${b.id}:${b.kind}:${b.x}:${b.y}:${b.orientation}:${b.footprint}:${!!b.construction}`).join(',');if(key!==this.key){this.key=key;
   releaseModel(this.decor);this.decor.clear();this.routes=this.sites.map(site=>festivalParadeRoute(view,site.building,townRoutes));
   for(const {building:b}of this.sites){const {width:w,depth:d}=buildingTransform(b),x=b.x+w/2,z=b.y+d/2+(b.kind==='bazaar_square'?0:d/2+.9),y=ground(x,z),yaw=b.orientation?Math.PI/2:0,offset=(px:number,pz:number)=>new THREE.Vector3(x+px*Math.cos(yaw)+pz*Math.sin(yaw),y,z-px*Math.sin(yaw)+pz*Math.cos(yaw));
    const mesh=(geometry:THREE.BufferGeometry,color:string,px:number,py:number,pz:number)=>{const part=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.9}));part.position.copy(offset(px,pz));part.position.y=ground(part.position.x,part.position.z)+py;part.rotation.y=yaw;part.castShadow=part.receiveShadow=true;this.decor.add(part);return part};
    if(this.arch){const arch=fitFestivalProp(this.arch.clone(true),1.8,1.05,.65);arch.name='festival-garland-arch';arch.position.copy(offset(-2.1,-1.4));arch.position.y=ground(arch.position.x,arch.position.z)+.52;arch.rotation.y=yaw;this.decor.add(arch)}
    for(const side of [-1,1]){
     mesh(new THREE.BoxGeometry(1.25,.07,.32),'#826447',side*1.6,.25,1.25);for(const foot of [-.45,.45])mesh(new THREE.BoxGeometry(.07,.24,.24),'#6e5036',side*1.6+foot,.12,1.25);
     for(const px of [-2.5,0,2.5]){mesh(new THREE.CylinderGeometry(.025,.035,1.1,8),'#6e5036',px,.55,side*1.2);const lantern=mesh(new THREE.BoxGeometry(.12,.18,.12),'#b88943',px,1.04,side*1.2);(lantern.material as THREE.MeshStandardMaterial).emissive.set('#ffd58a');(lantern.material as THREE.MeshStandardMaterial).emissiveIntensity=.55;lantern.name='festival-lantern'}
     for(const px of [-2.8,2.8]){mesh(new THREE.CylinderGeometry(.13,.10,.18,8),'#ac714e',px,.09,side*1.5);for(let flower=0;flower<5;flower++){const a=flower*Math.PI*2/5;mesh(new THREE.IcosahedronGeometry(.07,0),flower%2?'#d4b85f':'#b65e48',px+Math.cos(a)*.08,.22,side*1.5+Math.sin(a)*.08)}}
    }
    for(const px of [-2.4,2.4])for(const side of [-1,1]){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.022,.03,1.35,6),new THREE.MeshStandardMaterial({color:'#806348',roughness:1}));pole.position.copy(offset(px,side*.8));pole.position.y+=.675;this.decor.add(pole)}
    const colors=['#c5774c','#d9ba65','#6f9590'];for(const side of [-1,1]){
     const points=[];for(let i=0;i<=20;i++){const px=-2.4+i*.24,py=1.3-.2*(1-(px/2.4)**2);points.push(offset(px,side*.8).add(new THREE.Vector3(0,py,0)))}
     this.decor.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:'#74634d'})));
     for(let i=0;i<12;i++){const px=-2.2+i*.4,py=1.3-.2*(1-(px/2.4)**2),geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,.25,0,0,.13,-.23,0],3));geometry.computeVertexNormals();const pennant=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:colors[i%3],side:THREE.DoubleSide,roughness:1}));pennant.position.copy(offset(px,side*.8));pennant.position.y+=py;pennant.rotation.y=yaw;this.decor.add(pennant)}
    }
   }
  }this.group.userData.festivals=this.sites.length;
 }
 update(time:number,ground:(x:number,z:number)=>number,dt=0,running=true){let count=0;
  for(const {building:b,count:people}of this.sites){const {width:w,depth:d}=buildingTransform(b),angleY=b.orientation?Math.PI/2:0,cx=b.x+w/2,cz=b.y+d/2+(b.kind==='bazaar_square'?0:d/2+.9);
   for(let i=0;i<people&&count<64;i++){const cluster=Math.floor(i/3),clusters=Math.ceil(people/3),angle=i%3*Math.PI*2/3+cluster*.4,px=Math.cos(angle)*.2,pz=Math.sin(angle)*.2,lx=(cluster-(clusters-1)/2)*.7+px,lz=Math.sin(cluster*1.7)*.35+pz,x=cx+lx*Math.cos(angleY)+lz*Math.sin(angleY),z=cz-lx*Math.sin(angleY)+lz*Math.cos(angleY),yaw=Math.atan2(-px,-pz)+angleY,dancing=i%3===0;this.crowd.place(count++,x,ground(x,z),z,yaw,time,dt,false,running,dancing)}
  }this.crowd.finish(count);this.band.update(this.routes,time,dt,running,ground);this.group.userData.celebrants=this.crowd.group.userData.people??0;this.group.userData.musicians=this.band.group.userData.musicians??0;
 }
 dispose(){this.disposed=true;this.crowd.dispose();this.band.dispose();releaseModel(this.decor);this.decor.clear()}
}
