// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import test from 'node:test';
import assert from 'node:assert/strict';
import {SCALE} from '../packages/content/src/index.ts';
import {MAPS,CLASSIC_MAP_IDS,NEW_MAP_IDS,MAP_WIDTH,MAP_HEIGHT,CLASSIC_MAP_WIDTH,CLASSIC_MAP_HEIGHT,PLAYABLE_MAPS,mapWidth,mapHeight,isLand,islandAt} from '../packages/content/src/maps.ts';
import {mountains,plateaus,plateauAt,plateauAccess,plateauFootprint,mountainBuildBlocked,mountainFootprintBlocked,mountainImpassable,MOUNTAIN_CLEARANCE,PLATEAU_RADIUS} from '../packages/content/src/mountains.ts';
import {pathfind} from '../packages/simulation/src/pathfinding.ts';
import {advanceTick,SUMMIT_BUILDER_GOLD} from '../packages/simulation/src/systems.ts';
import {makeBuilding} from '../packages/simulation/src/state.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {TerrainProfile} from '../apps/web/src/campaign/terrain.ts';

test('new campaigns are offered wide charts while classic charts keep their extent and mountains',()=>{
 assert.deepEqual([MAP_WIDTH,MAP_HEIGHT,CLASSIC_MAP_WIDTH,CLASSIC_MAP_HEIGHT],[2304,1728,1536,1152]);assert.ok(PLAYABLE_MAPS.every(m=>m.wide));
 for(const id of CLASSIC_MAP_IDS){
  const classic=MAPS[id],wide=MAPS[`${id}_wide`];assert.equal(classic.version,3);assert.ok(!classic.wide);assert.deepEqual([mapWidth(id),mapHeight(id)],[1536,1152]);assert.deepEqual([mapWidth(wide.id),mapHeight(wide.id)],[2304,1728]);
  assert.equal(wide.islands!.length,classic.islands!.length);wide.islands!.forEach((p,i)=>assert.deepEqual([p.x,p.rx],[Math.round(classic.islands![i].x*1.5),Math.round(classic.islands![i].rx*1.5)]));
  // Nothing of a classic chart lies beyond its old edge, and its mountains are the size they always were.
  for(let y=0;y<MAP_HEIGHT;y+=16)assert.ok(!isLand(id,CLASSIC_MAP_WIDTH+8,y));assert.ok(mountains(id).every(m=>m.radius<=34));assert.equal(plateaus(id).length,0);
  assert.ok(Math.max(...mountains(wide.id).map(m=>m.radius))>34&&mountains(wide.id).every(m=>m.radius<=60));
 }
});
test('every homeland mountain of a wide chart has one plateau that is level, on its island and inside the mountain ring',()=>{
 for(const id of NEW_MAP_IDS){
  const shelves=plateaus(id),peaks=mountains(id),homelands=MAPS[id].islands!.length-2;assert.equal(shelves.length,homelands);
  const terrain=id===NEW_MAP_IDS[0]?new TerrainProfile(id):null;
  for(const shelf of shelves){
   const peak=peaks[shelf.island];assert.ok(Math.hypot(shelf.x-peak.x,shelf.y-peak.y)+PLATEAU_RADIUS<peak.radius+MOUNTAIN_CLEARANCE);assert.equal(islandAt(id,shelf.x,shelf.y),shelf.island);assert.equal(islandAt(id,Math.round(shelf.foot.x),Math.round(shelf.foot.y)),shelf.island);
   assert.equal(plateauAt(id,shelf)?.id,shelf.id);
   if(terrain){const level=terrain.height(shelf.x,shelf.y);for(let a=0;a<12;a++){const x=shelf.x+Math.cos(a*Math.PI/6)*(PLATEAU_RADIUS-.5),y=shelf.y+Math.sin(a*Math.PI/6)*(PLATEAU_RADIUS-.5);assert.ok(Math.abs(terrain.height(x,y)-level)<1e-6,'the shelf is level')}assert.ok(level>terrain.height(shelf.foot.x,shelf.foot.y)+4,'the shelf stands above the foot of its ramp')}
  }
 }
});
test('buildings may stand wholly on a shelf, roads may also climb the ramp, and the rest of the mountain stays closed',()=>{
 const id=NEW_MAP_IDS[0],shelf=plateaus(id)[0],peak=mountains(id)[shelf.island];
 assert.equal(mountainBuildBlocked(id,{x:shelf.x-5,y:shelf.y-4},10,8),false,'a 10 × 8 building fits on the shelf');assert.ok(plateauFootprint(id,{x:shelf.x-5,y:shelf.y-4},10,8));
 assert.equal(mountainBuildBlocked(id,{x:shelf.x+PLATEAU_RADIUS-3,y:shelf.y-4},10,8),true,'a building may not overhang the shelf');
 assert.equal(mountainBuildBlocked(id,{x:Math.round(peak.x-(shelf.x-peak.x)),y:Math.round(peak.y-(shelf.y-peak.y))},2,2),true,'the far flank is closed');
 const length=Math.hypot(shelf.foot.x-shelf.x,shelf.foot.y-shelf.y),mid={x:Math.floor(shelf.x+(shelf.foot.x-shelf.x)*(PLATEAU_RADIUS+6)/length),y:Math.floor(shelf.y+(shelf.foot.y-shelf.y)*(PLATEAU_RADIUS+6)/length)};
 assert.ok(mountainFootprintBlocked(id,mid,1,1));assert.equal(mountainBuildBlocked(id,mid,1,1,true),false,'a road may run up the ramp');assert.equal(mountainBuildBlocked(id,mid,1,1),true,'a building may not stand on the ramp');
 assert.ok(plateauAccess(id,mid)&&!mountainImpassable(id,mid,2)&&mountainImpassable(id,{x:peak.x,y:peak.y},2));
});
test('land companies can walk from the plain up to every plateau',()=>{
 for(const id of NEW_MAP_IDS)for(const shelf of plateaus(id)){
  const length=Math.hypot(shelf.foot.x-shelf.x,shelf.foot.y-shelf.y),below={x:shelf.x+(shelf.foot.x-shelf.x)*(length+14)/length,y:shelf.y+(shelf.foot.y-shelf.y)*(length+14)/length};
  const path=pathfind(id,below,shelf,false);assert.ok(path,`${shelf.id} can be reached`);assert.ok(path!.length<12,`${shelf.id} is reached by its ramp, not by a detour`);
 }
});
test('the first building completed on a plateau earns Summit Builder and 2,000 gold exactly once',()=>{
 const id=NEW_MAP_IDS[0];let s=developedCampaign('summit','Summit',id,42,'verdant');s.status='running';
 const n=s.nations['nation-1'],t=s.settlements['settlement-1'],shelf=plateaus(id)[0];
 const finish=(kind:string,x:number,y:number)=>{const b=makeBuilding(s,t.id,kind,x,y,false);s.buildings[b.id]=b;b.construction!.remaining=.01;const before=s.nations['nation-1'].gold;s=advanceTick(s);assert.equal(s.buildings[b.id].construction,null);return s.nations['nation-1'].gold-before};
 finish('dirt_road',shelf.x,shelf.y+6);assert.ok(!s.nations['nation-1'].achievements?.length,'a road alone does not count');
 finish('residence',t.x+30,t.y+30);assert.ok(!s.nations['nation-1'].achievements?.length,'a building on the plain does not count');
 const first=finish('residence',shelf.x-2,shelf.y-2);assert.deepEqual(s.nations['nation-1'].achievements,['summit_builder']);assert.ok(first>SUMMIT_BUILDER_GOLD*SCALE*.9&&first<SUMMIT_BUILDER_GOLD*SCALE*1.1,'about 2,000 gold arrives with the award');
 assert.equal(s.events.filter(e=>e.key==='event.achievement_summit').length,1);assert.deepEqual(s.events.find(e=>e.key==='event.achievement_summit')!.nations,[n.id]);
 const second=finish('residence',shelf.x-2,shelf.y+3);assert.ok(Math.abs(second)<SUMMIT_BUILDER_GOLD*SCALE*.1,'no second award');assert.equal(s.events.filter(e=>e.key==='event.achievement_summit').length,1);
});
