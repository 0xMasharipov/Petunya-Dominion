import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BUILDINGS,CONTENT_VERSION,GOODS,SCALE,UNITS} from '../../content/src/index.ts';
import {startingLoadout} from '../../content/src/starts.ts';
import {MAPS,MAP_WIDTH,MAP_HEIGHT,harborPoint,isLand,islandAt,resourceIslands,seaPoint,type MapId} from '../../content/src/maps.ts';
import {createCampaign,makeBuilding} from '../src/state.ts';
import {advanceTick,economy} from '../src/systems.ts';
import {applyCommand} from '../src/commands.ts';
import {armyCommandCapacity,buildingTransform,previewPlacementError} from '../src/planning.ts';
import {residenceTaxPerMinute,satisfactionScore} from '../src/citizens.ts';
import {developedCampaign} from './fixtures.ts';
import type {CampaignState} from '../src/types.ts';
let next=0;
function command(s:CampaignState,seatId:string,payload:unknown){return applyCommand(s,seatId,{id:`ship-rules-${++next}`,sequence:s.seats[seatId].sequence+1,contentVersion:CONTENT_VERSION,payload})}
function voyage(map:MapId='verdant_strait') {const s=createCampaign('voyage','Voyage',map,42,'verdant');s.status='running';for(const seat of Object.values(s.seats)){seat.human=true;seat.connected=true}return s}
function found(map:MapId='verdant_strait') {const s=voyage(map),ship=Object.values(s.units).find(u=>u.nationId==='nation-1')!,port=harborPoint(map,ship);const result=command(s,'seat-1',{type:'found_port',shipId:ship.id,...port,orientation:0});assert.equal(result.result.accepted,true);return result.state}
function completedPort() {let s=found();const port=Object.values(s.buildings)[0],duration=Math.ceil(port.construction!.total*20)+1;for(let tick=0;tick<duration;tick++)s=advanceTick(s);return s}

test('every starting age and supply preset begins with exactly one equally loaded ship per nation',()=>{
 for(const map of Object.keys(MAPS) as MapId[])for(const age of [1,2,3,4])for(const supply of ['lean','standard','abundant'] as const){
  const s=createCampaign('starts','Starts',map,99,'azure','normal',age,supply),expected=startingLoadout(age,supply);
  assert.equal(Object.keys(s.units).length,MAPS[map].players);assert.equal(Object.keys(s.buildings).length,0);assert.equal(Object.keys(s.settlements).length,0);
  assert.equal(s.config.startingAge,age);assert.equal(s.config.startingResources,supply);
  for(const nation of Object.values(s.nations)){
   const ships=Object.values(s.units).filter(u=>u.nationId===nation.id);assert.equal(ships.length,1);assert.equal(ships[0].kind,'merchant_schooner');assert.equal(ships[0].founder,true);
   assert.deepEqual(ships[0].cargo,expected.goods);assert.equal(nation.gold,expected.gold);assert.equal(nation.age,age);assert.deepEqual(nation.population,[0,0,0,0]);assert.ok(!isLand(map,ships[0].x,ships[0].y));
  }
 }
});

test('founding a port transfers its actual cargo once, reserves construction costs, and leaves town planning to the player',()=>{
 const original=voyage(),ship=Object.values(original.units).find(u=>u.nationId==='nation-1')!,point=harborPoint(original.config.map,ship),cargo={...ship.cargo},request={id:'found-port-once',sequence:1,contentVersion:CONTENT_VERSION,payload:{type:'found_port',shipId:ship.id,...point,orientation:0}};
 const result=applyCommand(original,'seat-1',request);assert.equal(result.result.accepted,true);const s=result.state,t=s.settlements['settlement-1'];
 assert.equal(Object.keys(s.buildings).length,1);assert.equal(Object.values(s.buildings)[0].kind,'trading_harbor');assert.ok(Object.values(s.buildings)[0].construction);
 assert.equal(Object.values(s.units).filter(u=>u.nationId==='nation-1').length,1);assert.deepEqual(s.units[ship.id].cargo,{});assert.equal(s.units[ship.id].founder,false);
 for(const good of GOODS)assert.equal(t.inventory.available[good]+t.inventory.reserved[good],cargo[good]??0);
 assert.equal(s.nations['nation-1'].gold,original.nations['nation-1'].gold-(BUILDINGS.trading_harbor.cost.gold??0)*SCALE);
 assert.equal(applyCommand(s,'seat-1',request).state,s);assert.equal(Object.keys(original.settlements).length,0);
 assert.equal(command(s,'seat-1',{type:'found_port',shipId:ship.id,...point,orientation:0}).result.accepted,false);
});

