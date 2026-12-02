import {developedCampaign as createCampaign} from './fixtures.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {CONTENT_VERSION,SCALE,GOODS,BUILDINGS,TECHNOLOGIES,UNITS,PRICES} from '../../content/src/index.ts';
import {MAPS,MAP_WIDTH,MAP_HEIGHT,settlementAnchor,isLand,islandAt,isShore,harborPoint,layoutHarborPoint,deposits,type MapId} from '../../content/src/maps.ts';
import {applyCommand,advanceTick,playerView,setConnected,assertInventory,fixed,add,updateVision,makeBuilding,visible} from '../src/index.ts';
import {updateContracts,updateLoans,repay,reserveContract,dispatchContract,cancelContract} from '../src/commerce.ts';
import {pathfind} from '../src/pathfinding.ts';
import {encode,decode} from '../../protocol/src/msgpack.ts';
import type {CampaignState} from '../src/types.ts';
import {planAI} from '../src/ai.ts';
function state(){const s=createCampaign('test','Test','verdant_strait',42,'verdant');s.status='running';for(const seat of Object.values(s.seats)){seat.human=true;seat.connected=true}return s}
let id=0;function command(s:CampaignState,seatId:string,payload:unknown,extra:Record<string,unknown>={}){return applyCommand(s,seatId,{id:`test-command-${++id}`,sequence:s.seats[seatId].sequence+1,contentVersion:CONTENT_VERSION,payload,...extra})}
function build(s:CampaignState,seat='seat-1'){const t=s.settlements[`settlement-${seat.split('-')[1]}`];return command(s,seat,{type:'build',kind:'residence',settlementId:t.id,x:t.x+15,y:t.y-10})}
function proposal(s:CampaignState){return command(s,'seat-1',{type:'trade_offer',targetNationId:'nation-2',fromSettlementId:'settlement-1',toSettlementId:'settlement-2',give:{planks:20},take:{fish:10},giveGold:10,takeGold:5,deadline:900,repeat:1})}
function gold(s:CampaignState){return Object.values(s.nations).reduce((sum,n)=>sum+n.gold+n.reservedGold,0)}
function goods(s:CampaignState,g:typeof GOODS[number]){return Object.values(s.settlements).reduce((sum,t)=>sum+t.inventory.available[g]+t.inventory.reserved[g]+t.inventory.collateral[g],0)+Object.values(s.units).reduce((sum,u)=>sum+(u.cargo[g]??0),0)+Object.values(s.buildings).reduce((sum,b)=>sum+(b.inputBuffer[g]??0)+(b.outputBuffer[g]??0)+(b.freightJob?.goods[g]??0),0)}
test('content includes exact planned functional catalogs',()=>{assert.equal(GOODS.length,33);assert.equal(Object.keys(BUILDINGS).length,100);assert.equal(TECHNOLOGIES.length,32);assert.equal(Object.keys(UNITS).length,20);for(const b of Object.values(BUILDINGS)){assert.ok(b.name.en&&b.name.tr);assert.ok(b.seconds>=20);assert.ok(Object.values(b.cost).every(Number.isInteger))}});
test('authored maps have their declared islands, fair starting resources and usable harbors',()=>{
 for(const map of Object.keys(MAPS) as MapId[]){const w=MAP_WIDTH/4,h=MAP_HEIGHT/4,seen=new Uint8Array(w*h);let islands=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const first=y*w+x;if(seen[first]||!isLand(map,x*4,y*4))continue;islands++;const q=[first];seen[first]=1;for(let at=0;at<q.length;at++){const i=q[at],cx=i%w,cy=Math.floor(i/w);for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+dx,ny=cy+dy,n=ny*w+nx;if(nx<0||ny<0||nx>=w||ny>=h||seen[n]||!isLand(map,nx*4,ny*4))continue;seen[n]=1;q.push(n)}}}
  assert.equal(islands,MAPS[map].islands?MAPS[map].islands.length+1:4,map);assert.equal(MAPS[map].spawns.length,MAPS[map].players);
  for(const p of MAPS[map].spawns){assert.ok(isLand(map,p.x,p.y));const port=harborPoint(map,p),anchor=settlementAnchor(map,layoutHarborPoint(map,p));assert.ok(isShore(map,port.x,port.y,6,4),map+': the suggested harbour stands on the waterfront');for(const kind of ['forest','stone','clay','coal','iron','fertile'])assert.ok(deposits(map).some(d=>d.kind===kind&&(MAPS[map].islands&&['stone','coal','iron'].includes(kind)?islandAt(map,d.x,d.y)===islandAt(map,anchor.x,anchor.y):Math.hypot(d.x-anchor.x,d.y-anchor.y)<=40)),map+': '+kind)}
 }
});
test('ownership, malformed commands, version and stale sequences are rejected without mutation',()=>{const s=state(),before=JSON.stringify(s);assert.equal(command(s,'seat-2',{type:'demolish',buildingId:Object.keys(s.buildings)[0]}).result.accepted,false);assert.equal(command(s,'seat-1',{type:'tax',policy:'balanced',gold:999}).result.accepted,false);assert.equal(command(s,'seat-1',{type:'tax',policy:'balanced'},{contentVersion:'wrong'}).result.key,'error.version');assert.equal(command(s,'seat-1',{type:'tax',policy:'balanced'},{sequence:0}).result.accepted,false);assert.equal(JSON.stringify(s),before)});
test('construction reserves stock and footprint and duplicate commands cannot double-spend',()=>{let s=state();const before=s.settlements['settlement-1'].inventory.available.planks,r=build(s);assert.ok(r.result.accepted);s=r.state;const b=Object.values(s.buildings).find(b=>b.construction)!;assert.equal(s.settlements[b.settlementId].inventory.reserved.planks,4*SCALE);assert.equal(s.settlements[b.settlementId].inventory.available.planks,before-4*SCALE);assert.equal(command(s,'seat-1',{type:'build',kind:b.kind,settlementId:b.settlementId,x:b.x,y:b.y}).result.key,'error.occupied');const original={id:r.result.id,sequence:1,contentVersion:CONTENT_VERSION,payload:{type:'build',kind:b.kind,settlementId:b.settlementId,x:b.x,y:b.y}};assert.deepEqual(applyCommand(s,'seat-1',original).result,r.result);const canceled=command(s,'seat-1',{type:'cancel',buildingId:b.id});assert.equal(canceled.state.settlements[b.settlementId].inventory.available.planks,before)});
test('hidden inventories, finances, research, unit orders and enemy motion never enter another seat view',()=>{const s=state(),v=playerView(s,'seat-1');assert.equal(v.settlements.length,1);assert.equal(v.publicNations.length,4);assert.ok(!('gold' in v.publicNations[1]));assert.ok(!v.units.some(u=>u.nationId==='nation-2'));assert.ok(!v.buildings.some(b=>b.nationId==='nation-2'));assert.ok(!JSON.stringify(v).includes('secret-enemy'));s.nations['nation-2'].name='secret-enemy';assert.equal(playerView(s,'seat-1').nation.id,'nation-1')});
test('fixed ticks, construction and production recover deterministically from a snapshot',()=>{let a=build(state()).state;for(let i=0;i<250;i++)a=advanceTick(a);let b=JSON.parse(JSON.stringify(a));for(let i=0;i<450;i++){a=advanceTick(a);b=advanceTick(b)}assert.deepEqual(a,b);assert.equal(a.time,35);assert.ok(!Object.values(a.buildings).some(b=>b.construction));assert.ok(a.nations['nation-1'].statistics.produced>0);for(const t of Object.values(a.settlements))assertInventory(t.inventory)});
test('a full 30-second recipe consumes input, buffers output and reports disconnected transport',()=>{let s=state();const t=s.settlements['settlement-1'],sawmill=Object.values(s.buildings).find(b=>b.settlementId===t.id&&b.kind==='sawmill')!;const before=t.inventory.available.logs;for(let i=0;i<720;i++)s=advanceTick(s);const b=s.buildings[sawmill.id];assert.ok(s.settlements[t.id].inventory.available.logs<before+12*SCALE);assert.ok(b.outputBuffer.planks||(b.freightJob?.direction==='output'&&b.freightJob.goods.planks)||s.settlements[t.id].inventory.available.planks>500*SCALE);assert.equal(Object.values(s.buildings).find(b=>b.settlementId===t.id&&b.kind==='grain_farm')!.operating,'transport')});
test('offers reject stale revisions and repeated acceptance; atomic cancellation conserves assets',()=>{let s=proposal(state()).state,p=Object.values(s.proposals)[0];assert.equal(command(s,'seat-2',{type:'trade_accept',proposalId:p.id,revision:2}).result.key,'error.revision');const initialGold=gold(s),planks=goods(s,'planks');let r=command(s,'seat-2',{type:'trade_accept',proposalId:p.id,revision:1});assert.ok(r.result.accepted);s=r.state;assert.equal(command(s,'seat-2',{type:'trade_accept',proposalId:p.id,revision:1}).result.accepted,false);assert.equal(gold(s),initialGold);assert.equal(goods(s,'planks'),planks);const c=Object.values(s.contracts)[0];s=command(s,'seat-1',{type:'trade_cancel',contractId:c.id}).state;assert.equal(gold(s),initialGold);assert.equal(goods(s,'planks'),planks);for(const t of Object.values(s.settlements))assertInventory(t.inventory)});
test('physical exchange settles once and return cargo reaches its origin; losses release counterparty stock',()=>{let s=proposal(state()).state,p=Object.values(s.proposals)[0];s=command(s,'seat-2',{type:'trade_accept',proposalId:p.id,revision:1}).state;const c=Object.values(s.contracts)[0],a=s.settlements[p.fromSettlementId],b=s.settlements[p.toSettlementId],u=Object.values(s.units).find(u=>u.nationId===p.from&&u.kind==='caravan')!; // Exercise the physical exchange independent of map routing.
 c.carrierId=u.id;c.status='in_transit';u.contractId=c.id;add(a.inventory.reserved,p.give,-1);add(a.inventory.outbound,p.give);u.cargo={...p.give};u.orders=[];u.x=b.x;u.y=b.y;const oldGold=gold(s),oldGoods=goods(s,'planks');updateContracts(s);assert.equal(c.status,'returning');assert.equal(gold(s),oldGold);assert.equal(goods(s,'planks'),oldGoods);u.orders=[];u.path=[];u.x=a.x;u.y=a.y;updateContracts(s);assert.equal(c.status,'fulfilled');assert.equal(a.inventory.inbound.fish,0);assert.equal(b.inventory.outbound.fish,0);const cash=gold(s);updateContracts(s);assert.equal(gold(s),cash);
 let lost=proposal(state()).state;const lp=Object.values(lost.proposals)[0];lost=command(lost,'seat-2',{type:'trade_accept',proposalId:lp.id,revision:1}).state;const lc=Object.values(lost.contracts)[0];cancelContract(lost,lc,true);assert.equal(lost.settlements['settlement-2'].inventory.reserved.fish,0);assert.equal(lost.nations['nation-2'].reservedGold,0)});
