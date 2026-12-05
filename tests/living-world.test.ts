import test from 'node:test';
import assert from 'node:assert/strict';
import {CONTENT_VERSION,SCALE,UNITS} from '../packages/content/src/index.ts';
import {MAPS,PIRATE_ISLAND_ID,islandAt,pirateIsland,seaPoint} from '../packages/content/src/maps.ts';
import {applyCommand} from '../packages/simulation/src/commands.ts';
import {economy,advanceTick} from '../packages/simulation/src/systems.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {makeBuilding} from '../packages/simulation/src/state.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {repay,reserveContract,dispatchContract,updateContracts} from '../packages/simulation/src/commerce.ts';
import {spySecurity,updateWorld,unrestFor,portPosition,worldView,loseShip,damagePirate,settlementYield,taxYield,researchYield} from '../packages/simulation/src/living-world.ts';
import {assertInventory} from '../packages/simulation/src/inventory.ts';
import type {CampaignState,CompanyState} from '../packages/simulation/src/types.ts';
import {EventInbox} from '../apps/web/src/campaign/eventInbox.ts';
import {eventText,worldCopy} from '../apps/web/src/campaign/worldCopy.ts';
import {t} from '../apps/web/src/campaign/i18n.ts';

function fixture(){const s=developedCampaign('living-world','Living world','crown_seas',42,'verdant');s.status='running';for(const seat of Object.values(s.seats)){seat.human=true;seat.connected=true}const w=s.world!;w.nextIncident=1e9;w.nextObjective=1e9;w.pirates.nextRaid=1e9;return s}
let sequence=0;
function command(s:CampaignState,payload:unknown,seatId='seat-1'){return applyCommand(s,seatId,{id:`living-command-${++sequence}`,sequence:s.seats[seatId].sequence+1,contentVersion:CONTENT_VERSION,payload})}
function seconds(s:CampaignState,count:number){for(let i=0;i<count;i++){s.time++;s.tick=s.time*20;updateWorld(s)}}
function ship(s:CampaignState,nationId='nation-1'){return Object.values(s.units).find(u=>u.nationId===nationId&&UNITS[u.kind]?.ship)!}

