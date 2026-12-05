import {lakeFootprintBlocked,type Lake} from '../../content/src/lakes.ts';
import {mountainFootprintBlocked,mountainBuildBlocked} from '../../content/src/mountains.ts';
import {isRoad} from './roads.ts';
import {BUILDINGS,buildingSize,SCALE} from '../../content/src/index.ts';
import {allocated,isShore,isLand,islandAt,PIRATE_ISLAND_ID,resourceIslands,settlementAnchor,type MapId,type Point} from '../../content/src/maps.ts';
import type {BuildingState,SettlementState} from './types.ts';
export const CAPITAL_RADIUS=96;
export const PORT_DISTRICT_DISTANCE=28;
export const WAREHOUSE_BUILD_RADIUS=32;
export function constructionAccess(map:MapId,nationId:string,settlement:SettlementState,buildings:BuildingState[],point:Point){
 if(Math.hypot(point.x-settlement.x,point.y-settlement.y)<=settlement.claimRadius)return true;
 return buildings.some(b=>b.nationId===nationId&&!b.construction&&b.enabled&&b.health>0&&
  (b.kind==='frontier_outpost'||b.kind==='warehouse'&&b.settlementId===settlement.id)&&
  islandAt(map,b.x,b.y)===islandAt(map,point.x,point.y)&&Math.hypot(point.x-b.x,point.y-b.y)<=WAREHOUSE_BUILD_RADIUS);
}
export function buildingTransform(building:{kind:string;x:number;y:number;orientation:number;id?:string;footprint?:[number,number]}) {
 const size=buildingSize(building),width=size[building.orientation?1:0],depth=size[building.orientation?0:1];
 return {centerX:building.x+width/2,centerZ:building.y+depth/2,width,depth,scaleX:size[0]/2,scaleZ:size[1]/2,rotationY:building.orientation?Math.PI/2:0};
}
export function districtError(buildings:BuildingState[],settlementId:string,kind:string,point:Point) {
 const port=buildings.find(b=>b.settlementId===settlementId&&b.kind==='trading_harbor');
 if(!port&&kind==='trading_harbor')return null;
 if(!port||port.health<=0)return 'error.port_required';
 if(port.construction)return 'error.port_building';
 if(['town_hall','general_store','marketplace'].includes(kind)){
  if(Math.hypot(point.x-port.x,point.y-port.y)<PORT_DISTRICT_DISTANCE)return 'error.district';
  if(buildings.some(b=>b.settlementId===settlementId&&['town_hall','general_store','marketplace'].includes(b.kind)&&Math.hypot(point.x-b.x,point.y-b.y)<12))return 'error.civic_spacing';
 }
 if(kind==='town_hall'&&buildings.some(b=>b.settlementId===settlementId&&b.kind===kind))return 'error.civic_exists';
 return null;
}
export function foundingSiteError(map:MapId,ship:Point,point:Point,settlements:SettlementState[],orientation=0) {
 const island=islandAt(map,point.x,point.y);
 if(island<0||island===PIRATE_ISLAND_ID||resourceIslands(map).some(p=>p.id===island))return 'error.starting_island';
 if(Math.hypot(ship.x-point.x,ship.y-point.y)>32)return 'error.range';
 const [w,h]=orientation?[4,6]:[6,4];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!isLand(map,point.x+x,point.y+y))return 'error.terrain';
 if(!isShore(map,point.x,point.y,w,h))return 'error.coast';
 if(mountainFootprintBlocked(map,point,w,h))return 'error.mountain';
 const center=settlementAnchor(map,point);if(Math.hypot(center.x-point.x,center.y-point.y)<PORT_DISTRICT_DISTANCE)return 'error.terrain';
 if(settlements.some(t=>Math.hypot(t.x-center.x,t.y-center.y)<t.claimRadius+CAPITAL_RADIUS+12))return 'error.territory';
 return null;
}
export function armyCommandCapacity(buildings:BuildingState[],nationId:string) {
 return Math.min(240,Math.floor(buildings.filter(b=>b.nationId===nationId&&b.kind==='residence'&&!b.construction&&b.enabled&&b.health>0).reduce((sum,b)=>sum+b.residents,0)/10));
}
export function previewPlacementError(view:{nation:{id:string;age:number;gold:number;faction:string};settlements:SettlementState[];buildings:BuildingState[]},settlementId:string,kind:string,point:Point,orientation:number,map:MapId,seed=0,lakes:Lake[]=[]) {
 const definition=BUILDINGS[kind],settlement=view.settlements.find(t=>t.id===settlementId);if(!definition||!settlement||settlement.nationId!==view.nation.id||settlement.occupiedBy)return 'error.owner';
 if(definition.age>view.nation.age)return 'error.age';
 if(definition.faction&&definition.faction!==view.nation.faction)return 'error.faction';
 const [w,h]=orientation?[definition.size[1],definition.size[0]]:definition.size;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!isLand(map,point.x+x,point.y+y))return 'error.terrain';
 if(mountainBuildBlocked(map,point,w,h,isRoad(kind)))return 'error.mountain';
 if(lakeFootprintBlocked(lakes,point,w,h))return 'error.lake';
 const inClaim=constructionAccess(map,view.nation.id,settlement,view.buildings,{x:point.x+w/2,y:point.y+h/2});const portDistrict=definition.coastal&&view.buildings.some(b=>b.settlementId===settlementId&&b.kind==='trading_harbor'&&Math.hypot(point.x-b.x,point.y-b.y)<=20);if(!inClaim&&!portDistrict)return 'error.territory';
 if(view.buildings.some(b=>{const d=buildingSize(b),bw=d[b.orientation?1:0],bh=d[b.orientation?0:1];return point.x<b.x+bw&&point.x+w>b.x&&point.y<b.y+bh&&point.y+h>b.y}))return 'error.occupied';
 if(definition.coastal&&!isShore(map,point.x,point.y,w,h))return 'error.coast';
 if(definition.recipe?.allocation&&!allocated(map,definition.recipe.allocation,point,seed))return 'error.deposit';if(view.nation.gold<(definition.cost.gold??0)*SCALE)return 'error.gold';for(const [good,quantity]of Object.entries(definition.cost)){if(good!=='gold'&&(settlement.inventory.available[good as keyof typeof settlement.inventory.available]??0)<quantity*SCALE)return 'error.stock'}return districtError(view.buildings,settlementId,kind,point);
}
