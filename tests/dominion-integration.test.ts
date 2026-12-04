import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {BUILDINGS,CONTENT_VERSION,SCALE,providesService} from '../packages/content/src/index.ts';
import {ROAD_LIGHT_COST,roadLightAt} from '../packages/content/src/roadLighting.ts';
import {dominionBuildingAsset} from '../apps/web/src/campaign/dominionAssets.ts';
import {ModelLibrary} from '../apps/web/src/campaign/models.ts';
import {FARM_ANIMALS} from '../apps/web/src/campaign/farmAnimals.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {applyCommand} from '../packages/simulation/src/commands.ts';
import {makeBuilding} from '../packages/simulation/src/state.ts';
import {economy} from '../packages/simulation/src/systems.ts';
import type {CampaignState} from '../packages/simulation/src/types.ts';
let serial=0;
function issue(s:CampaignState,payload:unknown){return applyCommand(s,'seat-1',{id:'dominion-'+ ++serial,sequence:s.seats['seat-1'].sequence+1,contentVersion:CONTENT_VERSION,payload})}
test('selected residence and civic models follow the requested levels and variants',()=>{
 assert.equal(dominionBuildingAsset('residence')?.id,'half-timbered-townhouse');assert.equal(dominionBuildingAsset('residence',2,0,0)?.id,'tall-half-timbered-house');assert.equal(dominionBuildingAsset('residence',2,0,1)?.id,'alpine-tavern-inn');assert.equal(dominionBuildingAsset('residence',3)?.id,'coral-townhouse');
 assert.ok(dominionBuildingAsset('residence',2)!.fitScale>dominionBuildingAsset('residence',1)!.fitScale);assert.ok(dominionBuildingAsset('residence',3)!.fitScale>dominionBuildingAsset('residence',2)!.fitScale);
 assert.equal(dominionBuildingAsset('town_hall',1),null);assert.equal(dominionBuildingAsset('town_hall',2)?.id,'historic-town-hall');assert.equal(dominionBuildingAsset('trading_harbor',1)?.id,'working-harbor');assert.equal(dominionBuildingAsset('trading_harbor',2)?.id,'working-harbor');
 assert.equal(dominionBuildingAsset('university')?.id,'clocktower-courtyard-academy');assert.equal(dominionBuildingAsset('parliament')?.id,'domed-gothic-cathedral');assert.equal(dominionBuildingAsset('barracks')?.id,'stonekeep-castle');assert.equal(dominionBuildingAsset('royal_pavilion')?.id,'blue-and-gold-domed-pavilion');
 assert.equal(dominionBuildingAsset('cattle_farm')?.id,'thatched-livestock-pen');assert.equal(dominionBuildingAsset('sheep_farm')?.id,'thatched-livestock-pen');assert.equal(FARM_ANIMALS.cattle_farm.kind,'cow');assert.equal(FARM_ANIMALS.sheep_farm.kind,'sheep');
});
test('the model cache keeps multiple levels and house variants distinct',async()=>{
 const library=new ModelLibrary(),loads:string[]=[];Object.assign(library,{loader:{loadAsync:async(url:string)=>{loads.push(url);const scene=new THREE.Group();scene.add(new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial()));return {scene}}}});
 const [a,b,c,d]=await Promise.all([library.meshyBuilding('residence',1),library.meshyBuilding('residence',2,0,0),library.meshyBuilding('residence',2,0,1),library.meshyBuilding('residence',1)]);
 assert.ok(a&&b&&c&&d);assert.equal(loads.length,3);assert.notEqual(a,d);assert.equal(a.userData.dominionModel,d.userData.dominionModel);assert.notEqual(b.userData.dominionModel,c.userData.dominionModel);library.dispose();
});
test('church tiers have distinct costs and footprints, and a bazaar provides real market service',()=>{
 assert.equal(BUILDINGS.chapel.age,1);assert.ok(BUILDINGS.small_church.cost.gold!<BUILDINGS.church.cost.gold!);assert.ok(BUILDINGS.small_church.size[0]*BUILDINGS.small_church.size[1]<BUILDINGS.church.size[0]*BUILDINGS.church.size[1]);assert.equal(BUILDINGS.mosque.happinessBonus,6);assert.equal(providesService('bazaar_square','marketplace'),true);assert.deepEqual(BUILDINGS.bazaar_square.size,[10,8]);
});
test('road lanterns charge only once, persist through upgrades and survive save serialization',()=>{
 let s=developedCampaign('lanterns','Lanterns','crown_seas',42,'verdant');s.status='running';const t=s.settlements['settlement-1'],road=Object.values(s.buildings).find(b=>b.settlementId===t.id&&b.kind==='dirt_road'&&roadLightAt(b))!,tiles=Array.from({length:4},(_,i)=>({x:road.x+i,y:road.y}));const gold=s.nations['nation-1'].gold,planks=t.inventory.available.planks;
 let result=issue(s,{type:'road_stroke',settlementId:t.id,kind:'dirt_road',tiles,lighting:true});assert.equal(result.result.accepted,true);s=result.state;assert.equal(s.nations['nation-1'].gold,gold-ROAD_LIGHT_COST.gold*SCALE);assert.equal(s.settlements[t.id].inventory.available.planks,planks-ROAD_LIGHT_COST.planks*SCALE);assert.equal(Object.values(s.buildings).filter(b=>b.roadLights).length,1);
 result=issue(s,{type:'road_stroke',settlementId:t.id,kind:'dirt_road',tiles,lighting:true});assert.equal(result.result.accepted,true);s=result.state;assert.equal(s.nations['nation-1'].gold,gold-ROAD_LIGHT_COST.gold*SCALE);
 result=issue(s,{type:'road_stroke',settlementId:t.id,kind:'cobblestone_road',tiles:[{x:road.x,y:road.y}],lighting:true});assert.equal(result.result.accepted,true);s=result.state;const upgraded=Object.values(s.buildings).find(b=>b.x===road.x&&b.y===road.y)!;assert.equal(upgraded.kind,'cobblestone_road');assert.equal(upgraded.roadLights,true);assert.equal(s.nations['nation-1'].gold,gold-(ROAD_LIGHT_COST.gold+3)*SCALE);assert.equal(JSON.parse(JSON.stringify(s)).buildings[upgraded.id].roadLights,true);
});
test('an unaffordable lantern rolls back the entire stroke without changing roads',()=>{
 const s=developedCampaign('no-lanterns','Lanterns','crown_seas',42,'verdant');s.status='running';s.nations['nation-1'].gold=SCALE;const road=Object.values(s.buildings).find(b=>b.settlementId==='settlement-1'&&b.kind==='dirt_road'&&roadLightAt(b))!,before=JSON.stringify(s.buildings),result=issue(s,{type:'road_stroke',settlementId:road.settlementId,kind:'dirt_road',tiles:[{x:road.x,y:road.y}],lighting:true});assert.equal(result.result.accepted,false);assert.equal(JSON.stringify(result.state.buildings),before);assert.equal(result.state.nations['nation-1'].gold,SCALE);
});
test('worship and landmark satisfaction bonuses use the strongest nearby active amenity',()=>{
 const base=developedCampaign('amenities','Amenities','crown_seas',42,'verdant');base.status='running';base.nations['nation-1'].tax='emergency';const home=Object.values(base.buildings).find(b=>b.settlementId==='settlement-1'&&b.kind==='residence')!,blessed=structuredClone(base);for(const kind of ['chapel','church']){const b=makeBuilding(blessed,home.settlementId,kind,home.x+2,home.y+2);blessed.buildings[b.id]=b}
 economy(base);economy(blessed);assert.equal(blessed.buildings[home.id].satisfaction,Math.min(100,base.buildings[home.id].satisfaction+8));
});
