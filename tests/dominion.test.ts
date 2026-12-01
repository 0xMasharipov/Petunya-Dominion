import {mountainFootprintBlocked} from '../packages/content/src/mountains.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import * as THREE from 'three';
import {NEW_MAP_IDS,PLAYABLE_MAPS,MAPS,harborPoint,seaPoint,resourceIslands,islandAt,deposits,allocated,isLand,settlementAnchor} from '../packages/content/src/maps.ts';
import {AGE_REQUIREMENTS,BUILDINGS,CONTENT_VERSION,SCALE,TECHNOLOGIES} from '../packages/content/src/index.ts';
import {PROMOTION_COST} from '../packages/content/src/upgrades.ts';
import {createCampaign,makeBuilding} from '../packages/simulation/src/state.ts';
import {applyCommand,setConnected} from '../packages/simulation/src/commands.ts';
import {advanceTick} from '../packages/simulation/src/systems.ts';
import {pathfind} from '../packages/simulation/src/pathfinding.ts';
import type {CampaignState} from '../packages/simulation/src/types.ts';
import type {Payload} from '../packages/protocol/src/index.ts';
import {Landscape,roadSurfaceGeometry} from '../apps/web/src/campaign/environment.ts';
import {modularBuilding} from '../apps/web/src/campaign/modular.ts';
import {defaultHeraldry} from '../packages/content/src/heraldry.ts';
const command=(s:CampaignState,seatId:string,payload:Payload)=>applyCommand(s,seatId,{id:randomUUID(),sequence:s.seats[seatId].sequence+1,contentVersion:CONTENT_VERSION,payload});
test('the active catalog contains five four-player and six five-player maps',()=>{
 assert.equal(NEW_MAP_IDS.length,11);assert.equal(PLAYABLE_MAPS.filter(m=>m.players===4).length,5);assert.equal(PLAYABLE_MAPS.filter(m=>m.players===5).length,6);assert.ok(PLAYABLE_MAPS.every(m=>!m.retired));
});
test('a campaign seed moves deposits while every homeland keeps the same kinds on its own island',()=>{
 for(const m of PLAYABLE_MAPS){
  assert.deepEqual(deposits(m.id,7),deposits(m.id,7));assert.notDeepEqual(deposits(m.id,7),deposits(m.id,8));
  for(const seed of [1,42,90210]){const sites=deposits(m.id,seed);assert.ok(sites.every(d=>isLand(m.id,d.x,d.y)),`${m.id}/${seed}`);
   assert.deepEqual(resourceIslands(m.id,seed).map(r=>r.resource).sort(),['copper','oil']);
   for(const spawn of m.spawns){const anchor=settlementAnchor(m.id,harborPoint(m.id,spawn)),island=islandAt(m.id,anchor.x,anchor.y),mine=sites.filter(d=>islandAt(m.id,d.x,d.y)===island);
    for(const kind of ['forest','clay','fertile','sand','stone','coal','iron','gold','gems'])assert.ok(mine.some(d=>d.kind===kind),`${m.id}/${seed}: ${kind}`);
    assert.equal(mine.filter(d=>d.kind==='forest').length>=2,true);assert.ok(mine.every(d=>allocated(m.id,d.kind,d,seed)))}}
 }
});

