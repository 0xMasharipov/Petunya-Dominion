// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import * as THREE from 'three';
import {PeopleBatch} from './people.ts';
import {buildingTransform} from '../../../../packages/simulation/src/planning.ts';
import type {PlayerView,BuildingState} from '../../../../packages/simulation/src/types.ts';
export function festivalSite(view:PlayerView,settlementId:string){return view.buildings.filter(b=>b.settlementId===settlementId&&b.nationId===view.nation.id&&!b.construction&&b.health>0&&b.enabled).sort((a,b)=>['bazaar_square','town_square','plaza','tavern','town_hall','marketplace'].indexOf(a.kind)-['bazaar_square','town_square','plaza','tavern','town_hall','marketplace'].indexOf(b.kind)).find(b=>['bazaar_square','town_square','plaza','tavern','town_hall','marketplace'].includes(b.kind))}
/** Saved festival state drives removable decorations and a bounded crowd; pause freezes the dance. */
export class FestivalLife {
 readonly group=new THREE.Group();private crowd=new PeopleBatch(64,false);private decor=new THREE.Group();private key='';private sites:{building:BuildingState;count:number}[]=[];
 constructor(){this.group.name='town-festivals';this.group.add(this.crowd.group,this.decor)}
 sync(view:PlayerView,ground:(x:number,z:number)=>number){
  this.sites=(view.world?.unrest??[]).filter(u=>(u.festivalUntil??0)>view.time).flatMap(u=>{const building=festivalSite(view,u.settlementId),population=view.buildings.filter(b=>b.settlementId===u.settlementId&&b.kind==='residence').reduce((n,b)=>n+b.residents,0);return building?[{building,count:Math.min(18,Math.max(6,Math.ceil(population*.3)))}]:[]}).slice(0,4);
  const key=this.sites.map(s=>s.building.id+':'+s.building.x+':'+s.building.y+':'+s.building.orientation+':'+s.building.footprint).join('|');if(key!==this.key){this.key=key;
   this.decor.traverse(n=>{if(n instanceof THREE.Mesh||n instanceof THREE.Line){n.geometry.dispose();for(const m of Array.isArray(n.material)?n.material:[n.material])m.dispose()}});this.decor.clear();
   for(const {building:b}of this.sites){const {width:w,depth:d}=buildingTransform(b),x=b.x+w/2,z=b.y+d/2+(b.kind==='bazaar_square'?0:d/2+.9),y=ground(x,z),yaw=b.orientation?Math.PI/2:0,offset=(px:number,pz:number)=>new THREE.Vector3(x+px*Math.cos(yaw)+pz*Math.sin(yaw),y,z-px*Math.sin(yaw)+pz*Math.cos(yaw));
    for(const px of [-2.4,2.4])for(const side of [-1,1]){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.022,.03,1.35,6),new THREE.MeshStandardMaterial({color:'#806348',roughness:1}));pole.position.copy(offset(px,side*.8));pole.position.y+=.675;this.decor.add(pole)}
    const colors=['#c5774c','#d9ba65','#6f9590'];for(const side of [-1,1]){
     const points=[];for(let i=0;i<=20;i++){const px=-2.4+i*.24,py=1.3-.2*(1-(px/2.4)**2);points.push(offset(px,side*.8).add(new THREE.Vector3(0,py,0)))}
     this.decor.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:'#74634d'})));
     for(let i=0;i<12;i++){const px=-2.2+i*.4,py=1.3-.2*(1-(px/2.4)**2),geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,.25,0,0,.13,-.23,0],3));geometry.computeVertexNormals();const pennant=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:colors[i%3],side:THREE.DoubleSide,roughness:1}));pennant.position.copy(offset(px,side*.8));pennant.position.y+=py;pennant.rotation.y=yaw;this.decor.add(pennant)}
    }
   }
  }this.group.userData.festivals=this.sites.length;
 }
 update(time:number,ground:(x:number,z:number)=>number){let count=0;
  for(const {building:b,count:people}of this.sites){const {width:w,depth:d}=buildingTransform(b),angleY=b.orientation?Math.PI/2:0,cx=b.x+w/2,cz=b.y+d/2+(b.kind==='bazaar_square'?0:d/2+.9);
   for(let i=0;i<people&&count<64;i++){const cluster=Math.floor(i/3),clusters=Math.ceil(people/3),angle=i%3*Math.PI*2/3+cluster*.4,px=Math.cos(angle)*.2,pz=Math.sin(angle)*.2,lx=(cluster-(clusters-1)/2)*.7+px,lz=Math.sin(cluster*1.7)*.35+pz,x=cx+lx*Math.cos(angleY)+lz*Math.sin(angleY),z=cz-lx*Math.sin(angleY)+lz*Math.cos(angleY),yaw=Math.atan2(-px,-pz)+angleY,dancing=i%3===0;this.crowd.person(count++,x,ground(x,z)+(dancing?Math.max(0,Math.sin(time*3+i))*.025:0),z,yaw,time,dancing,i,'#9c856c',dancing)}
  }this.crowd.begin(count);this.crowd.finish();this.group.userData.celebrants=count;
 }
}