test('NPC spread cannot mint money by buying and reselling the same cargo',()=>{let s=state();const start=gold(s);s=command(s,'seat-1',{type:'npc_trade',settlementId:'settlement-1',good:'tools',amount:5,buy:true}).state;s=command(s,'seat-1',{type:'npc_trade',settlementId:'settlement-1',good:'tools',amount:5,buy:false}).state;assert.ok(gold(s)<start)});
test('loan collateral cannot be spent twice, early repayment uses accrued simple interest',()=>{let s=state(),before=gold(s);s=command(s,'seat-1',{type:'loan_offer',borrowerId:'nation-2',principal:100,interest:10,term:900,settlementId:'settlement-2',collateral:{planks:40}}).state;let l=Object.values(s.loans)[0];s=command(s,'seat-2',{type:'loan_accept',loanId:l.id}).state;l=s.loans[l.id];assert.equal(gold(s),before);assert.equal(s.settlements['settlement-2'].inventory.collateral.planks,40*SCALE);assert.equal(s.settlements['settlement-2'].inventory.available.planks,460*SCALE);s.time=450;repay(s,l,1000*SCALE);assert.equal(l.paid,105*SCALE);assert.equal(l.status,'repaid');assert.equal(s.settlements['settlement-2'].inventory.collateral.planks,0);assert.equal(gold(s),before)});
test('overdue grace and default preserve a bonded lot at its physical settlement',()=>{let s=state();s=command(s,'seat-1',{type:'loan_offer',borrowerId:'nation-2',principal:100,interest:10,term:900,settlementId:'settlement-2',collateral:{planks:40}}).state;const id=Object.values(s.loans)[0].id;s=command(s,'seat-2',{type:'loan_accept',loanId:id}).state;const l=s.loans[id];s.time=300;updateLoans(s);assert.equal(l.status,'overdue');s.time=600;updateLoans(s);assert.equal(l.status,'defaulted');assert.equal(s.settlements['settlement-2'].inventory.collateral.planks,27.5*SCALE);s.settlements['settlement-2'].occupiedBy='nation-3';assert.equal(s.settlements['settlement-2'].inventory.collateral.planks,27.5*SCALE)});
test('disconnect pauses, unanimous defensive-AI continuation and all-offline suspension',()=>{let s=state();setConnected(s,'seat-4',false);assert.equal(s.status,'paused');for(const id of ['seat-1','seat-2'])s=command(s,id,{type:'ai_vote'}).state;assert.equal(s.status,'paused');s=command(s,'seat-3',{type:'ai_vote'}).state;assert.equal(s.status,'running');assert.equal(s.seats['seat-4'].defensiveAI,true);for(const id of ['seat-1','seat-2','seat-3'])setConnected(s,id,false);assert.equal(s.status,'suspended');const tick=s.tick;s=advanceTick(s);assert.equal(s.tick,tick);setConnected(s,'seat-1',true);assert.equal(s.status,'paused')});
test('tactical pause and speed require agreement; a local save does not change simulation speed',()=>{let s=state();s=command(s,'seat-1',{type:'pause_vote',pause:true}).state;assert.equal(s.status,'running');for(const id of ['seat-2','seat-3','seat-4'])s=command(s,id,{type:'pause_vote',pause:true}).state;assert.equal(s.status,'paused');assert.equal(command(s,'seat-1',{type:'save'}).state.speed,1)});
test('bank quotes expose discounts and cannot be accepted repeatedly',()=>{let s=state();s.nations['nation-1'].age=2;s.nations['nation-1'].faction='aurelian';s=command(s,'seat-1',{type:'bank_quote',product:'relief'}).state;const q=Object.values(s.quotes)[0];assert.equal(q.fee,4);s=command(s,'seat-1',{type:'bank_accept',quoteId:q.id}).state;assert.equal(Object.values(s.loans)[0].total,520*SCALE);assert.equal(command(s,'seat-1',{type:'bank_accept',quoteId:q.id}).result.accepted,false)});
test('victory supports prosperity, continuous capital occupation, and continuing the world',()=>{let s=state();s.nations['nation-1'].fairStage=3;s.nations['nation-1'].population=[2000,0,0,0];s.nations['nation-1'].discoveries=TECHNOLOGIES.map(t=>t.id);s.nations['nation-1'].servicePrestige=1000;s.nations['nation-1'].tradePrestige=1500; // Populate actual residences so economy computes the same score.
 const homes=Object.values(s.buildings).filter(b=>b.nationId==='nation-1'&&b.kind==='residence');homes.forEach(b=>b.residents=500);s.tick=19;s=advanceTick(s);assert.equal(s.victoryReason,'prosperity');assert.equal(s.status,'finished');s=command(s,'seat-1',{type:'continue'}).state;assert.equal(s.status,'running');
 let d=state();d.settlements['settlement-2'].occupiedBy='nation-1';d.settlements['settlement-3'].occupiedBy='nation-1';d.nations['nation-1'].dominionSince=0;d.tick=18019;d=advanceTick(d);assert.equal(d.victoryReason,'dominion');assert.equal(d.winner,'nation-1')});