test('every Dominion seat can found a separate capital and reach both resource islands by sea',()=>{
 for(const map of NEW_MAP_IDS){let state=createCampaign(map,map,map,73,'azure','normal',1,'standard','solo');state.status='running';
  for(const seat of Object.values(state.seats)){
   const ship=Object.values(state.units).find(u=>u.nationId===seat.nationId)!,port=harborPoint(map,ship);
   assert.ok(!resourceIslands(map).some(p=>p.id===islandAt(map,port.x,port.y)));
   for(const resource of resourceIslands(map)){const target=seaPoint(map,harborPoint(map,resource));assert.ok(pathfind(map,ship,target,true),`${map}: ${seat.id} to ${resource.resource}`)}
   const result=command(state,seat.id,{type:'found_port',shipId:ship.id,...port,orientation:0});assert.equal(result.result.accepted,true,`${map}: ${seat.id}: ${result.result.key}`);state=result.state;
  }
  assert.equal(Object.keys(state.settlements).length,MAPS[map].players);assert.equal(new Set(Object.values(state.nations).map(n=>n.color)).size,MAPS[map].players);
 }
});
test('solo starts with one human and four autonomous bots, and resume preserves mode',()=>{
 let state=createCampaign('solo','Solo','five_sails',123,'verdant','normal',1,'standard','solo');setConnected(state,'seat-1',true);
 state=command(state,'seat-1',{type:'ready',ready:true}).state;const start=command(state,'seat-1',{type:'start'});assert.equal(start.result.accepted,true);state=start.state;
 assert.equal(Object.values(state.seats).filter(s=>s.human).length,1);
 for(let i=0;i<90;i++)state=advanceTick(state);
 assert.equal(Object.values(state.settlements).length,4);assert.ok(Object.values(state.settlements).every(t=>t.nationId!=='nation-1'));assert.equal(state.status,'running');assert.equal(structuredClone(state).config.mode,'solo');
});
test('age advancement debits the displayed capital resource costs, rather than a selected colony',()=>{
 let state=createCampaign('age','Age','five_sails',42,'verdant');state.status='running';const ship=Object.values(state.units).find(u=>u.nationId==='nation-1')!,port=harborPoint(state.config.map,ship);state=command(state,'seat-1',{type:'found_port',shipId:ship.id,...port,orientation:0}).state;
 const nation=state.nations['nation-1'],capital=Object.values(state.settlements)[0],requirements=AGE_REQUIREMENTS[1]!;nation.population=[requirements.population,0,0,0];nation.discoveries=TECHNOLOGIES.filter(t=>t.age===1).slice(0,4).map(t=>t.id);nation.gold=requirements.cost.gold*SCALE;
 for(const [key,value]of Object.entries(requirements.cost))if(key!=='gold')capital.inventory.available[key as 'planks'|'bricks']=value*SCALE;
 const before=structuredClone(capital.inventory.available),result=command(state,'seat-1',{type:'advance_age'});assert.equal(result.result.accepted,true);assert.equal(result.state.nations['nation-1'].age,2);assert.equal(result.state.nations['nation-1'].gold,0);
 for(const [key,value]of Object.entries(requirements.cost))if(key!=='gold')assert.equal(result.state.settlements[capital.id].inventory.available[key as 'planks'|'bricks'],before[key as 'planks'|'bricks']-value*SCALE);
 const home=makeBuilding(result.state,capital.id,'residence',capital.x,capital.y);result.state.buildings[home.id]=home;result.state.nations['nation-1'].happiness=70;for(const [key,value]of Object.entries(PROMOTION_COST))result.state.settlements[capital.id].inventory.available[key as 'garments'|'tools']=value*SCALE;
 const promoted=command(result.state,'seat-1',{type:'promote',buildingId:home.id});assert.equal(promoted.result.accepted,true);for(const key of Object.keys(PROMOTION_COST))assert.equal(promoted.state.settlements[capital.id].inventory.available[key as 'garments'|'tools'],0);
});
test('roads clear the actual terrain triangles before and after an adjacent foundation reshapes the surface',()=>{
 const landscape=new Landscape('crown_seas'),point=MAPS.crown_seas.spawns[0],state=createCampaign('road','Road','crown_seas',42,'verdant');
 // Find the steepest buildable tile near the spawn (roads cannot be laid on a massif) so interpolation errors are observable.
 let x=point.x,y=point.y;for(let dy=-20;dy<20;dy++)for(let dx=-20;dx<20;dx++)if(!mountainFootprintBlocked('crown_seas',{x:point.x+dx-2,y:point.y+dy-4},6,8)&&(mountainFootprintBlocked('crown_seas',{x,y},1,1)||landscape.profile.slope(point.x+dx,point.y+dy)>landscape.profile.slope(x,y))){x=point.x+dx;y=point.y+dy}
 const ship=Object.values(state.units).find(u=>u.nationId==='nation-1')!,port=harborPoint(state.config.map,ship);state.status='running';const founded=command(state,'seat-1',{type:'found_port',shipId:ship.id,...port,orientation:0}).state,settlement=Object.values(founded.settlements)[0];const building=makeBuilding(founded,settlement.id,'warehouse',x+1,y-2);
 let previousRevision=-1,previous:number[]=[];
 for(const buildings of [[],[building],[]]){
  landscape.setBuildings(buildings);const revision=landscape.revision;assert.ok(revision>previousRevision);previousRevision=revision;
  const center={x:x+.5,y:y+.5},geometry=roadSurfaceGeometry(landscape,center.x,center.y),base=landscape.surfaceHeight(center.x,center.y),material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),road=new THREE.Mesh(geometry,material);road.rotation.x=-Math.PI/2;road.position.set(center.x,base+.115,center.y);road.updateMatrixWorld(true);
  const heights:number[]=[];for(const dx of [-.4,-.15,.1,.35])for(const dy of [-.4,-.15,.1,.35]){const ray=new THREE.Raycaster(new THREE.Vector3(center.x+dx,100,center.y+dy),new THREE.Vector3(0,-1,0)),surface=ray.intersectObject(landscape.terrain)[0],deck=ray.intersectObject(road)[0];assert.ok(surface&&deck);assert.ok(deck.point.y>surface.point.y+.07,`road buried by ${surface.point.y-deck.point.y}`);heights.push(deck.point.y)}
  if(buildings.length)assert.notDeepEqual(heights,previous);previous=heights;geometry.dispose();material.dispose();
 }
 landscape.terrain.geometry.dispose();(landscape.terrain.material as THREE.Material).dispose();landscape.shore.dispose();
});
test('source-mesh modular residences and civic objects fit their footprints and visibly improve across levels',()=>{
 const flag=defaultHeraldry('#537858');const heights=[];
 for(const kind of ['residence','warehouse','school','marketplace','barracks'])for(const level of [1,2,3]){const model=modularBuilding(kind,level,0,flag)!;assert.equal(model.userData.modular,true);assert.match(model.userData.source,/Rgsdev/);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());assert.ok(size.x<=BUILDINGS[kind].size[0]*1.05,kind);assert.ok(size.z<=BUILDINGS[kind].size[1]*1.05,kind);assert.ok(size.y>0);if(kind==='residence')heights.push(size.y);let draws=0;model.traverse(n=>{if(n instanceof THREE.Mesh){draws++;assert.ok(Array.from(n.geometry.attributes.position.array).every(Number.isFinite))}});assert.ok(draws<=12,kind+': '+draws)}
 assert.ok(heights[1]>heights[0]);assert.ok(heights[2]>heights[1]);
});
