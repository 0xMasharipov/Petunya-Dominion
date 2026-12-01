import * as THREE from 'three';
import {BUILDINGS} from '../../../../packages/content/src/index.ts';
import {isLand,shoreFacing,type MapId} from '../../../../packages/content/src/maps.ts';
import {constructionMaterial} from './materials.ts';
import {SEA_LEVEL} from './environment.ts';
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
export function waterfront(map:MapId,b:{kind:string;x:number;y:number;orientation:number}):THREE.Group|null {
 const definition=BUILDINGS[b.kind];if(!definition?.coastal)return null;
 const width=definition.size[b.orientation?1:0],depth=definition.size[b.orientation?0:1],facing=shoreFacing(map,b.x,b.y,width,depth,9);if(!facing)return null;
 const group=new THREE.Group(),stone=constructionMaterial('#b0ab96','stone'),timber=constructionMaterial('#a17e50','timber'),dark=constructionMaterial('#73513a','timber'),iron=constructionMaterial('#424b50','metal');group.name='waterfront';
 const add=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,yaw=0,pitch=0)=>{const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.rotation.set(pitch,yaw,0,'YXZ');mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh};
 // The quay is a low stone apron: it squares off the beach under the building and steps down to the waterline on the seaward side.
 const bottom=SEA_LEVEL-1.2,top=PIER_DECK-.08;add(new THREE.BoxGeometry(width+1.2,top-bottom,depth+1.2),stone,0,(top+bottom)/2,0);
 add(new THREE.BoxGeometry(width+1.5,.1,depth+1.5),stone,0,top+.03,0);
 const plan=PIERS[b.kind];if(!plan)return group;
 const dx=facing.x,dy=facing.y,yaw=Math.atan2(dx,dy),edge=Math.min(Math.abs(width/2/(dx||1e-9)),Math.abs(depth/2/(dy||1e-9))),sand=beach(map,b.x+width/2,b.y+depth/2,edge,dx,dy),length=sand+plan.reach,px=-dy,py=dx;
 for(const offset of plan.offsets){
  const start=edge+.3,mid=start+length/2,cx=dx*mid+px*offset,cz=dy*mid+py*offset;
  if(plan.ramp){
   // A slipway slopes from the yard into the water on greased timber rails.
   const drop=PIER_DECK-(SEA_LEVEL-.35),slope=Math.atan2(drop,length);add(new THREE.BoxGeometry(plan.width,.12,Math.hypot(length,drop)),timber,cx,PIER_DECK-drop/2,cz,yaw,slope);
   for(const side of [-1,1])add(new THREE.BoxGeometry(.12,.1,Math.hypot(length,drop)),iron,cx+px*side*plan.width*.3,PIER_DECK-drop/2+.1,cz+py*side*plan.width*.3,yaw,slope);continue;
  }
  add(new THREE.BoxGeometry(plan.width,.11,length),timber,cx,PIER_DECK,cz,yaw);
  for(const side of [-1,1])add(new THREE.BoxGeometry(.1,.09,length),dark,cx+px*side*(plan.width/2-.05),PIER_DECK+.09,cz+py*side*(plan.width/2-.05),yaw);
  const piles=Math.max(2,Math.round(length/1.6));
  for(let i=0;i<=piles;i++){const along=start+length*i/piles;for(const side of [-1,1])add(new THREE.CylinderGeometry(.09,.11,2.1,6),dark,dx*along+px*(offset+side*plan.width/2),PIER_DECK-.85,dy*along+py*(offset+side*plan.width/2))}
  const tip=start+length-.35;for(const side of [-1,1])add(new THREE.CylinderGeometry(.1,.13,.34,8),iron,dx*tip+px*(offset+side*(plan.width/2-.22)),PIER_DECK+.22,dy*tip+py*(offset+side*(plan.width/2-.22)));
 }
 if(plan.head){
  // A cross jetty joins the fingers so that a merchantman can lie alongside.
  const along=edge+.3+length-.6;add(new THREE.BoxGeometry(plan.head,.11,1.5),timber,dx*along,PIER_DECK,dy*along,yaw);
  for(const side of [-1,1]){add(new THREE.CylinderGeometry(.1,.12,2.1,6),dark,dx*(along+.7)+px*side*plan.head*.48,PIER_DECK-.85,dy*(along+.7)+py*side*plan.head*.48);add(new THREE.BoxGeometry(.5,.42,.5),dark,dx*along+px*side*plan.head*.3,PIER_DECK+.27,dy*along+py*side*plan.head*.3,yaw+.3*side)}
 }
 if(plan.boat){
  const along=edge+.3+length-1.2,side=plan.offsets[0]+plan.width/2+.7,hull=add(new THREE.SphereGeometry(.5,10,6,0,Math.PI*2,Math.PI/2,Math.PI/2),dark,dx*along+px*side,SEA_LEVEL+.42,dy*along+py*side,yaw);hull.scale.set(.75,.7,1.9);hull.name='moored-boat';
 }
 return group;
}