test('new maps add a separate pirate island without changing homeland/resource IDs or legacy coasts',()=>{
 for(const map of Object.values(MAPS)){const p=pirateIsland(map.id);assert.equal(islandAt(map.id,p.x,p.y),map.retired?-1:PIRATE_ISLAND_ID);assert.ok(map.spawns.every(spawn=>Math.hypot(spawn.x-p.x,spawn.y-p.y)>=220));assert.doesNotThrow(()=>seaPoint(map.id,p))}
});
test('only sustained heavy taxes with unhappy citizens cause rebellion, with each stage notified once',()=>{
 const s=fixture(),n=s.nations['nation-1'],homes=Object.values(s.buildings).filter(b=>b.nationId===n.id&&b.kind==='residence'),u=unrestFor(s,s.settlements['settlement-1']);s.time=300;n.tax='high';homes.forEach(h=>h.satisfaction=90);seconds(s,90);assert.equal(u.value,0);
 n.tax='low';homes.forEach(h=>h.satisfaction=20);seconds(s,90);assert.equal(u.value,0);
 n.tax='emergency';seconds(s,410);assert.equal(u.phase,'rebellion');assert.equal(taxYield(s,s.settlements['settlement-1']),0);assert.equal(settlementYield(s,s.settlements['settlement-1'],'sawmill'),.5);
 for(const phase of ['protest','strike','rebellion'])assert.equal(s.events.filter(e=>e.key===`event.unrest_${phase}`&&e.nations.includes(n.id)).length,1);
 n.tax='low';homes.forEach(h=>h.satisfaction=90);seconds(s,300);assert.equal(u.phase,'calm');assert.ok(u.value<1);assert.ok(Object.values(s.buildings).filter(b=>b.kind==='warehouse').every(b=>b.health>=30));
});
test('relief, concessions and suppression have costs, cooldowns and atomic ownership validation',()=>{
 let s=fixture();const settlement=s.settlements['settlement-1'];unrestFor(s,settlement).value=80;const before=JSON.stringify(s),gold=s.nations['nation-1'].gold,food=settlement.inventory.available.bread;
 let r=command(s,{type:'civic_action',settlementId:settlement.id,action:'relief'});assert.ok(r.result.accepted);assert.equal(JSON.stringify(s),before);s=r.state;assert.equal(s.nations['nation-1'].gold,gold-100*SCALE);assert.equal(s.settlements[settlement.id].inventory.available.bread,food-10*SCALE);assert.equal(s.world!.unrest[settlement.id].value,55);
 assert.equal(command(s,{type:'civic_action',settlementId:settlement.id,action:'relief'}).result.key,'error.cooldown');
 r=command(s,{type:'civic_action',settlementId:'settlement-2',action:'negotiate'});assert.equal(r.result.key,'error.owner');assert.equal(r.state.nations['nation-1'].gold,s.nations['nation-1'].gold);
 r=command(s,{type:'civic_action',settlementId:settlement.id,action:'negotiate'});assert.ok(r.result.accepted);assert.equal(taxYield(r.state,r.state.settlements[settlement.id]),.6);assert.equal(command(r.state,{type:'civic_action',settlementId:settlement.id,action:'suppress'}).result.accepted,false);
});
test('specializations and secret societies apply real modifiers and membership remains private',()=>{
 let s=fixture();s.nations['nation-1'].age=2;s=command(s,{type:'specialize',settlementId:'settlement-1',specialization:'agriculture'}).state;assert.equal(settlementYield(s,s.settlements['settlement-1'],'grain_farm'),1.2);assert.equal(settlementYield(s,s.settlements['settlement-1'],'sawmill'),1);
 s=command(s,{type:'society_join',society:'lantern'}).state;assert.equal(researchYield(s,s.settlements['settlement-1']),1.15);assert.equal(command(s,{type:'society_join',society:'tide'}).result.accepted,false);assert.equal(playerView(s,'seat-1').world!.intrigue.society,'lantern');assert.equal(playerView(s,'seat-2').world!.intrigue.society,null);
});
test('spy targets must be discovered, reports are earned privately, and counters improve detection',()=>{
 let s=fixture();s.nations['nation-1'].age=2;s.nations['nation-1'].gold=5000*SCALE;const hall=Object.values(s.buildings).find(b=>b.nationId==='nation-1'&&b.kind==='town_hall')!;hall.level=1;assert.equal(command(s,{type:'spy_mission',targetNationId:'nation-2',kind:'recon'}).result.key,'error.spy_school');hall.level=2;assert.equal(command(s,{type:'spy_mission',targetNationId:'nation-2',kind:'recon'}).result.key,'error.spy_school');s.nations['nation-1'].discoveries.push('secret_service');assert.equal(command(s,{type:'spy_mission',targetNationId:'nation-2',kind:'recon'}).result.key,'error.undiscovered');
 s.lastSeen['nation-1'].discovered={id:'discovered',nationId:'nation-2',kind:'town_hall',x:1,y:1,tick:0};s.prng=1;
 const old=JSON.stringify(s);const issued=command(s,{type:'spy_mission',targetNationId:'nation-2',kind:'recon'});assert.ok(issued.result.accepted);assert.equal(JSON.stringify(s),old);s=issued.state;
 seconds(s,90);assert.equal(Object.values(s.world!.missions)[0].status,'succeeded');assert.equal(worldView(s,'nation-1').intrigue.reports.length,1);assert.equal(worldView(s,'nation-2').intrigue.reports.length,0);assert.equal(worldView(s,'nation-2').missions.length,0);
 s=command(s,{type:'counterspy'},'seat-2').state;assert.ok(s.world!.intrigue['nation-2'].counterspyUntil>s.time);
});
test('bank lending and deposits conserve gold, cannot overdraw reserves or accept a quote twice',()=>{
 let s=fixture();s.nations['nation-1'].age=2;const reserve=s.world!.bank.reserve,gold=s.nations['nation-1'].gold;
 s=command(s,{type:'bank_quote',product:'relief'}).state;const quote=Object.values(s.quotes)[0];s=command(s,{type:'bank_accept',quoteId:quote.id}).state;assert.equal(s.world!.bank.reserve,reserve-500*SCALE);assert.equal(s.nations['nation-1'].gold,gold+500*SCALE);assert.equal(command(s,{type:'bank_accept',quoteId:quote.id}).result.accepted,false);
 const loan=Object.values(s.loans)[0];repay(s,loan,loan.total);assert.equal(s.world!.bank.reserve,reserve);assert.equal(s.nations['nation-1'].gold,gold);
 const bank=makeBuilding(s,'settlement-1','bank',300,300);s.buildings[bank.id]=bank;s=command(s,{type:'bank_charter',charter:'cooperative'}).state;
 const treasury=s.nations['nation-1'].gold,reserveBefore=s.world!.bank.reserve;s=command(s,{type:'bank_deposit',amount:100,withdraw:false}).state;assert.equal(s.world!.bank.deposits['nation-1'],100*SCALE);assert.equal(s.nations['nation-1'].gold,treasury-100*SCALE);assert.equal(s.world!.bank.reserve,reserveBefore+100*SCALE);
 s=command(s,{type:'bank_deposit',amount:100,withdraw:true}).state;assert.equal(s.nations['nation-1'].gold,treasury);assert.equal(s.world!.bank.reserve,reserveBefore);
 s.world!.bank.reserve=1;assert.equal(command(s,{type:'bank_quote',product:'relief'}).result.key,'error.bank_liquidity');
});
test('pirates capture vulnerable merchant ships and preserve plunder without stealing protected inventory',()=>{
 const s=fixture(),u=ship(s);u.cargo={tools:12*SCALE};u.health=5;const cargo={...u.cargo},reserved=s.settlements['settlement-1'].inventory.reserved.tools;loseShip(s,u,true);
 assert.equal(s.units[u.id],undefined);assert.equal(s.world!.pirates.captures,1);assert.equal(s.world!.pirates.plunder.tools,cargo.tools);assert.equal(s.settlements['settlement-1'].inventory.reserved.tools,reserved);assert.equal(Object.values(s.world!.pirates.ships)[0].nationId,'pirates');assert.ok(s.events.some(e=>e.key==='event.ship_captured'));
});
test('pirate losses cancel both outgoing and return cargo accounting exactly once',()=>{
 const s=fixture(),a=s.settlements['settlement-1'],b=s.settlements['settlement-2'],u=ship(s);const c=reserveContract(s,{id:'deal',from:a.nationId,to:b.nationId,fromSettlementId:a.id,toSettlementId:b.id,give:{tools:10*SCALE},take:{fish:5*SCALE},giveGold:0,takeGold:0,revision:1,expires:1000,deadline:1000,repeat:1,status:'accepted'});
 u.x=portPosition(s,a).x;u.y=portPosition(s,a).y;dispatchContract(s,c,u.id);loseShip(s,u,true);assert.equal(c.status,'cargo_lost');assert.equal(a.inventory.outbound.tools,0);assert.equal(b.inventory.inbound.tools,0);assert.equal(a.inventory.inbound.fish,0);assert.equal(b.inventory.reserved.fish,0);assert.equal(s.world!.pirates.plunder.tools,10*SCALE);for(const t of Object.values(s.settlements))assertInventory(t.inventory);
});
test('a captured return carrier removes destination outbound stock and origin inbound stock',()=>{
 const s=fixture(),a=s.settlements['settlement-1'],b=s.settlements['settlement-2'],u=ship(s),initialFish=b.inventory.available.fish;
 const c=reserveContract(s,{id:'return-deal',from:a.nationId,to:b.nationId,fromSettlementId:a.id,toSettlementId:b.id,give:{tools:10*SCALE},take:{fish:5*SCALE},giveGold:0,takeGold:0,revision:1,expires:1000,deadline:1000,repeat:1,status:'accepted'});
 Object.assign(u,portPosition(s,a));dispatchContract(s,c,u.id);Object.assign(u,portPosition(s,b));u.orders=[];u.path=[];updateContracts(s);assert.equal(c.status,'returning');assert.equal(b.inventory.outbound.fish,5*SCALE);
 loseShip(s,u,true);assert.equal(c.status,'cargo_lost');assert.equal(b.inventory.outbound.fish,0);assert.equal(a.inventory.inbound.fish,0);assert.equal(b.inventory.available.fish,initialFish-5*SCALE);assert.equal(s.world!.pirates.plunder.fish,5*SCALE);for(const t of Object.values(s.settlements))assertInventory(t.inventory);
});
test('pirate raids warn players, protect founders and can be ended by attacking the cove',()=>{
 const s=fixture(),p=s.world!.pirates;s.time=900;p.nextRaid=900;const u=ship(s),position=seaPoint(s.config.map,p);u.x=position.x;u.y=position.y;u.health=60;updateWorld(s);assert.ok(p.revealed);assert.equal(Object.keys(p.ships).length,1);assert.ok(s.events.some(e=>e.key==='event.pirate_attack'));
 u.founder=true;const health=u.health;seconds(s,5);assert.equal(u.health,health);damagePirate(s,p.id,p.maxHealth!,'nation-1');assert.ok(p.defeated);const count=Object.keys(p.ships).length;s.time+=1000;updateWorld(s);assert.equal(Object.keys(p.ships).length,count);
});
test('expedition supplies and reward are committed only once and rewards require a physical return',()=>{
 let s=fixture(),u=ship(s);const origin=portPosition(s,s.settlements['settlement-1']);u.x=origin.x;u.y=origin.y;u.cargo={};const site=s.world!.sites[0],before=s.nations['nation-1'].gold;
 s=command(s,{type:'expedition',shipId:u.id,siteId:site.id,approach:'careful'}).state;u=s.units[u.id];let e=Object.values(s.world!.expeditions)[0];assert.ok(e);assert.equal(s.nations['nation-1'].gold,before-150*SCALE);assert.equal(command(s,{type:'order',unitIds:[u.id],order:'move',x:10,y:10}).result.accepted,false);
 u.x=site.x;u.y=site.y;updateWorld(s);assert.equal(e.status,'exploring');seconds(s,90);assert.equal(e.status,'returning');assert.ok((u.cargo.tools??0)>0);const gold=s.nations['nation-1'].gold;u.x=e.origin.x;u.y=e.origin.y;updateWorld(s);assert.equal(e.status,'completed');assert.equal(s.nations['nation-1'].gold,gold+180*SCALE);updateWorld(s);assert.equal(s.nations['nation-1'].gold,gold+180*SCALE);
});
test('commissions are competitive, expire, respect stock and notify every nation',()=>{
 let s=fixture();s.world!.objectives=[{id:'commission',good:'tools',amount:20,reward:200*SCALE,prestige:75,expires:100,claimedBy:null}];const before=s.settlements['settlement-1'].inventory.available.tools;
 let r=command(s,{type:'objective_deliver',objectiveId:'commission',settlementId:'settlement-1'});assert.ok(r.result.accepted);s=r.state;assert.equal(s.settlements['settlement-1'].inventory.available.tools,before-20*SCALE);assert.equal(command(s,{type:'objective_deliver',objectiveId:'commission',settlementId:'settlement-2'},'seat-2').result.key,'error.objective');assert.ok(playerView(s,'seat-2').events.some(e=>e.key==='event.objective_completed'));
});
test('incident decisions are one-use and refugee placement never exceeds home capacity',()=>{
 let s=fixture();s.world!.incidents.push({id:'festival',nationId:'nation-1',settlementId:'settlement-1',kind:'festival',expires:100,status:'open'});unrestFor(s,s.settlements['settlement-1']).value=40;
 const old=JSON.stringify(s),r=command(s,{type:'incident_choice',incidentId:'festival',choice:'accept'});assert.ok(r.result.accepted);assert.equal(JSON.stringify(s),old);s=r.state;assert.equal(s.world!.unrest['settlement-1'].value,20);assert.equal(command(s,{type:'incident_choice',incidentId:'festival',choice:'accept'}).result.key,'error.incident');
});
test('refugees require actual vacancies and cannot overflow residence capacities',()=>{
 let s=fixture();s.world!.incidents.push({id:'refugees',nationId:'nation-1',settlementId:'settlement-1',kind:'refugees',expires:100,status:'open'});
 const homes=Object.values(s.buildings).filter(b=>b.nationId==='nation-1'&&b.kind==='residence');assert.equal(command(s,{type:'incident_choice',incidentId:'refugees',choice:'accept'}).result.key,'error.needs');homes[0].residents=0;homes[1].residents=8;const before=JSON.stringify(s),r=command(s,{type:'incident_choice',incidentId:'refugees',choice:'accept'});assert.ok(r.result.accepted);assert.equal(JSON.stringify(s),before);s=r.state;assert.equal(s.buildings[homes[0].id].residents,10);assert.equal(s.buildings[homes[1].id].residents,10);assert.ok(Object.values(s.buildings).filter(b=>b.kind==='residence').every(b=>b.residents<=10));
});
test('naval attacks on the pirate island work before player war protection expires',()=>{
 let s=fixture(),u=ship(s);u.kind='frigate';s.world!.pirates.revealed=true;Object.assign(u,seaPoint(s.config.map,s.world!.pirates));const p=s.world!.pirates;
 const r=command(s,{type:'order',unitIds:[u.id],order:'attack',targetId:p.id,x:p.x,y:p.y});assert.ok(r.result.accepted,r.result.key);s=r.state;const before=s.world!.pirates.health;s=advanceTick(s);assert.ok(s.world!.pirates.health<before);assert.ok(s.time<1800);
});
test('supply routes preserve source reserves, deliver cargo, and cancel without deleting cargo',()=>{
 let s=fixture();const from=s.settlements['settlement-1'],to=structuredClone(from);to.id='second-port';to.x+=50;to.y+=50;s.settlements[to.id]=to;const port=makeBuilding(s,to.id,'trading_harbor',Object.values(s.buildings).find(b=>b.settlementId===from.id&&b.kind==='trading_harbor')!.x,Object.values(s.buildings).find(b=>b.settlementId===from.id&&b.kind==='trading_harbor')!.y);s.buildings[port.id]=port;
 let u=ship(s);Object.assign(u,portPosition(s,from));u.cargo={};from.inventory.available.bread=45*SCALE;
 const r=command(s,{type:'route_create',shipId:u.id,fromId:from.id,toId:to.id,good:'bread',amount:20,reserve:30});assert.ok(r.result.accepted);s=r.state;u=s.units[u.id];let route=Object.values(s.world!.routes)[0];updateWorld(s);assert.equal(route.leg,'loading');assert.equal(totalCargo(u),0);s.settlements[from.id].inventory.available.bread=60*SCALE;updateWorld(s);assert.equal(route.leg,'outbound');assert.equal(u.cargo.bread,20*SCALE);assert.equal(s.settlements[from.id].inventory.available.bread,40*SCALE);
 const passenger=Object.values(s.units).find(v=>v.nationId==='nation-1'&&v.kind==='caravan')!;passenger.kind='militia';passenger.x=u.x;passenger.y=u.y;u.kind='transport_barge';assert.equal(command(s,{type:'order',unitIds:[passenger.id],order:'load',targetId:u.id,x:Math.floor(u.x),y:Math.floor(u.y)}).result.key,'error.carrier');
 const canceled=command(s,{type:'route_cancel',routeId:route.id});assert.ok(canceled.result.accepted);assert.equal(canceled.state.units[u.id].cargo.bread,20*SCALE);assert.equal(canceled.state.settlements[from.id].inventory.outbound.bread,0);assert.equal(canceled.state.settlements[to.id].inventory.inbound.bread,0);for(const t of Object.values(canceled.state.settlements))assertInventory(t.inventory);
});
function totalCargo(u:CompanyState){return Object.values(u.cargo).reduce((a,b)=>a+b,0)}
test('public projects cannot repeat rewards and veteran specialization cannot be purchased early',()=>{
 let s=fixture(),u=ship(s);assert.equal(command(s,{type:'captain',shipId:u.id,specialization:'navigator',name:'Dawn'}).result.key,'error.captain');u.experience=3;s=command(s,{type:'captain',shipId:u.id,specialization:'navigator',name:'Dawn'}).state;assert.equal(s.units[u.id].captain,'navigator');assert.equal(command(s,{type:'captain',shipId:u.id,specialization:'gunner',name:'Dawn'}).result.accepted,false);
 for(let i=0;i<3;i++){const r=command(s,{type:'public_project',settlementId:'settlement-1',kind:'harbor'});assert.ok(r.result.accepted);s=r.state}assert.equal(Object.values(s.world!.projects)[0].completed,true);assert.equal(command(s,{type:'public_project',settlementId:'settlement-1',kind:'harbor'}).result.key,'error.project');
});
test('new systems replay deterministically across saved snapshots and event IDs deduplicate notifications',()=>{
 const s=fixture();s.world!.nextIncident=1;s.world!.nextObjective=1;const copy=JSON.parse(JSON.stringify(s)) as CampaignState;seconds(s,430);seconds(copy,430);assert.deepEqual(s,copy);
 const inbox=new EventInbox(),view=playerView(s,'seat-1');assert.deepEqual(inbox.update(view),[]);view.events.push({id:'one',tick:20,key:'event.unrest_rebellion',nations:['nation-1'],params:{settlement:'Dawn'}});assert.equal(inbox.update(view).length,1);assert.deepEqual(inbox.update(view),[]);assert.match(eventText('en',view.events.at(-1)!,k=>t('en',k)),/Dawn/);for(const [key,copy]of Object.entries(worldCopy)){assert.ok(copy[0]&&copy[1],key);assert.notEqual(t('tr',key),key)}
});