test('ports require ownership, a nearby ship, an unclaimed major-island coast and a valid footprint',()=>{
 const s=voyage(),ship=Object.values(s.units).find(u=>u.nationId==='nation-1')!,port=harborPoint(s.config.map,ship);
 assert.equal(command(s,'seat-2',{type:'found_port',shipId:ship.id,...port}).result.key,'error.founding_ship');
 const minor=resourceIslands(s.config.map)[0];assert.equal(command(s,'seat-1',{type:'found_port',shipId:ship.id,x:minor.x,y:minor.y}).result.key,'error.starting_island');
 const founded=command(s,'seat-1',{type:'found_port',shipId:ship.id,...port}).state,other=Object.values(founded.units).find(u=>u.nationId==='nation-2')!;
 Object.assign(other,seaPoint(s.config.map,port));assert.equal(command(founded,'seat-2',{type:'found_port',shipId:other.id,...port}).result.key,'error.territory');
});

test('civic buildings reserve an inland district while houses can occupy the quarter between it and the port',()=>{
 let s=completedPort();const t=s.settlements['settlement-1'],port=Object.values(s.buildings)[0];
 const tooClose={type:'build',kind:'town_hall',settlementId:t.id,x:port.x+6,y:port.y+6};assert.equal(command(s,'seat-1',tooClose).result.key,'error.district');
 s=command(s,'seat-1',{type:'build',kind:'town_hall',settlementId:t.id,x:t.x,y:t.y}).state;assert.ok(Object.values(s.buildings).some(b=>b.kind==='town_hall'));
 assert.equal(command(s,'seat-1',{type:'build',kind:'general_store',settlementId:t.id,x:t.x+8,y:t.y+1}).result.key,'error.civic_spacing');
 const house={x:Math.round((t.x+port.x)/2),y:Math.round((t.y+port.y)/2)};
 const built=command(s,'seat-1',{type:'build',kind:'residence',settlementId:t.id,...house});assert.equal(built.result.accepted,true);
 const issue=previewPlacementError({nation:s.nations['nation-1'],settlements:Object.values(s.settlements),buildings:Object.values(s.buildings)},t.id,'town_hall',{x:port.x+6,y:port.y+6},0,s.config.map);assert.equal(issue,'error.district');
});

test('citizen satisfaction and population class directly determine tax earnings',()=>{
 assert.ok(residenceTaxPerMinute(20,1,35,'balanced','verdant')<residenceTaxPerMinute(20,1,90,'balanced','verdant'));
 assert.equal(residenceTaxPerMinute(20,1,0,'balanced','verdant'),0);
 assert.ok(residenceTaxPerMinute(20,2,90,'balanced','verdant')>residenceTaxPerMinute(20,0,90,'balanced','verdant'));
 assert.ok(satisfactionScore(true,4,4,1,1,'balanced')>satisfactionScore(false,2,4,0,1,'balanced'));
 const rich=developedCampaign('needs','Needs','verdant_strait',42,'verdant'),poor=structuredClone(rich);rich.time=poor.time=1;
 const t=poor.settlements['settlement-1'];t.inventory.available.fish=0;t.inventory.available.bread=0;t.inventory.available.meat=0;
 economy(rich);economy(poor);
 assert.ok(poor.nations['nation-1'].happiness<rich.nations['nation-1'].happiness);assert.ok(poor.nations['nation-1'].taxIncome<rich.nations['nation-1'].taxIncome);
});

test('occupied homes expand the army limit and recruitment cannot bypass the available population',()=>{
 let s=completedPort();const t=s.settlements['settlement-1'],barracks=makeBuilding(s,t.id,'barracks',t.x+12,t.y+12);s.buildings[barracks.id]=barracks;
 const recruit={type:'recruit',kind:'militia',settlementId:t.id};assert.equal(command(s,'seat-1',recruit).result.key,'error.unit_cap');
 const home=makeBuilding(s,t.id,'residence',t.x-10,t.y);s.buildings[home.id]=home;assert.equal(armyCommandCapacity(Object.values(s.buildings),'nation-1'),1);
 const first=command(s,'seat-1',recruit);assert.equal(first.result.accepted,true);s=first.state;assert.equal(command(s,'seat-1',recruit).result.key,'error.unit_cap');
 const secondHome=makeBuilding(s,t.id,'residence',t.x-14,t.y);s.buildings[secondHome.id]=secondHome;assert.equal(command(s,'seat-1',recruit).result.accepted,true);
});