test('MessagePack roundtrip is binary, rejects malformed and prototype-bearing packets',()=>{const data={hello:'İstanbul',n:123456,x:-14,decimal:3.125,array:[true,false,null],view:playerView(state(),'seat-1')};assert.deepEqual(decode(encode(data)),data);assert.throws(()=>decode(new Uint8Array([0xd9,10,1])));assert.throws(()=>decode(new Uint8Array([0xc1])));assert.throws(()=>decode(encode(JSON.parse('{"__proto__":{"admin":true}}'))))});
test('land routes cannot cross the sea and ship routes cannot cross islands',()=>{const s=state(),p=s.settlements['settlement-1'];assert.ok(pathfind(s.config.map,p,{x:p.x+40,y:p.y+40},false));assert.equal(pathfind(s.config.map,{x:260,y:200},{x:764,y:200},false),null);assert.ok(pathfind(s.config.map,{x:512,y:300},{x:512,y:500},true))});
test('all initial maritime carriers have water clearance and can reach the other island',()=>{for(const map of Object.keys(MAPS) as MapId[]){let s=createCampaign('route','Routes',map,73,'azure');s.status='running';const source=Object.values(s.units).find(u=>u.nationId==='nation-1'&&u.kind==='merchant_schooner')!;const target=Object.values(s.units).find(u=>u.nationId==='nation-2'&&u.kind==='merchant_schooner')!;assert.ok(pathfind(map,source,target,true),map)}});
test('rejected command IDs retain their original outcome even after resources become sufficient',()=>{let s=state();s.nations['nation-1'].gold=0;const t=s.settlements['settlement-1'],request={id:'persisted-rejected-build',sequence:1,contentVersion:CONTENT_VERSION,payload:{type:'build',kind:'residence',settlementId:t.id,x:t.x+15,y:t.y-10}};const first=applyCommand(s,'seat-1',request);assert.equal(first.result.key,'error.gold');s=first.state;s.nations['nation-1'].gold=1000000;const duplicate=applyCommand(s,'seat-1',request);assert.deepEqual(duplicate.result,first.result);assert.equal(duplicate.state,s)});
test('a failed path cannot settle a physical contract away from its destination',()=>{let s=proposal(state()).state;const p=Object.values(s.proposals)[0];s=command(s,'seat-2',{type:'trade_accept',proposalId:p.id,revision:1}).state;const c=Object.values(s.contracts)[0],u=Object.values(s.units).find(u=>u.nationId==='nation-1'&&u.kind==='caravan')!;c.status='in_transit';c.carrierId=u.id;u.contractId=c.id;u.orders=[];const money=gold(s);updateContracts(s);assert.equal(c.exchanged,false);assert.equal(c.status,'blocked');assert.equal(gold(s),money)});
test('engineers and founding supplies cross the sea as physical cargo before an outpost can be founded',()=>{let s=state();const original=Object.values(s.units).find(u=>u.nationId==='nation-1'&&u.kind==='merchant_schooner')!;original.kind='transport_barge';original.capacity=160*SCALE;const engineer={...structuredClone(original),id:'engineer-test',kind:'engineers',x:original.x,y:original.y,capacity:0,health:18,cargo:{}};s.units[engineer.id]=engineer;const initial=goods(s,'planks');let r=command(s,'seat-1',{type:'order',unitIds:[engineer.id],order:'load',targetId:original.id,x:Math.round(original.x),y:Math.round(original.y)});assert.ok(r.result.accepted);s=r.state;assert.equal(s.units[engineer.id].embarkedOn,original.id);assert.equal(s.units[original.id].loadedUnitIds?.length,1);assert.equal(goods(s,'planks'),initial);
 s.units[original.id].x=970;s.units[original.id].y=400;const unloaded=command(s,'seat-1',{type:'order',unitIds:[original.id],order:'unload',x:950,y:400});assert.ok(unloaded.result.accepted);s=unloaded.state;assert.equal(s.units[engineer.id].embarkedOn,null);s=command(s,'seat-1',{type:'order',unitIds:[engineer.id],order:'outpost',x:950,y:400}).state;s=advanceTick(s);assert.equal(Object.keys(s.settlements).length,5);const colony=Object.values(s.settlements).find(t=>!t.capital)!;assert.equal(colony.nationId,'nation-1');assert.equal(colony.inventory.available.planks,84*SCALE);assert.equal(goods(s,'planks'),initial-16*SCALE);assert.equal(colony.inventory.available.tools,20*SCALE)});
