import * as THREE from 'three';
import {Assembly} from './kit.ts';
import {PeopleBatch} from './people.ts';
import {NatureInstances} from './nature.ts';
import {MILITARY_STYLES} from './militaryStyles.ts';
export class MilitaryRenderer {
 readonly group=new THREE.Group();private batches=new Map<string,{people:PeopleBatch;count:number}>();private horses=new NatureInstances('horse',640,true);private horseCount=0;private count=0;
 constructor(private limit=640){this.group.add(this.horses.group)}
 begin(){for(const batch of this.batches.values())batch.count=0;this.horseCount=0;this.count=0}
 company(kind:string,x:number,z:number,yaw:number,time:number,moving:boolean,color:string,ground:(x:number,z:number)=>number){
  const style=MILITARY_STYLES[kind];if(!style)return;let batch=this.batches.get(kind);if(!batch){batch={people:new PeopleBatch(this.limit,true,kind),count:0};this.batches.set(kind,batch);this.group.add(batch.people.group)}
  const columns=style.mounted?2:style.count===8?4:2,sin=Math.sin(yaw),cos=Math.cos(yaw),crew=['field_guns','siege_battery','armored_howitzer'].includes(kind);
  for(let i=0;i<style.count&&this.count<this.limit;i++){
   const localX=(i%columns-(columns-1)/2)*style.spacing+(crew?(i%2?1:-1)*.18:0),localZ=(Math.floor(i/columns)-.5)*style.spacing-(crew?.4:0),px=x+localX*cos+localZ*sin,pz=z-localX*sin+localZ*cos,height=ground(px,pz),phase=time*6+i;
   const seat=style.mounted?.32:0,bob=style.mounted&&moving?Math.sin(phase)*.02:0;
   if(style.mounted)this.horses.place(this.horseCount++,px,height+bob,pz,.5,yaw);
   batch.people.person(batch.count++,px,height+seat+bob,pz,yaw,time,moving&&!style.mounted,i,color);this.count++;
  }
 }
 finish(){for(const {people,count}of this.batches.values()){people.begin(count);people.finish()}this.horses.finish(this.horseCount)}
}
export function artilleryModel(kind:string,color:string){
 const a=new Assembly(),armored=kind==='armored_howitzer',siege=kind==='siege_battery',metal='#424b50',wood='#79583d',length=armored?1.9:siege?2.25:1.45;
 if(armored){a.box(0,.14,0,1.4,.35,1.8,metal);a.piece('cone',0,.49,0,1.18,.45,1.5,color);for(const side of [-1,1]){a.box(side*.69,.1,0,.24,.35,1.95,'#343a37');for(let i=0;i<4;i++)a.piece('cylinder',side*.72,.14,-.66+i*.44,.31,.09,.31,'#8a8f88',0,0,Math.PI/2)}}
 else{a.box(0,.24,0,.65,.22,1.25,wood);for(const side of [-1,1]){a.piece('torus',side*.5,.03,0,.82,.12,.82,wood,0,0,Math.PI/2);for(let i=0;i<6;i++){const angle=i*Math.PI/3,geo=new THREE.BoxGeometry(.055,.77,.055);geo.rotateX(angle);geo.translate(side*.5,.44,0);a.geometry(geo,wood)}}a.box(0,.23,-.63,.22,.13,.85,wood)}
 const tube=new THREE.CylinderGeometry(siege?.14:.1,siege?.2:.15,length,10);tube.rotateX(Math.PI/2);tube.translate(0,armored?.88:.65,.4);a.geometry(tube,metal);a.piece('torus',0,armored?.88:.65,.4+length/2,.24,.06,.24,metal,Math.PI/2);a.box(0,.42,-.35,.28,.18,.3,color);const group=a.finish();group.scale.setScalar(.32);group.userData.unitKind=kind;group.userData.artillery=true;group.userData.armored=armored;return group;
}
