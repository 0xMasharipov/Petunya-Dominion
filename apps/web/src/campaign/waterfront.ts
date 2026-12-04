import * as THREE from 'three';
import {BUILDINGS} from '../../../../packages/content/src/index.ts';
import {isLand,shoreFacing,type MapId} from '../../../../packages/content/src/maps.ts';
import {constructionMaterial} from './materials.ts';
import {SEA_LEVEL} from './environment.ts';
import {sandColour} from './terrain.ts';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
/** KayKit Dungeon pieces (CC0) used for harbour paving, jetty decks, bollards and cargo. */
export const HARBOR_KIT_PIECES=['floor_tile_large','floor_wood_large','floor_wood_large_dark','barrel_small_stack','box_large','keg','trunk_large_A','pillar','crates_stacked','barrel_large'] as const;
export type HarborPiece=typeof HARBOR_KIT_PIECES[number];
export interface HarborKit {geometry:Record<HarborPiece,THREE.BufferGeometry>;material:THREE.Material}
/** Loads every kit piece once. The geometries stay owned by the model library; each quay bakes its own merged copy. */
export async function loadHarborKit(load:(name:string)=>Promise<THREE.Group>):Promise<HarborKit|null>{
 const geometry={} as Record<HarborPiece,THREE.BufferGeometry>;let material:THREE.Material|null=null;
 for(const piece of HARBOR_KIT_PIECES){const scene=await load('prop_'+piece);let found:THREE.Mesh|null=null;scene.updateMatrixWorld(true);scene.traverse(node=>{if(!found&&node instanceof THREE.Mesh)found=node});if(!found)return null;const mesh=found as THREE.Mesh;geometry[piece]=mesh.geometry;material??=mesh.material as THREE.Material}
 return material?{geometry,material}:null;
}
const CARGO:HarborPiece[]=['barrel_small_stack','box_large','keg','trunk_large_A','crates_stacked','barrel_large'];
/** Deck height of every jetty: clear of the highest swell, low enough to read as a working quay. */
export const PIER_DECK=.34;
interface PierPlan {offsets:number[];width:number;reach:number;head:number;ramp?:boolean;boat?:boolean}
const PIERS:Record<string,PierPlan>={
 trading_harbor:{offsets:[-1.7,1.7],width:1.5,reach:6,head:5.2},
 loading_pier:{offsets:[0],width:2.1,reach:8,head:4.4},
 shipyard:{offsets:[0],width:2.6,reach:5,head:0,ramp:true},
 repair_dock:{offsets:[-1.3,1.3],width:1,reach:5,head:0},
 fishing_hut:{offsets:[.6],width:.9,reach:4.5,head:0,boat:true},
};
/** Tiles of sand between a footprint and open water along its facing; the jetty must bridge them. */
function beach(map:MapId,cx:number,cy:number,edge:number,dx:number,dy:number){for(let d=edge;d<edge+9;d+=.25)if(!isLand(map,Math.floor(cx+dx*d),Math.floor(cy+dy*d)))return d-edge;return 9}
/**
 * A stone quay under every waterfront building and timber jetties from it into open water.
 * The group is laid out in map axes around the footprint centre: x east, z south, y measured from sea level zero.
 */
