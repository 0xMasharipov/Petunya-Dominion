import test from 'node:test';
import assert from 'node:assert/strict';
import {BUILDINGS,CONTENT_VERSION,GOODS,SCALE} from '../packages/content/src/index.ts';
import {isLand} from '../packages/content/src/maps.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {makeBuilding} from '../packages/simulation/src/state.ts';
import {applyCommand} from '../packages/simulation/src/commands.ts';
import {roadLine} from '../packages/simulation/src/roads.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {stockAlerts,StockMonitor} from '../apps/web/src/campaign/stockAlerts.ts';
import {PeopleBatch,villagerRoutes,villagerPose} from '../apps/web/src/campaign/people.ts';

function fixture(){const state=developedCampaign('visuals','Visuals','verdant_strait',42,'verdant');return {state,view:playerView(state,'seat-1')}}
test('stock advice combines edible reserves, excludes bonded stock and irrelevant future goods',()=>{
 const {view}=fixture(),s=view.settlements[0];s.inventory.available.fish=0;s.inventory.available.bread=0;s.inventory.available.meat=20*SCALE;
 assert.ok(!stockAlerts(view).some(a=>a.food));assert.ok(!stockAlerts(view).some(a=>a.good==='fuel'));
 s.inventory.available.meat=0;s.inventory.reserved.fish=100*SCALE;s.inventory.collateral.bread=100*SCALE;
 const food=stockAlerts(view).find(a=>a.food)!;assert.equal(food.severity,'empty');assert.equal(food.amount,0);assert.equal(food.producer,'fishing_hut');
 s.inventory.inbound.fish=5*SCALE;assert.equal(stockAlerts(view).find(a=>a.food)?.reason,'incoming');
});
test('advice identifies disabled, disconnected, understaffed and missing-input producers, with settlement isolation',()=>{
 const {view}=fixture(),s=view.settlements[0],sawmill=view.buildings.find(b=>b.kind==='sawmill')!;s.inventory.available.planks=2*SCALE;
 for(const status of ['transport','workers','input','funds','working']){sawmill.operating=status;const alert=stockAlerts(view).find(a=>a.good==='planks')!;assert.equal(alert.reason,status==='working'?'expand':status);assert.equal(alert.buildingId,sawmill.id)}
 sawmill.enabled=false;assert.equal(stockAlerts(view).find(a=>a.good==='planks')?.reason,'idle');
 const clone=structuredClone(s);clone.id='second';clone.name='Second island';clone.inventory.available.planks=100*SCALE;view.settlements.push(clone);
 assert.equal(stockAlerts(view).filter(a=>a.good==='planks').length,1);
 view.settlements=[];assert.deepEqual(stockAlerts(view),[]);
});
test('recent depletion warns before fixed reserves, and monitor resets across campaigns and recovery',()=>{
 const {view}=fixture(),s=view.settlements[0],monitor=new StockMonitor();s.inventory.available.planks=100*SCALE;view.time=0;monitor.update(view);
 view.time=30;s.inventory.available.planks=60*SCALE;const warning=monitor.update(view).find(a=>a.good==='planks')!;assert.equal(warning.secondsLeft,45);assert.equal(warning.severity,'critical');
 s.inventory.available.tools=0;assert.equal(monitor.update(view).find(a=>a.good==='tools')?.severity,'empty');
 view.id='other-campaign';assert.ok(!monitor.update(view).some(a=>a.good==='planks'));
 view.time=10;assert.ok(!monitor.update(view).some(a=>a.good==='planks'));
 s.inventory.available.planks=500*SCALE;assert.ok(!monitor.update(view).some(a=>a.good==='planks'));
});
test('local home class and industry input demand enable zero-stock goods without warning on all 32 goods',()=>{
 const {state,view}=fixture(),s=view.settlements[0];for(const g of GOODS)s.inventory.available[g]=100*SCALE;
 const home=view.buildings.find(b=>b.kind==='residence')!;home.residenceClass=3;for(const g of ['garments','medicine','newspapers'] as const)s.inventory.available[g]=0;
 const bakery=makeBuilding(state,s.id,'bakery',s.x+30,s.y+30);view.buildings.push(bakery);s.inventory.available.flour=0;
 const alerts=stockAlerts(view);assert.ok(alerts.some(a=>a.good==='flour'));assert.ok(alerts.some(a=>a.good==='newspapers'&&a.reason==='locked'));
 assert.ok(!alerts.some(a=>a.good==='beer'));
});
test('villagers stay on land, avoid building footprints and use bounded orthogonal routes',()=>{
 const {view}=fixture(),routes=villagerRoutes(view,5);assert.equal(routes.length,5);
 for(const route of routes){assert.ok(route.points.length>1);for(const [i,p] of route.points.entries()){
  assert.ok(isLand(view.config.map,p.x,p.y));
  assert.ok(!view.buildings.some(b=>{if(['dirt_road','paved_road','bridge','railway'].includes(b.kind))return false;const size=BUILDINGS[b.kind].size;return p.x>=b.x&&p.x<b.x+size[b.orientation?1:0]&&p.y>=b.y&&p.y<b.y+size[b.orientation?0:1]}));
  if(i)assert.equal(Math.abs(p.x-route.points[i-1].x)+Math.abs(p.y-route.points[i-1].y),1);
 }
 for(const time of [0,5,30,100]){const p=villagerPose(route,time);assert.ok(Number.isFinite(p.x+p.y+p.yaw));assert.ok(route.points.some(a=>Math.hypot(a.x-p.x,a.y-p.y)<=1))}}
 view.buildings.forEach(b=>b.residents=0);assert.deepEqual(villagerRoutes(view),[]);
});
test('low-poly people share instanced body parts and produce finite animated poses',()=>{
 for(const soldier of [false,true]){const batch=new PeopleBatch(8,soldier);batch.begin(8);for(let i=0;i<8;i++)batch.person(i,i,0,2,Math.PI/4,3,true,i,'#547b55');batch.finish();assert.ok(batch.group.children.length<16);for(const mesh of batch.group.children){assert.equal((mesh as import('three').InstancedMesh).count,8);assert.ok(Array.from((mesh as import('three').InstancedMesh).instanceMatrix.array).every(Number.isFinite))}}
});
test('dragged roads form a connected authoritative stroke and existing tiles are not charged twice',()=>{
 const {state,view}=fixture(),s=view.settlements[0];state.status='running';
 const tiles=roadLine({x:s.x+14,y:s.y+15},{x:s.x+18,y:s.y+18}),payload={type:'road_stroke',settlementId:s.id,kind:'dirt_road',tiles};
 const before=JSON.stringify(state),result=applyCommand(state,'seat-1',{id:'visual-road-stroke-1',sequence:1,contentVersion:CONTENT_VERSION,payload});
 assert.equal(result.result.accepted,true,result.result.key);assert.equal(JSON.stringify(state),before);
 assert.equal(state.nations[view.nation.id].gold-result.state.nations[view.nation.id].gold,tiles.length*SCALE);
 const repeated=applyCommand(result.state,'seat-1',{id:'visual-road-stroke-2',sequence:2,contentVersion:CONTENT_VERSION,payload});
 assert.equal(repeated.result.accepted,true);assert.equal(repeated.state.nations[view.nation.id].gold,result.state.nations[view.nation.id].gold);
});
test('a road stroke with insufficient funds rolls back every tile and debit',()=>{
 const {state,view}=fixture(),s=view.settlements[0];state.status='running';state.nations[view.nation.id].gold=SCALE;
 const before=JSON.stringify(state),result=applyCommand(state,'seat-1',{id:'visual-road-rollback',sequence:1,contentVersion:CONTENT_VERSION,payload:{type:'road_stroke',settlementId:s.id,kind:'dirt_road',tiles:roadLine({x:s.x+14,y:s.y+15},{x:s.x+18,y:s.y+15})}});
 assert.equal(result.result.accepted,false);assert.equal(result.result.key,'error.gold');assert.equal(JSON.stringify(state),before);assert.deepEqual(result.state.buildings,state.buildings);assert.equal(result.state.nations[view.nation.id].gold,SCALE);
});