test('default claims are capped at unpaid debt and collected through a physical carrier exactly once',async()=>{let s=state();s=command(s,'seat-1',{type:'loan_offer',borrowerId:'nation-2',principal:100,interest:10,term:900,settlementId:'settlement-2',collateral:{planks:40}}).state;const loanId=Object.keys(s.loans)[0];s=command(s,'seat-2',{type:'loan_accept',loanId}).state;s.time=300;updateLoans(s);s.time=600;updateLoans(s);assert.equal(s.loans[loanId].claimedCollateral?.planks,27.5*SCALE);const before=goods(s,'planks'),cash=gold(s);s=command(s,'seat-1',{type:'collect_collateral',loanId,settlementId:'settlement-1'}).state;const c=s.contracts[s.loans[loanId].recoveryContractId!],p=c.proposal;assert.equal(p.carrierNationId,'nation-1');assert.equal(goods(s,'planks'),before);const {islandAt,harborPoint,seaPoint}=await import('../../content/src/maps.ts'),a=s.settlements[p.fromSettlementId],b=s.settlements[p.toSettlementId],sea=islandAt(s.config.map,a.x,a.y)!==islandAt(s.config.map,b.x,b.y),u=Object.values(s.units).find(u=>u.nationId==='nation-1')!;u.kind=sea?'merchant_schooner':'caravan';u.capacity=100*SCALE;const start=sea?seaPoint(s.config.map,harborPoint(s.config.map,a)):a;u.x=start.x;u.y=start.y;dispatchContract(s,c,u.id);const destination=sea?seaPoint(s.config.map,harborPoint(s.config.map,b)):b;u.x=destination.x;u.y=destination.y;u.path=[];u.orders=[];updateContracts(s);assert.equal(c.status,'fulfilled');assert.equal(s.loans[loanId].recoveredValue,110*SCALE);assert.equal(goods(s,'planks'),before);assert.equal(gold(s),cash);assert.equal(command(s,'seat-1',{type:'collect_collateral',loanId,settlementId:'settlement-1'}).result.accepted,false)});
test('local freight is physically accounted for while warehouse and producer buffers are separated',()=>{let s=state();const t=s.settlements['settlement-1'],before=goods(s,'logs');for(let i=0;i<20;i++)s=advanceTick(s);const sawmill=Object.values(s.buildings).find(b=>b.settlementId===t.id&&b.kind==='sawmill')!;assert.equal(sawmill.freightJob?.direction,'input');assert.ok((sawmill.freightJob?.goods.logs??0)>0);assert.equal(sawmill.inputBuffer.logs??0,0);assert.equal(goods(s,'logs'),before);for(let i=0;i<40;i++)s=advanceTick(s);assert.ok((s.buildings[sawmill.id].inputBuffer.logs??0)>0);for(const settlement of Object.values(s.settlements))assertInventory(settlement.inventory)});
test('countering an offer invalidates acceptance of its previous revision',()=>{let s=proposal(state()).state;const p=Object.values(s.proposals)[0];s=command(s,'seat-2',{type:'trade_offer',proposalId:p.id,targetNationId:'nation-1',fromSettlementId:'settlement-2',toSettlementId:'settlement-1',give:{fish:10},take:{planks:15},giveGold:0,takeGold:0,deadline:900,repeat:1}).state;assert.equal(s.proposals[p.id].revision,2);assert.equal(s.proposals[p.id].from,'nation-2');assert.equal(command(s,'seat-1',{type:'trade_accept',proposalId:p.id,revision:1}).result.key,'error.revision')});
test('civilian passage never grants military passage and war suspends unsettled contracts immediately',()=>{let s=state();const unit=Object.values(s.units).find(u=>u.nationId==='nation-1'&&u.kind==='caravan')!;unit.kind='militia';const destination=s.settlements['settlement-2'];const order={type:'order',unitIds:[unit.id],order:'move',x:destination.x,y:destination.y};assert.equal(command(s,'seat-1',order).result.key,'error.treaty');s=command(s,'seat-1',{type:'treaty_offer',targetNationId:'nation-2',kind:'civilian_passage',duration:900}).state;let treaty=Object.values(s.treaties)[0];s=command(s,'seat-2',{type:'treaty_accept',treatyId:treaty.id}).state;assert.equal(command(s,'seat-1',order).result.key,'error.treaty');s=command(s,'seat-1',{type:'treaty_offer',targetNationId:'nation-2',kind:'military_passage',duration:900}).state;treaty=Object.values(s.treaties).find(t=>t.kind==='military_passage')!;s=command(s,'seat-2',{type:'treaty_accept',treatyId:treaty.id}).state;assert.equal(command(s,'seat-1',order).result.accepted,true);s=proposal(s).state;const offer=Object.values(s.proposals)[0];s=command(s,'seat-2',{type:'trade_accept',proposalId:offer.id,revision:1}).state;s.time=1800;s=command(s,'seat-1',{type:'war',targetNationId:'nation-2'}).state;assert.equal(Object.values(s.contracts)[0].status,'blocked')});