/** Where a waterfront building's jetties would run: the tiles from its seaward edge out to the jetty head. */
export function jettyPath(map:MapId,b:{kind:string;x:number;y:number;orientation:number}):{x:number;y:number}[]{
 const definition=BUILDINGS[b.kind],plan=PIERS[b.kind];if(!definition?.coastal||!plan)return [];
 const width=definition.size[b.orientation?1:0],depth=definition.size[b.orientation?0:1],facing=shoreFacing(map,b.x,b.y,width,depth,9);if(!facing)return [];
 const cx=b.x+width/2,cy=b.y+depth/2,edge=Math.min(Math.abs(width/2/(facing.x||1e-9)),Math.abs(depth/2/(facing.y||1e-9))),reach=beach(map,cx,cy,edge,facing.x,facing.y)+plan.reach,tiles:{x:number;y:number}[]=[];
 // Only the centre line of each jetty counts, so neighbours may stand shoulder to shoulder.
 for(let along=edge+.8;along<=edge+reach;along+=.5)for(const across of plan.offsets)tiles.push({x:Math.floor(cx+facing.x*along-facing.y*across),y:Math.floor(cy+facing.y*along+facing.x*across)});
 return tiles;
}
/** A raised bank of beach sand under a harbour: flat where the yard stands, then falling away in an uneven slope that disappears into the shore and the shallows.
 * It replaces a squared masonry platform, so the port stands on the island's own ground. */
