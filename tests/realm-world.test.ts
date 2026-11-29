import test from 'node:test';
import assert from 'node:assert/strict';
import {BUILDINGS,GOODS,PRICES,SCALE,CONTENT_VERSION} from '../packages/content/src/index.ts';
import {MAPS,NEW_MAP_IDS,deposits,isLand,islandAt,allocated} from '../packages/content/src/maps.ts';
import {mountains,mountainAt,mountainFootprintBlocked,mountainDeposits,MOUNTAIN_CLEARANCE} from '../packages/content/src/mountains.ts';
import {placementError,applyCommand} from '../packages/simulation/src/commands.ts';
import {constructionAccess,previewPlacementError,WAREHOUSE_BUILD_RADIUS} from '../packages/simulation/src/planning.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {makeBuilding} from '../packages/simulation/src/state.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {economy} from '../packages/simulation/src/systems.ts';
import {pathfind} from '../packages/simulation/src/pathfinding.ts';
import {minimapBounds,minimapPoint,minimapWorld} from '../apps/web/src/campaign/minimapProjection.ts';
import {modularBuilding} from '../apps/web/src/campaign/modular.ts';
import {defaultHeraldry} from '../packages/content/src/heraldry.ts';
import {releaseModel} from '../apps/web/src/campaign/resources.ts';
import * as THREE from 'three';

test('every current island has exactly one mountain and five legal mining aprons',()=>{
 for(const map of NEW_MAP_IDS){const peaks=mountains(map);assert.equal(peaks.length,MAPS[map].islands!.length);assert.equal(new Set(peaks.map(m=>m.island)).size,peaks.length);
  for(const m of peaks){assert.equal(islandAt(map,m.x,m.y),m.island);assert.ok(m.height>10);const sites=mountainDeposits(map).filter(p=>islandAt(map,p.x,p.y)===m.island);assert.deepEqual(sites.map(p=>p.kind).sort(),['coal','gems','gold','iron','stone']);
   for(const p of sites){assert.ok(isLand(map,p.x,p.y));assert.ok(!mountainFootprintBlocked(map,p,4,4),`${map}: ${p.kind} apron`);assert.ok(allocated(map,p.kind,p));assert.ok(Math.hypot(p.x-m.x,p.y-m.y)>m.radius+MOUNTAIN_CLEARANCE)}
  }assert.ok(deposits(map).every(p=>isLand(map,p.x,p.y)));
 }assert.equal(mountains('verdant_strait').length,0,'retired chart geometry stays unchanged');
});
test('the authoritative command and client preview both protect the entire mountain footprint',()=>{
 const state=developedCampaign('mountains','Mountains','crown_seas',42,'verdant'),t=state.settlements['settlement-1'],nation=state.nations['nation-1'];state.status='running';nation.age=4;nation.gold=100000*SCALE;t.claimRadius=300;
 const peak=mountains(state.config.map).find(m=>m.island===islandAt(state.config.map,t.x,t.y))!;
 for(const kind of ['residence','warehouse','dirt_road','coal_mine','gold_mine','gem_mine']){const point={x:peak.x,y:peak.y};assert.equal(placementError(state,nation.id,t.id,kind,point.x,point.y),'error.mountain');assert.equal(previewPlacementError(playerView(state,'seat-1'),t.id,kind,point,0,state.config.map),'error.mountain');const before=JSON.stringify(state),result=applyCommand(state,'seat-1',{id:'mountain-'+kind,sequence:1,contentVersion:CONTENT_VERSION,payload:{type:'build',settlementId:t.id,kind,...point,orientation:0}});assert.equal(result.result.accepted,false);assert.equal(JSON.stringify(state),before)}
 assert.ok(mountainFootprintBlocked(state.config.map,{x:peak.x+peak.radius+9,y:peak.y-2},4,4)===false);assert.ok(mountainFootprintBlocked(state.config.map,{x:peak.x+peak.radius+7,y:peak.y-2},4,4));
});
test('completed own warehouses extend construction, while foreign, ruined, disabled and unfinished ones do not',()=>{
 const state=developedCampaign('warehouse','Warehouse','verdant_strait',42,'verdant'),t=state.settlements['settlement-1'],nation=state.nations['nation-1'];state.status='running';nation.gold=100000*SCALE;let pair:{warehouse:{x:number;y:number};target:{x:number;y:number}}|undefined;
 for(let a=0;a<Math.PI*2&&!pair;a+=.1){const warehouse={x:Math.round(t.x+Math.cos(a)*88),y:Math.round(t.y+Math.sin(a)*88)},target={x:Math.round(t.x+Math.cos(a)*110),y:Math.round(t.y+Math.sin(a)*110)};if(!placementError(state,nation.id,t.id,'warehouse',warehouse.x,warehouse.y)&&placementError(state,nation.id,t.id,'residence',target.x,target.y)==='error.territory'&&[[0,0],[2,0],[0,2],[2,2]].every(([dx,dy])=>isLand(state.config.map,target.x+dx,target.y+dy)))pair={warehouse,target}}
 assert.ok(pair);const hub=makeBuilding(state,t.id,'warehouse',pair.warehouse.x,pair.warehouse.y);state.buildings[hub.id]=hub;assert.equal(WAREHOUSE_BUILD_RADIUS,32);
 assert.equal(placementError(state,nation.id,t.id,'residence',pair.target.x,pair.target.y),null);assert.equal(previewPlacementError(playerView(state,'seat-1'),t.id,'residence',pair.target,0,state.config.map),null);
 for(const patch of [{enabled:false},{health:0},{nationId:'nation-2'},{construction:{total:20,remaining:10,cost:{},gold:0}}]){const before={...hub};Object.assign(hub,patch);assert.equal(placementError(state,nation.id,t.id,'residence',pair.target.x,pair.target.y),'error.territory');Object.assign(hub,before)}
 const other=state.settlements['settlement-2'];assert.equal(constructionAccess(state.config.map,'nation-2',other,[hub],pair.target),false);
});
test('gold mines pay the treasury and gemstones are produced and sell through normal trade',()=>{
 const state=developedCampaign('mining','Mining','verdant_strait',42,'verdant');state.status='running';const t=state.settlements['settlement-1'],n=state.nations['nation-1'];n.age=4;
 const gold=makeBuilding(state,t.id,'gold_mine',t.x+2,t.y+4),gems=makeBuilding(state,t.id,'gem_mine',t.x+8,t.y+4);for(const b of [gold,gems]){b.cycle=29;b.inputBuffer={tools:2*SCALE};state.buildings[b.id]=b}
 const baseline=structuredClone(state);baseline.buildings[gold.id].enabled=false;baseline.buildings[gems.id].enabled=false;economy(baseline);economy(state);
 assert.equal(gold.operating,'working');assert.equal(gems.operating,'working');assert.equal(gold.inputBuffer.tools,SCALE);assert.equal(gems.outputBuffer.gems,2*SCALE);assert.equal(n.gold-baseline.nations[n.id].gold,24*SCALE-Math.floor(4*SCALE/60)-Math.floor(5*SCALE/60));
 assert.ok(GOODS.includes('gems'));assert.equal(PRICES.gems,28);t.inventory.available.gems=2*SCALE;const before=n.gold,result=applyCommand(state,'seat-1',{id:'sell-gems',sequence:1,contentVersion:CONTENT_VERSION,payload:{type:'npc_trade',settlementId:t.id,good:'gems',amount:2,buy:false}});assert.equal(result.result.accepted,true);assert.equal(result.state.nations[n.id].gold-before,Math.floor(2*SCALE*28*.65));
});
test('land routes detour around mountain cores',()=>{
 const map='crown_seas',m=mountains(map)[0],from={x:m.x-m.radius-24,y:m.y},to={x:m.x+m.radius+24,y:m.y},route=pathfind(map,from,to,false);assert.ok(route);assert.ok(route.length>10);for(const p of route)assert.ok(!mountainAt(map,p,2));assert.equal(pathfind(map,from,m,false),null);
});
test('the circular minimap preserves all corners and has an exact click inverse',()=>{
 const bounds=minimapBounds();assert.equal(bounds.width/bounds.height,4/3);
 for(const point of [{x:0,y:0},{x:1536,y:1152},{x:0,y:1152},{x:1536,y:0},{x:800,y:400}]){const pixel=minimapPoint(point);assert.ok(Math.hypot(pixel.x-128,pixel.y-128)<=128);const actual=minimapWorld(pixel)!;assert.ok(Math.abs(actual.x-point.x)<1e-6&&Math.abs(actual.y-point.y)<1e-6)}assert.equal(minimapWorld({x:0,y:0}),null);
});
test('every structural source-mesh surface has finite UVs and an explicit texture material',()=>{
 for(const kind of Object.keys(BUILDINGS)){const group=modularBuilding(kind,1,0,defaultHeraldry());if(!group)continue;let surfaces=0;group.traverse(o=>{if(o instanceof THREE.Mesh&&o.userData.surface){surfaces++;assert.ok(o.geometry.attributes.uv,kind);assert.equal(o.geometry.attributes.uv.count,o.geometry.attributes.position.count);assert.ok(Array.from(o.geometry.attributes.uv.array).every(Number.isFinite),kind)}});assert.ok(surfaces,kind);releaseModel(group)}
});