test('finished results survive disconnections and a returning defensive-AI seat pauses for shared resumption',()=>{
 const finished=state();finished.status='finished';finished.winner='nation-1';finished.victoryReason='dominion';
 for(const id of Object.keys(finished.seats))setConnected(finished,id,false);
 assert.equal(finished.status,'finished');setConnected(finished,'seat-1',true);
 assert.equal(finished.status,'finished');assert.equal(finished.winner,'nation-1');
 const running=state();running.seats['seat-4'].connected=false;running.seats['seat-4'].defensiveAI=true;
 setConnected(running,'seat-4',true);assert.equal(running.status,'paused');
 assert.equal(running.seats['seat-4'].defensiveAI,false);
});

test('contract assignment rejects an occupied carrier without destroying its cargo',()=>{
 let s=proposal(state()).state;const p=Object.values(s.proposals)[0];
 s=command(s,'seat-2',{type:'trade_accept',proposalId:p.id,revision:1}).state;
 const carrier=Object.values(s.units).find(u=>u.nationId==='nation-1')!;
 carrier.cargo={fish:7*SCALE};const before=goods(s,'fish');
 const result=command(s,'seat-1',{type:'ship_contract',contractId:Object.keys(s.contracts)[0],carrierId:carrier.id});
 assert.equal(result.result.key,'error.carrier');assert.equal(goods(result.state,'fish'),before);
 assert.equal(result.state.units[carrier.id].cargo.fish,7*SCALE);
});

