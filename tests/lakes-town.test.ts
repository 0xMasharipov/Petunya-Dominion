import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {BUILDINGS,CONTENT_VERSION,RULES_VERSION,SCALE} from '../packages/content/src/index.ts';
import {MAPS,MAP_WIDTH,NEW_MAP_IDS,deposits,islandAt,layoutHarborPoint,settlementAnchor} from '../packages/content/src/maps.ts';
import {mountains,MOUNTAIN_CLEARANCE} from '../packages/content/src/mountains.ts';
import {lakes,campaignLakes,lakeAt,lakeDistance,lakeFootprintBlocked,lakeOutline,LAKE_RULES_VERSION,LAKE_SHORE} from '../packages/content/src/lakes.ts';
import {placementError,applyCommand} from '../packages/simulation/src/commands.ts';
import {previewPlacementError} from '../packages/simulation/src/planning.ts';
import {canTravel,blockedNavigation} from '../packages/simulation/src/navigation.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {Landscape} from '../apps/web/src/campaign/environment.ts';
import {herds} from '../apps/web/src/campaign/wildlife.ts';
import {modularBuilding} from '../apps/web/src/campaign/modular.ts';
import {BUILDING_DESIGNS} from '../apps/web/src/campaign/buildingDesigns.ts';
import {releaseModel} from '../apps/web/src/campaign/resources.ts';
import {defaultHeraldry} from '../packages/content/src/heraldry.ts';
test('every chart has seeded inland lakes clear of towns, harbours, mines and deposits',()=>{
 for(const map of NEW_MAP_IDS)for(const seed of [1,42,977]){
  const all=lakes(map,seed);assert.ok(all.length>=MAPS[map].players,`${map}: a lake on every homeland`);assert.deepEqual(all,lakes(map,seed));
  const marked=deposits(map,seed),peaks=mountains(map),ports=MAPS[map].spawns.map(p=>layoutHarborPoint(map,p)),towns=ports.map(p=>settlementAnchor(map,p));
  for(const lake of all){
   for(let i=0;i<32;i++){const a=i*Math.PI/16,r=lakeOutline(lake,a)+40;assert.equal(islandAt(map,lake.x+Math.cos(a)*r,lake.y+Math.sin(a)*r),lake.island,`${lake.id} lies well inland`)}
   for(const m of peaks)assert.ok(Math.hypot(m.x-lake.x,m.y-lake.y)>m.radius+MOUNTAIN_CLEARANCE+lake.radius*1.4,`${lake.id} clears the mountain`);
   for(const d of marked)assert.ok(Math.hypot(d.x-lake.x,d.y-lake.y)>d.radius+lake.radius*1.4,`${lake.id} leaves ${d.kind} workable`);
   for(const town of towns)assert.ok(Math.hypot(town.x-lake.x,town.y-lake.y)>lake.radius*1.4+30,`${lake.id} leaves room for the capital`);
  }
 }
 assert.notDeepEqual(lakes('crown_seas',42).map(l=>[l.x,l.y]),lakes('crown_seas',43).map(l=>[l.x,l.y]));
 assert.ok(RULES_VERSION>=LAKE_RULES_VERSION);assert.deepEqual(campaignLakes({map:'crown_seas',seed:42,rulesVersion:LAKE_RULES_VERSION-1}),[],'earlier campaigns keep dry land');assert.deepEqual(lakes('verdant_strait',42),[]);
});
test('nothing is built on a lake and land companies march around it',()=>{
 const state=developedCampaign('lakes','Lakes','crown_seas',42,'verdant'),t=state.settlements['settlement-1'],nation=state.nations['nation-1'];state.status='running';nation.age=4;nation.gold=100000*SCALE;t.claimRadius=400;
 const all=campaignLakes(state.config),lake=all.find(l=>l.island===islandAt(state.config.map,t.x,t.y))!;assert.ok(lake);
 for(const kind of ['residence','warehouse','dirt_road','town_square']){
  const point={x:lake.x,y:lake.y};assert.equal(placementError(state,nation.id,t.id,kind,point.x,point.y),'error.lake');assert.equal(previewPlacementError(playerView(state,'seat-1'),t.id,kind,point,0,state.config.map,state.config.seed,all),'error.lake');
  const before=JSON.stringify(state),result=applyCommand(state,'seat-1',{id:'lake-'+kind,sequence:1,contentVersion:CONTENT_VERSION,payload:{type:'build',settlementId:t.id,kind,...point,orientation:0}});assert.equal(result.result.accepted,false);assert.equal(JSON.stringify(state),before);
 }
 // The beach is protected too, but the meadow beside it is ordinary building land.
 const east=Math.ceil(lake.x+lakeOutline(lake,0));assert.ok(lakeFootprintBlocked(all,{x:east,y:lake.y},2,2));assert.equal(lakeFootprintBlocked(all,{x:east+LAKE_SHORE+2,y:lake.y-1},2,2),false);assert.notEqual(placementError(state,nation.id,t.id,'residence',east+LAKE_SHORE+2,lake.y-1),'error.lake');
 assert.ok(lakeFootprintBlocked(all,{x:lake.x-6,y:lake.y-6},12,12),'a large footprint cannot straddle the water');
 state.config.rulesVersion=LAKE_RULES_VERSION-1;assert.notEqual(placementError(state,nation.id,t.id,'residence',lake.x,lake.y),'error.lake');state.config.rulesVersion=RULES_VERSION;
 const soldier=Object.values(state.units).find(u=>u.nationId===nation.id&&!u.founder)??Object.values(state.units)[0],walker={...soldier,kind:'militia'};
 assert.equal(canTravel(state,walker,{x:lake.x,y:lake.y}),false);assert.equal(canTravel(state,walker,{x:east+6,y:lake.y}),true);
 const cell=Math.floor(lake.y/8)*(MAP_WIDTH/8)+Math.floor(lake.x/8);assert.ok(blockedNavigation(state,walker,{x:t.x,y:t.y}).has(cell));assert.ok(lakeAt(all,lake));assert.equal(lakeAt(all,{x:east+4,y:lake.y}),undefined);
});
test('the landscape cuts a basin and a beach, and herds keep out of the water',()=>{
 const all=lakes('crown_seas',42),landscape=new Landscape('crown_seas',42,all),dry=new Landscape('crown_seas',42);
 for(const lake of all){
  const level=landscape.waterLevel(lake);assert.ok(level>0);assert.ok(landscape.height(lake.x,lake.y)<level-1,'the middle is deep');assert.ok(landscape.lakeside(lake.x,lake.y)<0);
  for(let i=0;i<24;i++){const a=i*Math.PI/12,edge=lakeOutline(lake,a),at=(r:number)=>[lake.x+Math.cos(a)*r,lake.y+Math.sin(a)*r] as const;
   const [bx,by]=at(edge+1.5);assert.ok(landscape.height(bx,by)>level,'the beach stands above the water');
   const [wx,wy]=at(edge-2.5);assert.ok(landscape.height(wx,wy)<level,'the shallows lie below it');
   const [fx,fy]=at(edge+12);assert.equal(landscape.height(fx,fy),dry.height(fx,fy),'land beyond the bank is untouched');assert.equal(landscape.lakeside(fx,fy)>9,true);
  }
 }
 assert.equal(dry.lakeside(all[0].x,all[0].y),Infinity);assert.equal(dry.height(all[0].x,all[0].y),dry.profile.height(all[0].x,all[0].y));
 for(const herd of herds(landscape,42,20))assert.ok(all.every(lake=>lakeDistance(lake,herd.x,herd.y)>8),'herds graze beside lakes, not in them');
 releaseModel(landscape.renderedTerrain);releaseModel(dry.renderedTerrain);
});
test('monument, fountain, hedge and town square are separate ornaments with their own shapes',()=>{
 const flag=defaultHeraldry(),height=(kind:string)=>{const model=modularBuilding(kind,1,0,flag)!;assert.ok(model,kind);const size=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()),tags=model.userData.pieces as string[];releaseModel(model);return {y:size.y,x:size.x,tags}};
 for(const [kind,size]of [['statue',[2,2]],['fountain',[2,2]],['hedge',[1,1]],['town_square',[6,6]]] as const){const d=BUILDINGS[kind];assert.deepEqual(d.size,size);assert.equal(d.category,'civic');assert.equal(d.workers,0);assert.equal(d.age,1);assert.equal(BUILDING_DESIGNS[kind].family,'garden');assert.ok(d.name.en&&d.name.tr)}
 const statue=height('statue'),fountain=height('fountain'),hedge=height('hedge'),square=height('town_square');
 assert.ok(statue.tags.includes('monument'));assert.ok(fountain.tags.includes('tiered_fountain'));assert.ok(hedge.tags.includes('clipped_hedge'));
 for(const tag of ['town_square','monument','tiered_fountain'])assert.ok(square.tags.includes(tag),tag);
 assert.ok(statue.y>fountain.y&&fountain.y>hedge.y,'a monument stands over a fountain, a fountain over a hedge');assert.ok(square.y>statue.y,'the column in the square overtops a street monument');assert.ok(square.x>5&&hedge.x<1);
 assert.ok(BUILDINGS.hedge.cost.gold!<BUILDINGS.fountain.cost.gold!&&BUILDINGS.fountain.cost.gold!<BUILDINGS.statue.cost.gold!&&BUILDINGS.statue.cost.gold!<BUILDINGS.town_square.cost.gold!);
});