test('an accepted alliance ends an existing war and prevents a new war until the alliance is ended',()=>{
 let s=voyage();s.time=1800;s.nations['nation-1'].wars=['nation-2'];s.nations['nation-2'].wars=['nation-1'];
 s=command(s,'seat-1',{type:'treaty_offer',targetNationId:'nation-2',kind:'alliance',duration:900}).state;const id=Object.keys(s.treaties)[0];s=command(s,'seat-2',{type:'treaty_accept',treatyId:id}).state;
 assert.deepEqual(s.nations['nation-1'].wars,[]);assert.deepEqual(s.nations['nation-2'].wars,[]);assert.equal(command(s,'seat-1',{type:'war',targetNationId:'nation-2'}).result.key,'error.treaty');
 s=command(s,'seat-1',{type:'treaty_end',treatyId:id}).state;assert.equal(command(s,'seat-1',{type:'war',targetNationId:'nation-2'}).result.accepted,true);
});

test('resource islands have distinct copper and oil deposits and homelands remain substantially larger',()=>{
 for(const map of Object.keys(MAPS) as MapId[]){const count=new Map<number,number>();for(let y=0;y<MAP_HEIGHT;y+=4)for(let x=0;x<MAP_WIDTH;x+=4){const island=islandAt(map,x,y);if(island>=0)count.set(island,(count.get(island)??0)+1)}const special=resourceIslands(map);assert.deepEqual(special.map(p=>p.resource),['copper','oil']);
  const largestResource=Math.max(...special.map(p=>count.get(p.id)??0));for(const [id,area]of count)if(id!==100&&!special.some(p=>p.id===id))assert.ok(area>largestResource*(MAPS[map].retired?12:5),map+': homeland '+id);
 }
});
test('each major island supports all four players with separate legal founding claims',()=>{
 const sites={verdant_strait:[[[240,60],[280,704],[64,392],[452,352]],[[744,60],[784,704],[568,392],[956,352]]],iron_crescent:[[[68,192],[952,220],[512,64],[292,280]],[[68,544],[952,572],[504,704],[728,492]]]};
 for(const map of Object.keys(sites) as (keyof typeof sites)[])for(const [island,ports]of sites[map].entries()){
  let s=voyage(map);
  for(const [index,site]of ports.entries()){const {x,y}=harborPoint(map,{x:site[0],y:site[1]});
   const seatId=`seat-${index+1}`,nationId=s.seats[seatId].nationId,ship=Object.values(s.units).find(u=>u.nationId===nationId)!;
   Object.assign(ship,seaPoint(map,{x,y}));const result=command(s,seatId,{type:'found_port',shipId:ship.id,x,y});
   assert.equal(result.result.accepted,true,`${map} island ${island}, player ${index+1}: ${result.result.key}`);s=result.state;
  }
  assert.equal(Object.keys(s.settlements).length,4);for(const town of Object.values(s.settlements))assert.equal(islandAt(map,town.x,town.y),island);
 }
});

test('all building rotations stay centered on their reserved rectangular footprint',()=>{
 for(const kind of Object.keys(BUILDINGS))for(const orientation of [0,1]){const b={kind,x:200,y:300,orientation},transform=buildingTransform(b);assert.equal(transform.centerX-transform.width/2,b.x);assert.equal(transform.centerZ-transform.depth/2,b.y);assert.equal(transform.width,BUILDINGS[kind].size[orientation?1:0]);assert.equal(transform.depth,BUILDINGS[kind].size[orientation?0:1]);}
});

test('every commodity has a compact generated icon with PNG alpha',async()=>{
 for(const good of GOODS){const bytes=await readFile(new URL(`../../../apps/web/public/assets/campaign/goods/${good}.png`,import.meta.url));assert.equal(bytes.readUInt32BE(16),128);assert.equal(bytes.readUInt32BE(20),128);assert.ok(bytes[25]===6||bytes[25]===4||bytes.includes(Buffer.from('tRNS')),`${good} must retain alpha`);assert.ok(bytes.length<50_000)}
});

test('trade caravans become recruitable at a warehouse after the one-ship start',()=>{
 let s=completedPort();const t=s.settlements['settlement-1'],warehouse=makeBuilding(s,t.id,'warehouse',t.x+12,t.y+12);s.buildings[warehouse.id]=warehouse;
 const recruited=command(s,'seat-1',{type:'recruit',kind:'caravan',settlementId:t.id});assert.equal(recruited.result.accepted,true);s=recruited.state;
 assert.equal(Object.values(s.units).filter(u=>u.nationId==='nation-1'&&u.kind==='caravan').length,1);assert.equal(s.nations['nation-1'].population.reduce((a,b)=>a+b,0),0);
});

test('improving a house increases its population capacity without changing its footprint',async()=>{
 const {residenceCapacity}=await import('../src/citizens.ts');assert.equal(residenceCapacity({residenceClass:0,level:1}),10);assert.equal(residenceCapacity({residenceClass:0,level:2}),13);assert.equal(residenceCapacity({residenceClass:0,level:3}),17);assert.equal(residenceCapacity({residenceClass:3,level:3}),68);
});