test('re-embarking engineers preserve their supplies and cannot load national stock from a remote shore',()=>{
 let s=state();const ship=Object.values(s.units).find(u=>u.nationId==='nation-1'&&u.kind==='merchant_schooner')!;
 ship.kind='transport_barge';ship.capacity=160*SCALE;
 const engineer={...structuredClone(ship),id:'engineer-resupply',kind:'engineers',capacity:0,cargo:{planks:100*SCALE,tools:20*SCALE}};
 s.units[engineer.id]=engineer;const before=goods(s,'planks'),stock=s.settlements['settlement-1'].inventory.available.planks;
 let result=command(s,'seat-1',{type:'order',unitIds:[engineer.id],order:'load',targetId:ship.id,x:ship.x,y:ship.y});
 assert.equal(result.result.accepted,true);s=result.state;
 assert.equal(goods(s,'planks'),before);assert.equal(s.settlements['settlement-1'].inventory.available.planks,stock);
 s.units[ship.id].x=970;s.units[ship.id].y=400;
 s=command(s,'seat-1',{type:'order',unitIds:[ship.id],order:'unload',x:950,y:400}).state;
 s.units[engineer.id].cargo={};s.units[engineer.id].x=960;
 result=command(s,'seat-1',{type:'order',unitIds:[engineer.id],order:'load',targetId:ship.id,x:970,y:400});
 assert.equal(result.result.key,'error.range');assert.equal(result.state.settlements['settlement-1'].inventory.available.planks,stock);
});

test('defensive AI dispatches existing obligations without entering a new trade or loan',()=>{
 let s=proposal(state()).state;const p=Object.values(s.proposals)[0];
 s=command(s,'seat-2',{type:'trade_accept',proposalId:p.id,revision:1}).state;
 const seat=s.seats['seat-1'];seat.defensiveAI=true;seat.connected=false;
 const planned=planAI(s,seat);assert.ok(planned);assert.ok(['order','ship_contract'].includes(planned.type));
 assert.equal(Object.values(s.loans).length,0);assert.equal(Object.values(s.proposals).length,1);
});


test('newly recruited ships spawn with hull clearance on both maps',()=>{
 for(const map of Object.keys(MAPS) as MapId[]){
  const s=createCampaign('recruits','Recruits',map,42,'azure');s.status='running';for(const seat of Object.values(s.seats))seat.human=true;
  const t=s.settlements['settlement-1'],port=harborPoint(map,t),yard=makeBuilding(s,t.id,'shipyard',port.x,port.y);s.buildings[yard.id]=yard;
  const before=new Set(Object.keys(s.units)),result=command(s,'seat-1',{type:'recruit',kind:'merchant_schooner',settlementId:t.id});
  assert.equal(result.result.accepted,true);const recruited=Object.values(result.state.units).find(u=>!before.has(u.id))!;
  assert.ok(!isLand(map,recruited.x,recruited.y));
  const destination=Object.values(s.units).find(u=>u.nationId==='nation-2'&&u.kind==='merchant_schooner')!;
  assert.ok(pathfind(map,recruited,destination,true));
 }
});

test('targeted building transactions leave the input state untouched on success and rejection',()=>{
 const s=state(),home=Object.values(s.buildings).find(b=>b.nationId==='nation-1'&&b.kind==='residence')!;
 const before=JSON.stringify(s),toggled=command(s,'seat-1',{type:'toggle',buildingId:home.id});
 assert.equal(toggled.result.accepted,true);assert.equal(toggled.state.buildings[home.id].enabled,false);
 assert.equal(JSON.stringify(s),before);
 const upgraded=command(s,'seat-1',{type:'upgrade',buildingId:home.id});assert.equal(upgraded.result.accepted,true);
 assert.equal(upgraded.state.buildings[home.id].level,2);assert.ok(upgraded.state.buildings[home.id].construction);
 assert.equal(JSON.stringify(s),before);
 const rejected=command(s,'seat-2',{type:'demolish',buildingId:home.id});assert.equal(rejected.result.accepted,false);
 assert.equal(JSON.stringify(s),before);
});