test('wealth and armed strength make a realm harder to infiltrate, up to a fixed limit',()=>{
 const s=fixture(),n=s.nations['nation-2'];for(const u of Object.values(s.units))if(u.nationId===n.id)delete s.units[u.id];
 n.gold=0;assert.equal(spySecurity(s,n.id),0);n.gold=4000*SCALE;assert.equal(spySecurity(s,n.id),.0625);n.gold=1e9;assert.equal(spySecurity(s,n.id),.125);
 const guard=Object.values(s.units)[0];for(let i=0;i<40;i++)s.units['guard-'+i]={...guard,kind:'militia',id:'guard-'+i,nationId:n.id};assert.equal(spySecurity(s,n.id),.25);
});
test('a captured agent is judged by the captor, and the sender learns of the execution or pays the ransom',()=>{
 const caught=()=>{const s=fixture();s.nations['nation-1'].age=2;s.nations['nation-1'].gold=5000*SCALE;s.nations['nation-1'].discoveries.push('secret_service');Object.values(s.buildings).find(b=>b.nationId==='nation-1'&&b.kind==='town_hall')!.level=2;s.lastSeen['nation-1'].discovered={id:'discovered',nationId:'nation-2',kind:'town_hall',x:1,y:1,tick:0};s.world!.intrigue['nation-2']={society:null,counterspyUntil:1e9,reports:[]};s.nations['nation-2'].gold=1e9;
  let next=command(s,{type:'spy_mission',targetNationId:'nation-2',kind:'recon'}).state;for(let seed=1;;seed++){const trial=structuredClone(next);trial.prng=seed*7919;seconds(trial,90);if(Object.values(trial.world!.missions)[0].status==='caught')return trial}};
 let s=caught();const cell=s.world!.incidents.find(i=>i.kind==='spy')!;assert.equal(cell.nationId,'nation-2');assert.equal(cell.fromNationId,'nation-1');assert.equal(worldView(s,'nation-1').incidents.length,0);assert.equal(worldView(s,'nation-2').incidents[0].from,s.nations['nation-1'].name);
 assert.ok(s.events.some(e=>e.key==='event.spy_captured'&&e.nations[0]==='nation-1'));assert.ok(s.events.some(e=>e.key==='event.spy_caught'&&e.nations[0]==='nation-2'));
 const executed=command(s,{type:'incident_choice',incidentId:cell.id,choice:'accept'},'seat-2').state,told=executed.events.find(e=>e.key==='event.agent_executed')!;assert.deepEqual(told.nations,['nation-1']);assert.equal(told.params!.nation,s.nations['nation-2'].name);assert.equal(command(executed,{type:'incident_choice',incidentId:cell.id,choice:'accept'},'seat-2').result.key,'error.incident');
 const before=s.nations['nation-1'].gold+s.nations['nation-2'].gold,ransomed=command(s,{type:'incident_choice',incidentId:cell.id,choice:'decline'},'seat-2').state;assert.equal(ransomed.nations['nation-1'].gold+ransomed.nations['nation-2'].gold,before);assert.equal(ransomed.nations['nation-2'].gold-s.nations['nation-2'].gold,600*SCALE);assert.deepEqual(ransomed.events.find(e=>e.key==='event.agent_ransomed')!.nations,['nation-1']);
 seconds(s,181);assert.ok(s.events.some(e=>e.key==='event.agent_executed'),'an unanswered case ends in execution');assert.equal(s.world!.incidents.find(i=>i.id===cell.id)!.status,'expired');
});
test('a caught thief is executed or pardoned once, and every new event has copy, art and sound',async()=>{
 let s=fixture();s.world!.incidents.push({id:'thief',nationId:'nation-1',settlementId:'settlement-1',kind:'thief',expires:100,status:'open'});unrestFor(s,s.settlements['settlement-1']).value=40;
 const hanged=command(s,{type:'incident_choice',incidentId:'thief',choice:'accept'}).state;assert.equal(hanged.world!.unrest['settlement-1'].value,34);assert.ok(hanged.events.some(e=>e.key==='event.thief_executed'));assert.equal(command(hanged,{type:'incident_choice',incidentId:'thief',choice:'decline'}).result.key,'error.incident');
 const spared=command(s,{type:'incident_choice',incidentId:'thief',choice:'decline'}).state;assert.equal(spared.nations['nation-1'].gold-s.nations['nation-1'].gold,40*SCALE);
 seconds(s,101);assert.ok(s.events.some(e=>e.key==='event.thief_escaped'));
 const {noticeArt}=await import('../apps/web/src/campaign/eventInbox.ts'),{eventSound}=await import('../apps/web/src/audio/catalog.ts');
 for(const key of ['spy_captured','spy_executed','agent_executed','spy_ransomed','agent_ransomed','incident_thief','theft','thief_executed','thief_pardoned','thief_escaped']){const full='event.'+key;assert.ok(worldCopy[full]?.every(Boolean),full);assert.ok(eventSound(full),full);assert.notEqual(noticeArt({id:'x',tick:0,nations:[],key:full}),'harbor',full)}
});