export function shoreBank(map:MapId,width:number,depth:number,top:number,bottom:number,seed:number){
 const skirt=2.6,spanX=width+1.2+skirt*2,spanZ=depth+1.2+skirt*2,nx=28,nz=22,geometry=new THREE.PlaneGeometry(spanX,spanZ,nx,nz);geometry.rotateX(-Math.PI/2);
 const position=geometry.attributes.position,colors=new Float32Array(position.count*3),[r,g,b]=sandColour(map),dry=new THREE.Color().setRGB(r,g,b,THREE.SRGBColorSpace),wet=dry.clone().multiplyScalar(.62),tone=new THREE.Color();
 const hash=(x:number,y:number)=>{const v=Math.sin(x*127.1+y*311.7+seed*.37)*43758.5453;return v-Math.floor(v)},noise=(x:number,y:number)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v};
 const hx=width/2+.25,hz=depth/2+.25,corner=1.1;
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),z=position.getZ(i),qx=Math.max(0,Math.abs(x)-(hx-corner)),qz=Math.max(0,Math.abs(z)-(hz-corner));
  // Distance beyond a rounded yard outline; the rim wanders so the foot of the bank is never a ruled line.
  const outside=Math.max(0,Math.hypot(qx,qz)-corner)/(skirt*(.72+.5*noise(x*.55+9,z*.55+3))),t=Math.min(1,outside),fall=t*t*(3-2*t);
  const height=top-(top-bottom)*fall+(noise(x*1.7,z*1.7)-.5)*.07*Math.min(1,outside*3);position.setY(i,height);
  // Sand darkens where it is washed by the sea, with faint drifts above.
  const damp=1-Math.min(1,Math.max(0,(height-SEA_LEVEL)/.45));tone.copy(dry).lerp(wet,damp*.8).multiplyScalar(.93+noise(x*2.3+5,z*2.3)*.14);colors.set([tone.r,tone.g,tone.b],i*3);
 }
 geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));geometry.computeVertexNormals();
 const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0}));mesh.name='quay-foundation';mesh.userData.natural=true;mesh.receiveShadow=true;return mesh;
}
/** jetties:false keeps the quay but leaves out jetties, for a building whose way to the water is taken. */
export function waterfront(map:MapId,b:{kind:string;x:number;y:number;orientation:number;level?:number},kit:HarborKit|null=null,jetties=true,foundationHeight=PIER_DECK):THREE.Group|null {
 const definition=BUILDINGS[b.kind];if(!definition?.coastal)return null;
 const width=definition.size[b.orientation?1:0],depth=definition.size[b.orientation?0:1],facing=shoreFacing(map,b.x,b.y,width,depth,9);if(!facing)return null;
 const group=new THREE.Group(),stone=constructionMaterial('#b0ab96','stone'),timber=constructionMaterial('#a17e50','timber'),dark=constructionMaterial('#73513a','timber'),iron=constructionMaterial('#424b50','metal');group.name='waterfront';group.userData.harborPaths=[];
 const wooden=b.kind==='trading_harbor'&&(b.level??1)===1,apron=wooden?timber:stone;group.userData.deckSurface=wooden?'timber':'stone';
 // Kit pieces are baked into one mesh per quay: a harbour costs one extra draw call however richly it is dressed.
 const baked:THREE.BufferGeometry[]=[];let destination:THREE.Group=group,pieces=baked;const pose=new THREE.Object3D();
 const piece=(name:HarborPiece,x:number,y:number,z:number,sx:number,sy:number,sz:number,yaw=0)=>{pose.position.set(x,y,z);pose.rotation.set(0,yaw,0);pose.scale.set(sx,sy,sz);pose.updateMatrix();pieces.push(kit!.geometry[name].clone().applyMatrix4(pose.matrix))};
 let pick=(Math.imul(b.x|0,73856093)^Math.imul(b.y|0,19349663))>>>0;const random=()=>{pick=(Math.imul(pick,1664525)+1013904223)>>>0;return pick/4294967296};
 const finish=()=>{if(baked.length){const merged=mergeGeometries(baked,false);for(const geometry of baked)geometry.dispose();if(merged){const mesh=new THREE.Mesh(merged,kit!.material.clone());mesh.castShadow=mesh.receiveShadow=true;mesh.name='harbor-kit';group.add(mesh)}}return group};
 const add=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,yaw=0,pitch=0)=>{const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.rotation.set(pitch,yaw,0,'YXZ');mesh.castShadow=mesh.receiveShadow=true;destination.add(mesh);return mesh};
 // The quay is a low stone apron: it squares off the beach under the building and steps down to the waterline on the seaward side.
 const bottom=SEA_LEVEL-1.2,top=Math.max(PIER_DECK,foundationHeight)-.08;
 // A trading harbour stands on a natural sand bank; other waterfront buildings keep their built quay.
 const natural=b.kind==='trading_harbor';group.userData.naturalGround=natural;
 if(natural){const mound=shoreBank(map,width,depth,top-.03,bottom,(b.x|0)*31+(b.y|0)*17);destination.add(mound)}
 else{const retaining=add(new THREE.BoxGeometry(width+1.2,top-bottom,depth+1.2),wooden?dark:stone,0,(top+bottom)/2,0);retaining.name='quay-foundation'}
 // Projected stone joints and a pale coping course make the quay read as masonry.
 const seam=new THREE.MeshStandardMaterial({color:'#696e61',roughness:1});
 for(let y=bottom+.38;!wooden&&!natural&&y<top-.08;y+=.38)for(const side of [-1,1]){
  add(new THREE.BoxGeometry(width+1.23,.018,.015),seam,0,y,side*(depth+1.21)/2);
  add(new THREE.BoxGeometry(.015,.018,depth+1.23),seam,side*(width+1.21)/2,y,0);
 }
 for(const side of natural?[]:[-1,1]){
  add(new THREE.BoxGeometry(width+1.42,.13,.2),apron,0,top+.06,side*(depth+1.2)/2);
  add(new THREE.BoxGeometry(.2,.13,depth+1.42),apron,side*(width+1.2)/2,top+.06,0);
 }
 const apronW=width+1.5,apronD=depth+1.5;
 if(natural){/* No paving: the yard is the island's own ground. */}
 else if(kit){
  // Flagstones are stretched slightly so that whole tiles always meet the quay edge.
  const nx=Math.max(1,Math.round(apronW/2.4)),nz=Math.max(1,Math.round(apronD/2.4)),tx=apronW/nx,tz=apronD/nz;
  for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++)piece(wooden?'floor_wood_large':'floor_tile_large',-apronW/2+tx*(ix+.5),top+.05,-apronD/2+tz*(iz+.5),tx/4,.9,tz/4,wooden?0:Math.floor(random()*4)*Math.PI/2*(Math.abs(tx-tz)<.02?1:0));
 }else add(new THREE.BoxGeometry(apronW,.1,apronD),apron,0,top+.03,0);
 const plan=PIERS[b.kind];if(!plan||!jetties)return finish();
 const dx=facing.x,dy=facing.y,yaw=Math.atan2(dx,dy),edge=Math.min(Math.abs(width/2/(dx||1e-9)),Math.abs(depth/2/(dy||1e-9))),sand=beach(map,b.x+width/2,b.y+depth/2,edge,dx,dy),length=sand+plan.reach,px=-dy,py=dx;
 // Broad stone steps join the land-height apron to the tidal working deck.
 const drop=top+.08-PIER_DECK,steps=Math.ceil(drop/.18);
 for(let i=0;i<steps;i++){const along=edge+.65+(i+.5)*.23,y=top+.08-(i+1)*drop/steps;add(new THREE.BoxGeometry(Math.min(width,depth)*.65,.12,.25),natural?timber:apron,dx*along,y,dy*along,yaw)}
 // A trading harbour's plank fingers are a stand-in: the supplied pier model takes their place once it has loaded.
 const fingers=natural?new THREE.Group():null,fingerBaked:THREE.BufferGeometry[]=[],suppliedFingers:{x:number;z:number;width:number;yaw:number;deck:number}[]=[];
 if(fingers){fingers.name='harbor-finger-fallback';group.add(fingers);destination=fingers;pieces=fingerBaked}
 for(const offset of plan.offsets){
  const start=edge+.3,mid=start+length/2,cx=dx*mid+px*offset,cz=dy*mid+py*offset;
  if(fingers)suppliedFingers.push({x:cx,z:cz,width:length+.5,yaw:yaw+Math.PI/2,deck:PIER_DECK+.06});
  if(b.kind==='trading_harbor'){const walkStart=Math.min(start+length-2,Math.max(start+.45,edge+.65+steps*.23+.3));group.userData.harborPaths.push({ax:dx*walkStart+px*offset,az:dy*walkStart+py*offset,bx:dx*(start+length-1.3)+px*offset,bz:dy*(start+length-1.3)+py*offset,height:PIER_DECK+.08})}
  if(plan.ramp){
   // A slipway slopes from the yard into the water on greased timber rails.
   const drop=PIER_DECK-(SEA_LEVEL-.35),slope=Math.atan2(drop,length);add(new THREE.BoxGeometry(plan.width,.12,Math.hypot(length,drop)),timber,cx,PIER_DECK-drop/2,cz,yaw,slope);
   for(const side of [-1,1])add(new THREE.BoxGeometry(.12,.1,Math.hypot(length,drop)),iron,cx+px*side*plan.width*.3,PIER_DECK-drop/2+.1,cz+py*side*plan.width*.3,yaw,slope);continue;
  }
  if(kit){const boards=Math.max(1,Math.round(length/2.4)),run=length/boards;for(let i=0;i<boards;i++){const along=start+run*(i+.5);piece('floor_wood_large',dx*along+px*offset,PIER_DECK+.02,dy*along+py*offset,plan.width/4,.8,run/4,yaw)}}
  else add(new THREE.BoxGeometry(plan.width,.11,length),timber,cx,PIER_DECK,cz,yaw);
  for(const side of [-1,1])add(new THREE.BoxGeometry(.1,.09,length),dark,cx+px*side*(plan.width/2-.05),PIER_DECK+.09,cz+py*side*(plan.width/2-.05),yaw);
  const piles=Math.max(2,Math.round(length/1.6));
  for(let i=0;i<=piles;i++){const along=start+length*i/piles;for(const side of [-1,1])add(new THREE.CylinderGeometry(.09,.11,2.1,6),dark,dx*along+px*(offset+side*plan.width/2),PIER_DECK-.85,dy*along+py*(offset+side*plan.width/2))}
  const tip=start+length-.35;for(const side of [-1,1]){const bx=dx*tip+px*(offset+side*(plan.width/2-.22)),bz=dy*tip+py*(offset+side*(plan.width/2-.22));if(kit)piece('pillar',bx,PIER_DECK+.04,bz,.16,.1,.16);else add(new THREE.CylinderGeometry(.1,.13,.34,8),iron,bx,PIER_DECK+.22,bz)}
  // Cargo waits part-way along each working jetty.
  if(kit&&plan.width>=1.4){const along=start+length*(.35+random()*.3),name=CARGO[Math.floor(random()*CARGO.length)],side=random()<.5?-1:1;piece(name,dx*along+px*(offset+side*plan.width*.22),PIER_DECK+.05,dy*along+py*(offset+side*plan.width*.22),.26,.26,.26,random()*Math.PI)}
 }
 if(fingers){if(fingerBaked.length){const merged=mergeGeometries(fingerBaked,false);fingerBaked.forEach(g=>g.dispose());if(merged){const mesh=new THREE.Mesh(merged,kit!.material.clone());mesh.castShadow=mesh.receiveShadow=true;fingers.add(mesh)}}destination=group;pieces=baked;group.userData.suppliedFingers=suppliedFingers}
 if(plan.head){
  const head=new THREE.Group(),headBaked:THREE.BufferGeometry[]=[];head.name='harbor-head-fallback';group.add(head);destination=head;pieces=headBaked;
  // A cross jetty joins the fingers so that a merchantman can lie alongside.
  const along=edge+.3+length-.6;if(kit){const boards=Math.max(1,Math.round(plan.head/2.4)),run=plan.head/boards;for(let i=0;i<boards;i++){const across=-plan.head/2+run*(i+.5);piece('floor_wood_large_dark',dx*along+px*across,PIER_DECK+.03,dy*along+py*across,run/4,.8,1.5/4,yaw)}}
  else add(new THREE.BoxGeometry(plan.head,.11,1.5),timber,dx*along,PIER_DECK,dy*along,yaw);
  for(const side of [-1,1]){add(new THREE.CylinderGeometry(.1,.12,2.1,6),dark,dx*(along+.7)+px*side*plan.head*.48,PIER_DECK-.85,dy*(along+.7)+py*side*plan.head*.48);if(kit)piece(side<0?'barrel_small_stack':'crates_stacked',dx*along+px*side*plan.head*.3,PIER_DECK+.06,dy*along+py*side*plan.head*.3,.3,.3,.3,yaw+.3*side);else add(new THREE.BoxGeometry(.5,.42,.5),dark,dx*along+px*side*plan.head*.3,PIER_DECK+.27,dy*along+py*side*plan.head*.3,yaw+.3*side)}
  if(headBaked.length){const merged=mergeGeometries(headBaked,false);headBaked.forEach(g=>g.dispose());if(merged){const mesh=new THREE.Mesh(merged,kit!.material.clone());mesh.castShadow=mesh.receiveShadow=true;head.add(mesh)}}
  destination=group;pieces=baked;group.userData.suppliedPier={x:dx*along,z:dy*along,width:plan.head,yaw,deck:PIER_DECK+.06};
 }
 if(plan.boat){
  const along=edge+.3+length-1.2,side=plan.offsets[0]+plan.width/2+.7,hull=add(new THREE.SphereGeometry(.5,10,6,0,Math.PI*2,Math.PI/2,Math.PI/2),dark,dx*along+px*side,SEA_LEVEL+.42,dy*along+py*side,yaw);hull.scale.set(.75,.7,1.9);hull.name='moored-boat';
 }
 if(kit){
  // Goods are stacked along the seaward edge of the quay, clear of the jetties.
  const strip=edge+.42,span=(Math.abs(px)>.5?width:depth)/2;
  for(let i=0;i<4;i++){const across=(i<2?-1:1)*(span*.55+random()*span*.4),name=CARGO[Math.floor(random()*CARGO.length)];if(plan.offsets.some(offset=>Math.abs(across-offset)<plan.width/2+.45))continue;piece(name,dx*strip+px*across,top+.09,dy*strip+py*across,.27,.27,.27,random()*Math.PI)}
 }
 return finish();
}