test('AI food planning grows beyond six fisheries for a larger industrial population',()=>{
 const s=state(),seat=s.seats['seat-1'],n=s.nations[seat.nationId],t=s.settlements['settlement-1'];
 n.age=2;n.population=[600,0,0,0];const port=harborPoint(s.config.map,t);
 for(let i=0;i<6;i++){const b=makeBuilding(s,t.id,'fishing_hut',port.x-30+i*4,port.y);s.buildings[b.id]=b}
 const planned=planAI(s,seat);assert.equal(planned?.type,'build');assert.equal((planned as {kind:string}).kind,'fishing_hut');
});

test('AI searches the wider settlement when its preferred residential district is full',()=>{
 const s=state(),seat=s.seats['seat-1'],n=s.nations[seat.nationId],t=s.settlements['settlement-1'];seat.profile='steward';
 n.researching={id:'forestry',remaining:180};t.inventory.available.planks=120*SCALE;t.inventory.available.bricks=120*SCALE;
 for(const kind of ['watchtower','fishing_hut','coal_mine','flour_mill','bakery','clay_pit','brick_kiln','stone_quarry','sheep_farm','weaving_workshop']){
  const b=makeBuilding(s,t.id,kind,t.x+30,t.y+30);s.buildings[b.id]=b;
 }
 for(let y=-10;y<=10;y++)for(let x=-10;x<=10;x++){
  const b=makeBuilding(s,t.id,'dirt_road',t.x+x,t.y+y);s.buildings[b.id]=b;
 }
 const planned=planAI(s,seat);assert.equal(planned?.type,'build');
 const build=planned as {kind:string;x:number;y:number};assert.equal(build.kind,'residence');
 assert.ok(Math.abs(build.x-t.x)>8||Math.abs(build.y-t.y)>8);
});


test('vision bounds preserve exact circular visibility including shared-vision sources',()=>{
 const s=state();s.treaties['shared-test']={id:'shared-test',from:'nation-1',to:'nation-2',kind:'shared_vision',status:'active',expires:900,noticeSeconds:60,bond:0};
 const sources=[...Object.values(s.buildings).filter(b=>['nation-1','nation-2'].includes(b.nationId)&&!b.construction&&b.health>0).map(b=>({x:b.x,y:b.y,r:b.kind==='watchtower'?65:35})),...Object.values(s.units).filter(u=>['nation-1','nation-2'].includes(u.nationId)).map(u=>({x:u.x,y:u.y,r:UNITS[u.kind]?.ship?65:45}))];
 const points=sources.flatMap(p=>[{x:p.x+p.r,y:p.y},{x:p.x-p.r,y:p.y},{x:p.x,y:p.y+p.r},{x:p.x,y:p.y-p.r}]);
 for(let y=0;y<768;y+=47)for(let x=0;x<1024;x+=53)points.push({x,y});
 for(const point of points){const expected=sources.some(p=>(p.x-point.x)**2+(p.y-point.y)**2<=p.r*p.r);assert.equal(visible(s,'nation-1',point),expected,JSON.stringify(point))}
});

test('recurring physical barter settles each installment once and conserves both parties assets',()=>{
 let s=command(state(),'seat-1',{type:'trade_offer',targetNationId:'nation-2',fromSettlementId:'settlement-1',toSettlementId:'settlement-2',give:{planks:10},take:{fish:5},giveGold:2,takeGold:3,deadline:900,repeat:3}).state;
 const p=Object.values(s.proposals)[0],initialGold=gold(s),initialPlanks=goods(s,'planks'),initialFish=goods(s,'fish');
 s=command(s,'seat-2',{type:'trade_accept',proposalId:p.id,revision:1}).state;
 const c=Object.values(s.contracts)[0],a=s.settlements[p.fromSettlementId],b=s.settlements[p.toSettlementId],u=Object.values(s.units).find(u=>u.nationId===p.from&&u.kind==='caravan')!;
 for(let installment=1;installment<=3;installment++){
  assert.equal(c.installment,installment);assert.equal(c.status,'reserved');c.carrierId=u.id;c.status='in_transit';u.contractId=c.id;
  add(a.inventory.reserved,p.give,-1);add(a.inventory.outbound,p.give);u.cargo={...p.give};u.orders=[];u.path=[];u.x=b.x;u.y=b.y;
  updateContracts(s);assert.equal(c.status,'returning');u.orders=[];u.path=[];u.x=a.x;u.y=a.y;updateContracts(s);
  assert.equal(gold(s),initialGold);assert.equal(goods(s,'planks'),initialPlanks);assert.equal(goods(s,'fish'),initialFish);
  for(const settlement of Object.values(s.settlements))assertInventory(settlement.inventory);
 }
 assert.equal(c.status,'fulfilled');assert.equal(a.inventory.available.planks,470*SCALE);assert.equal(a.inventory.available.fish,115*SCALE);
 assert.equal(s.nations[p.from].reservedGold,0);assert.equal(s.nations[p.to].reservedGold,0);
 const settled=JSON.stringify(s);updateContracts(s);assert.equal(JSON.stringify(s),settled);
});

