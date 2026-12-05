import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {MAP_IDS,MAPS,isLand,islandAt,isCoast,isShore,harborPoint,seaPoint,resourceIslands,settlementAnchor,type MapId} from '../packages/content/src/maps.ts';
import {CONTENT_VERSION} from '../packages/content/src/index.ts';
import {createCampaign,makeBuilding} from '../packages/simulation/src/state.ts';
import {applyCommand} from '../packages/simulation/src/commands.ts';
import {pathfind} from '../packages/simulation/src/pathfinding.ts';
import {TerrainProfile,terrainNoise} from '../apps/web/src/campaign/terrain.ts';
import {Landscape} from '../apps/web/src/campaign/environment.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';

test('existing map coastlines retain their published tile classifications',()=>{
 const golden={verdant_strait:'085dfdc52bbb4cecba50dc8fafc0998060cb6f219689f5dceb0e45419614e07a',iron_crescent:'4dc2e0b47808b06d507cae1911eb99cc63ae9ffaac35fbf8355a1d373c3a5a2c'};
 for(const map of Object.keys(golden) as (keyof typeof golden)[]){const mask=[];for(let y=0;y<768;y+=4)for(let x=0;x<1024;x+=4)mask.push(islandAt(map,x,y)+1);assert.equal(createHash('sha256').update(new Uint8Array(mask)).digest('hex'),golden[map])}
});
test('terrain is deterministic, continuous at lattice edges, finite, and distinct across maps',()=>{
 assert.equal(terrainNoise(-1.000001,3.21),terrainNoise(-1.000001,3.21));assert.ok(Math.abs(terrainNoise(1-1e-6,2.37)-terrainNoise(1+1e-6,2.37))<1e-5);
 const hashes=new Set();for(const map of MAP_IDS){const a=new TerrainProfile(map),b=new TerrainProfile(map);assert.deepEqual(a.elevations,b.elevations);assert.ok(a.elevations.every(Number.isFinite));const highest=a.elevations.reduce((top,v)=>Math.max(top,v),0);assert.ok(highest>9);assert.ok(highest<=(MAPS[map].wide?125:MAPS[map].islands?80:23));hashes.add(createHash('sha256').update(a.elevations).digest('hex'));
  for(let y=0;y<768;y+=19)for(let x=0;x<1024;x+=19){assert.ok(a.colour(x,y).every(c=>Number.isFinite(c)&&c>=0&&c<=1));if(!isLand(map,x,y))assert.equal(a.height(x,y),0)}
 }assert.equal(hashes.size,MAP_IDS.length);
});
test('the terrain mesh and picking ray follow the same ground, and foundations level only building footprints',()=>{
 const landscape=new Landscape('verdant_strait'),state=developedCampaign('terrain','Terrain','verdant_strait',42,'verdant'),building=makeBuilding(state,'settlement-1','palace',252,380),base=landscape.profile.height(256,383);
 landscape.setBuildings([building]);for(const [x,y]of [[252.1,380.1],[259.9,385.9],[256,383]])assert.ok(Math.abs(landscape.height(x,y)-base)<1e-6);
 const hit=new THREE.Raycaster(new THREE.Vector3(256,100,384),new THREE.Vector3(0,-1,0)).intersectObject(landscape.terrain)[0];assert.ok(hit);assert.ok(Math.abs(hit.point.y-base)<1e-4);
 const position=landscape.terrain.geometry.attributes.position,normal=landscape.terrain.geometry.attributes.normal;assert.ok(position.count>10000);assert.equal(position.count,normal.count);assert.ok(Array.from(position.array).every(Number.isFinite));assert.ok(Array.from(normal.array).every(Number.isFinite));
 landscape.setBuildings([]);assert.equal(landscape.height(256,383),landscape.profile.height(256,383));
 const road=makeBuilding(state,'settlement-1','dirt_road',256,383);landscape.setBuildings([road]);assert.equal(landscape.height(256,383),landscape.profile.height(256,383));
 landscape.terrain.geometry.dispose();(landscape.terrain.material as THREE.Material).dispose();landscape.shore.dispose();
});
test('Emerald Reach supports four legal ship-first foundations and navigable resource-island waters',()=>{
 const map:MapId='emerald_reach';let state=createCampaign('natural-map','Natural map',map,42,'verdant');state.status='running';
 for(const seat of Object.values(state.seats)){
  const ship=Object.values(state.units).find(u=>u.nationId===seat.nationId)!,port=harborPoint(map,ship),anchor=settlementAnchor(map,port);assert.ok(isCoast(map,port.x,port.y,12));assert.ok(isLand(map,anchor.x,anchor.y));
  for(const resource of resourceIslands(map)){const destination=seaPoint(map,harborPoint(map,resource));assert.ok(pathfind(map,ship,destination,true),resource.resource+' must be reachable by sea')}
  const result=applyCommand(state,seat.id,{id:'natural-foundation-'+seat.id,sequence:1,contentVersion:CONTENT_VERSION,payload:{type:'found_port',shipId:ship.id,...port,orientation:0}});assert.equal(result.result.accepted,true,result.result.key);state=result.state;
 }
 assert.equal(Object.keys(state.settlements).length,4);assert.equal(state.config.mapVersion,MAPS.emerald_reach.version);
});
test('both Emerald Reach homelands can accommodate four separate founding claims',()=>{
 const map:MapId='emerald_reach';for(const island of [0,1]){
  const candidates:{x:number;y:number;anchor:{x:number;y:number}}[]=[];
  for(let y=8;y<760;y+=4)for(let x=8;x<1016;x+=4)if(islandAt(map,x,y)===island&&[[0,0],[5,0],[0,3],[5,3]].every(([dx,dy])=>isLand(map,x+dx,y+dy))&&isShore(map,x,y,6,4)){const anchor=settlementAnchor(map,{x,y});if(Math.hypot(anchor.x-x,anchor.y-y)>=28)candidates.push({x,y,anchor})}
  const chosen:typeof candidates=[];for(let i=0;i<4;i++){candidates.sort((a,b)=>i===0?a.anchor.y-b.anchor.y:Math.min(...chosen.map(p=>Math.hypot(b.anchor.x-p.anchor.x,b.anchor.y-p.anchor.y)))-Math.min(...chosen.map(p=>Math.hypot(a.anchor.x-p.anchor.x,a.anchor.y-p.anchor.y))));const next=candidates.find(p=>chosen.every(q=>Math.hypot(p.anchor.x-q.anchor.x,p.anchor.y-q.anchor.y)>=205));assert.ok(next,'four claims must fit on island '+island);chosen.push(next);candidates.splice(candidates.indexOf(next),1)}
  let state=createCampaign('four-homeland','Homeland',map,42,'verdant');state.status='running';for(const [i,point]of chosen.entries()){const seat=state.seats['seat-'+(i+1)],ship=Object.values(state.units).find(u=>u.nationId===seat.nationId)!;Object.assign(ship,seaPoint(map,point));const result=applyCommand(state,seat.id,{id:'same-island-found-'+i,sequence:1,contentVersion:CONTENT_VERSION,payload:{type:'found_port',shipId:ship.id,x:point.x,y:point.y,orientation:0}});assert.equal(result.result.accepted,true,result.result.key);state=result.state}assert.equal(Object.keys(state.settlements).length,4);
 }
});
