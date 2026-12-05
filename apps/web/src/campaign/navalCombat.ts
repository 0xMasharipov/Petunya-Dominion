import * as THREE from 'three';
import type {Shot} from '../../../../packages/simulation/src/world-types.ts';
import type {Point} from '../../../../packages/content/src/maps.ts';
import {SEA_LEVEL} from './environment.ts';
import {pirateGunSites,PIRATE_GUNS} from '../../../../packages/simulation/src/world-types.ts';
import {constructionMaterial,surfaceUVs} from './materials.ts';
/** The supplied pirate ship lies along its X axis with the bowsprit at -X; units sail towards +Z. */
export const PIRATE_SHIP_LENGTH=10.5;
export function fitImportedPirateShip(model:THREE.Group){
 let bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
 if(size.x>size.z){model.rotation.y+=Math.PI/2;bounds=new THREE.Box3().setFromObject(model);size=bounds.getSize(new THREE.Vector3())}
 const center=bounds.getCenter(new THREE.Vector3());model.position.set(-center.x,-bounds.min.y,-center.z);
 const ship=new THREE.Group();ship.name='imported-pirate-ship';ship.add(model);const scale=PIRATE_SHIP_LENGTH/Math.max(.01,size.z);ship.scale.setScalar(scale);
 // The hull sits in the water rather than on it.
 ship.position.y=-size.y*scale*.1;ship.userData.importedMeshy=true;return ship;
}
interface Effect {age:number;life:number;step(t:number):void;objects:THREE.Object3D[]}
const BALL=new THREE.SphereGeometry(.2,8,6),PUFF=new THREE.IcosahedronGeometry(1,1),COLUMN=new THREE.ConeGeometry(.55,2.6,8),RING=new THREE.RingGeometry(.7,1,20);
for(const geometry of [BALL,PUFF,COLUMN,RING])geometry.userData.shared=true;
/** Cannon fire drawn from the rounds the simulation reports: a flash and powder smoke at the muzzle, a ball in flight, then a splash or a burst. */
export class ShotEffects {
 readonly group=new THREE.Group();private effects:Effect[]=[];private seen=new Set<string>();
 constructor(){this.group.name='shot-effects'}
 private mesh(geometry:THREE.BufferGeometry,color:string,opacity=1,emissive?:string){
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:1,transparent:opacity<1||geometry!==BALL,opacity,depthWrite:geometry===BALL,...(emissive?{emissive,emissiveIntensity:2.2}:{}),side:geometry===RING?THREE.DoubleSide:THREE.FrontSide}));
  mesh.userData.keepGeometry=true;this.group.add(mesh);return mesh;
 }
 /** Starts effects for rounds not seen before. Heights come from the caller, which knows the terrain and the sea. */
 sync(shots:Shot[],surface:(p:Point)=>number|null){
  const current=new Set(shots.map(shot=>shot.id));for(const id of this.seen)if(!current.has(id))this.seen.delete(id);
  for(const shot of shots){
   if(this.seen.has(shot.id))continue;this.seen.add(shot.id);if(this.effects.length>70)continue;
   const groundFrom=surface(shot),groundTo=surface({x:shot.tx,y:shot.ty});
   const from=new THREE.Vector3(shot.x,groundFrom===null?SEA_LEVEL+1.5:groundFrom+(shot.by==='land'?.7:1.7),shot.y),to=new THREE.Vector3(shot.tx,groundTo===null?SEA_LEVEL+.5:groundTo+.6,shot.ty);
   const reach=from.distanceTo(to),musket=shot.by==='land'&&reach<9,flight=musket?.12:THREE.MathUtils.clamp(reach/42,.4,1.15),rise=musket?0:reach*.16,scale=musket?.35:1;
   const direction=to.clone().sub(from).setY(0).normalize(),muzzle=from.clone().addScaledVector(direction,musket?.4:1.6);
   const flash=this.mesh(PUFF,'#ffd27a',.95,'#ff8a2a'),ball=this.mesh(BALL,'#1d1c1b'),smoke=[0,1,2].map(()=>this.mesh(PUFF,'#d9d6cf',.7));
   const drift=smoke.map((_,i)=>new THREE.Vector3((Math.sin(i*2.4+shot.x)*.5),.5+i*.35,(Math.cos(i*1.7+shot.y)*.5)));
   ball.visible=!musket;
   this.effects.push({age:0,life:flight+1.5,objects:[flash,ball,...smoke],step:t=>{
    const fly=Math.min(1,t/flight);ball.position.lerpVectors(muzzle,to,fly);ball.position.y+=Math.sin(fly*Math.PI)*rise;ball.visible=!musket&&fly<1;
    const burn=t/.14;flash.visible=burn<1;flash.position.copy(muzzle);flash.scale.setScalar((.35+burn*.9)*scale);
    for(const [i,cloud]of smoke.entries()){const age=Math.min(1,t/1.5);cloud.position.copy(muzzle).addScaledVector(direction,age*(1.1+i*.5)*scale).addScaledVector(drift[i],age*scale);cloud.scale.setScalar((.3+age*(.9+i*.25))*scale);(cloud.material as THREE.MeshStandardMaterial).opacity=.7*(1-age)}
   }});
   if(musket)continue;
   // Rounds that fall in the sea throw up a column of water; those that strike land or a deck burst in fire and dust.
   const water=groundTo===null,impact=water?[this.mesh(COLUMN,'#eef6f5',.85),this.mesh(RING,'#f3f8f6',.8)]:[this.mesh(PUFF,'#ffb45c',.9,'#ff6a1f'),this.mesh(PUFF,'#6f675c',.75)];
   for(const part of impact)part.visible=false;if(water)impact[1].rotation.x=-Math.PI/2;
   this.effects.push({age:-flight,life:1,objects:impact,step:t=>{
    if(t<0)return;const age=Math.min(1,t/1);for(const part of impact)part.visible=true;
    if(water){impact[0].position.set(to.x,SEA_LEVEL+1.1*Math.sin(Math.min(1,age*1.6)*Math.PI/2),to.z);impact[0].scale.set(1+age*.5,Math.max(.05,Math.sin(Math.min(1,age*1.25)*Math.PI)),1+age*.5);(impact[0].material as THREE.MeshStandardMaterial).opacity=.85*(1-age);impact[1].position.set(to.x,SEA_LEVEL+.08,to.z);impact[1].scale.setScalar(.6+age*3);(impact[1].material as THREE.MeshStandardMaterial).opacity=.8*(1-age)}
    else{impact[0].position.copy(to);impact[0].scale.setScalar(.4+age*1.3);impact[0].visible=age<.3;impact[1].position.set(to.x,to.y+age*1.6,to.z);impact[1].scale.setScalar(.5+age*1.7);(impact[1].material as THREE.MeshStandardMaterial).opacity=.75*(1-age)}
   }});
  }
 }
 update(dt:number){
  for(const effect of this.effects){effect.age+=dt;effect.step(effect.age)}
  this.effects=this.effects.filter(effect=>{if(effect.age<effect.life)return true;for(const object of effect.objects){object.removeFromParent();((object as THREE.Mesh).material as THREE.Material).dispose()}return false});
 }
 get active(){return this.effects.length}
}
function emplacement(){
 const group=new THREE.Group(),stone=constructionMaterial('#8d8676','stone'),iron=new THREE.MeshStandardMaterial({color:'#2f3234',roughness:.6,metalness:.5}),wood=constructionMaterial('#6b5137','timber');
 const part=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number)=>{const surface=geometry.index?geometry.toNonIndexed():geometry;if(surface!==geometry)geometry.dispose();const mesh=new THREE.Mesh(surfaceUVs(surface),material);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh};
 // A stone bastion with a parapet, and a naval gun on a wooden carriage pointing out to sea along +Z.
 // Continue the masonry below the waterline: terrain under the supplied island
 // differs from the visible GLB rim, so a shallow plinth could float above the sea.
 part(new THREE.CylinderGeometry(1.9,3.2,13.5,10),stone,0,-5.25,0).name='bastion-foundation';
 for(let i=0;i<7;i++){const a=(i-3)*.42;part(new THREE.BoxGeometry(.6,.55,.5),stone,Math.sin(a)*1.7,1.75,Math.cos(a)*1.7).rotation.y=a}
 part(new THREE.BoxGeometry(.9,.4,1.5),wood,0,1.72,.1);for(const x of [-.5,.5])for(const z of [-.35,.55]){const wheel=part(new THREE.CylinderGeometry(.28,.28,.14,10),wood,x,1.72,z);wheel.rotation.z=Math.PI/2}
 const barrel=part(new THREE.CylinderGeometry(.19,.27,2.3,10),iron,0,2.12,.75);barrel.rotation.x=Math.PI/2-.14;barrel.name='barrel';
 group.name='pirate-gun';return group;
}
/** The pirate island's eight gun emplacements and the strength bar shown once someone has opened fire on it. */
export class PirateDefences {
 readonly group=new THREE.Group();private guns:THREE.Group[]=[];private bar:THREE.Sprite;private canvas:HTMLCanvasElement|null=null;private texture:THREE.CanvasTexture|null=null;private shown='';
 constructor(count=PIRATE_GUNS){
  this.group.name='pirate-defences';
  for(let i=0;i<count;i++){const gun=emplacement();this.guns.push(gun);this.group.add(gun)}
  if(typeof document!=='undefined'){this.canvas=document.createElement('canvas');this.canvas.width=512;this.canvas.height=96;this.texture=new THREE.CanvasTexture(this.canvas);this.texture.colorSpace=THREE.SRGBColorSpace}
  this.bar=new THREE.Sprite(new THREE.SpriteMaterial({map:this.texture,transparent:true,depthTest:false,depthWrite:false}));this.bar.scale.set(20,3.75,1);this.bar.renderOrder=900;this.bar.name='pirate-health';this.bar.visible=false;this.bar.userData.ownedTextures=this.texture?[this.texture]:[];this.group.add(this.bar);
 }
 /** Places every emplacement on the island rim; those already silenced lie wrecked. */
 sync(camp:{x:number;y:number;health:number;maxHealth:number;defeated:boolean;revealed:boolean;guns:Point[]},height:(x:number,y:number)=>number){
  this.group.visible=camp.revealed&&camp.maxHealth>600;if(!this.group.visible)return;
  for(const [i,site]of pirateGunSites(camp).entries()){
   const gun=this.guns[i],{x,y}=site,firing=i<camp.guns.length;if(!gun)continue;
   gun.position.set(x,Math.max(.1,height(x,y))-.2,y);gun.rotation.y=Math.atan2(x-camp.x,y-camp.y);gun.userData.firing=firing;
   const barrel=gun.getObjectByName('barrel');if(barrel){barrel.rotation.z=firing?0:.9;barrel.position.y=firing?2.12:1.75}
  }
  const damaged=!camp.defeated&&camp.health<camp.maxHealth,key=damaged?`${Math.ceil(camp.health)}/${camp.maxHealth}`:'';this.bar.visible=damaged;this.bar.position.set(camp.x,height(camp.x,camp.y)+17,camp.y);
  if(key===this.shown||!this.canvas||!this.texture)return;this.shown=key;if(!damaged)return;
  const ctx=this.canvas.getContext('2d')!,share=Math.max(0,Math.min(1,camp.health/camp.maxHealth));ctx.clearRect(0,0,512,96);
  ctx.fillStyle='#10161acc';ctx.beginPath();ctx.roundRect(4,4,504,88,14);ctx.fill();ctx.strokeStyle='#d9b96a';ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle='#3a1d1b';ctx.beginPath();ctx.roundRect(20,46,472,30,8);ctx.fill();
  ctx.fillStyle=share>.5?'#c9483b':share>.25?'#d8792f':'#e0b13a';ctx.beginPath();ctx.roundRect(20,46,Math.max(10,472*share),30,8);ctx.fill();
  ctx.fillStyle='#f3ead2';ctx.font='600 28px Georgia, serif';ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText('☠',22,25);ctx.textAlign='right';ctx.fillText(`${Math.ceil(camp.health)} / ${camp.maxHealth}`,490,25);
  this.texture.needsUpdate=true;
 }
 /** How many emplacements are drawn as still firing. */
 get firing(){return this.guns.filter(gun=>gun.userData.firing).length}
}