test('partial overdue repayments clear grace only after the installment is covered and release collateral at payoff',()=>{
 let s=command(state(),'seat-1',{type:'loan_offer',borrowerId:'nation-2',principal:100,interest:10,term:900,settlementId:'settlement-2',collateral:{planks:40}}).state;
 const id=Object.keys(s.loans)[0];s=command(s,'seat-2',{type:'loan_accept',loanId:id}).state;
 const loan=s.loans[id],before=gold(s);s.time=300;updateLoans(s);assert.equal(loan.status,'overdue');
 repay(s,loan,20*SCALE);assert.equal(loan.status,'overdue');assert.equal(loan.graceUntil,600);
 s.time=400;repay(s,loan,20*SCALE);assert.equal(loan.status,'active');assert.equal(loan.graceUntil,undefined);assert.equal(loan.nextPayment,600);
 s.time=900;repay(s,loan,1000*SCALE);assert.equal(loan.status,'repaid');assert.equal(loan.paid,110*SCALE);
 assert.equal(s.settlements['settlement-2'].inventory.collateral.planks,0);assert.equal(gold(s),before);
});

test('loan extension requires the lender to accept the current requested term',()=>{
 let s=command(state(),'seat-1',{type:'loan_offer',borrowerId:'nation-2',principal:100,interest:10,term:900,settlementId:'settlement-2',collateral:{planks:40}}).state;
 const loanId=Object.keys(s.loans)[0];s=command(s,'seat-2',{type:'loan_accept',loanId}).state;
 const beforeGold=gold(s),beforePlanks=goods(s,'planks');
 s=command(s,'seat-2',{type:'restructure',loanId,term:900}).state;
 assert.equal(s.loans[loanId].term,900);s=command(s,'seat-2',{type:'restructure',loanId,term:1800}).state;
 const stale=command(s,'seat-1',{type:'restructure_accept',loanId,term:900});assert.equal(stale.result.key,'error.revision');
 assert.equal(stale.state.loans[loanId].term,900);
 const accepted=command(stale.state,'seat-1',{type:'restructure_accept',loanId,term:1800});assert.equal(accepted.result.accepted,true);s=accepted.state;
 assert.equal(s.loans[loanId].term,2700);assert.equal(s.loans[loanId].total,110*SCALE);assert.equal(s.loans[loanId].restructureTerm,undefined);
 assert.equal(gold(s),beforeGold);assert.equal(goods(s,'planks'),beforePlanks);assert.equal(s.settlements['settlement-2'].inventory.collateral.planks,40*SCALE);
});

test('AI makes room for food by exporting surplus even after trade prestige is capped',()=>{
 const s=state(),seat=s.seats['seat-1'],n=s.nations[seat.nationId],t=s.settlements['settlement-1'];n.tradePrestige=1500;
 for(const good of GOODS)t.inventory.available[good]=0;
 t.inventory.available.coal=t.inventory.capacity-20*SCALE;t.inventory.available.fish=20*SCALE;
 const planned=planAI(s,seat);assert.equal(planned?.type,'npc_trade');
 assert.deepEqual(planned,{type:'npc_trade',settlementId:t.id,good:'coal',amount:30,buy:false});
 const result=command(s,seat.id,planned);assert.equal(result.result.accepted,true);assert.ok(result.state.settlements[t.id].inventory.available.coal<t.inventory.available.coal);
});

test('AI pauses surplus production and restarts it when essential reserves fall',()=>{
 const s=state(),seat=s.seats['seat-1'],t=s.settlements['settlement-1'];
 const hut=makeBuilding(s,t.id,'fishing_hut',harborPoint(s.config.map,t).x,harborPoint(s.config.map,t).y);s.buildings[hut.id]=hut;
 const sawmill=Object.values(s.buildings).find(b=>b.settlementId===t.id&&b.kind==='sawmill')!;
 assert.deepEqual(planAI(s,seat),{type:'toggle',buildingId:sawmill.id});
 sawmill.enabled=false;t.inventory.available.planks=40*SCALE;
 assert.deepEqual(planAI(s,seat),{type:'toggle',buildingId:sawmill.id});
});

test('AI seeds its first road beside any free warehouse edge and connects the starting producers',()=>{
 const s=state(),t=s.settlements['settlement-1'];
 for(const b of Object.values(s.buildings))if(b.nationId==='nation-1'&&b.kind==='dirt_road')delete s.buildings[b.id];
 t.inventory.available.planks=120*SCALE;t.inventory.available.bricks=120*SCALE;
 const hut=makeBuilding(s,t.id,'fishing_hut',harborPoint(s.config.map,t).x,harborPoint(s.config.map,t).y);s.buildings[hut.id]=hut;
 for(const b of Object.values(s.buildings))if(b.nationId==='nation-1'&&['lumber_camp','sawmill'].includes(b.kind))b.operating='transport';
 const planned=planAI(s,s.seats['seat-1']);assert.equal(planned?.type,'build');assert.equal((planned as {kind:string}).kind,'dirt_road');assert.equal(command(s,'seat-1',planned).result.accepted,true);
});