test('bots extend a warehouse chain to reach a remote mountain seam',async()=>{
 const {planAI}=await import('../packages/simulation/src/ai.ts');let state=developedCampaign('mountain-ai','Mountain AI','twin_empires',42,'verdant');state.status='running';const t=state.settlements['settlement-1'],n=state.nations['nation-1'],seat=state.seats['seat-1'];n.gold=100000*SCALE;n.research=0;seat.profile='merchant';for(const good of GOODS)t.inventory.available[good]=100*SCALE;
 const port=Object.values(state.buildings).find(b=>b.nationId===n.id&&b.kind==='trading_harbor')!,fish=makeBuilding(state,t.id,'fishing_hut',port.x,port.y);state.buildings[fish.id]=fish;let reached=false,expansions=0;
 for(let i=0;i<40;i++){state.time+=61;const action=planAI(state,state.seats['seat-1']);assert.ok(action);assert.ok(['build','npc_trade','toggle'].includes(action.type),action.type);const before=new Set(Object.keys(state.buildings)),result=applyCommand(state,'seat-1',{id:'ai-mountain-'+i,sequence:state.seats['seat-1'].sequence+1,contentVersion:CONTENT_VERSION,payload:action});assert.ok(result.result.accepted,result.result.key);state=result.state;if(action.type!=='build')continue;assert.ok(['warehouse','coal_mine'].includes(action.kind),action.kind);for(const b of Object.values(state.buildings))if(!before.has(b.id))b.construction=null;if(action.kind==='coal_mine'){reached=true;break}expansions++}
 assert.ok(reached,'AI must reach a legal mountain apron through normal warehouse coverage');assert.ok(expansions>0&&expansions<24);
});
