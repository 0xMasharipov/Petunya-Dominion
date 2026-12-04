// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import test from 'node:test';
import assert from 'node:assert/strict';
import {CONTENT_VERSION,SCALE} from '../packages/content/src/index.ts';
import {normalizeRoomCode,roomCodeSchema,ROOM_CODE_ALPHABET} from '../packages/protocol/src/index.ts';
import {applyCommand} from '../packages/simulation/src/commands.ts';
import {economy} from '../packages/simulation/src/systems.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {LEVY_SATISFACTION,MINT_INFLATION,levyYield,mintYield,stimulusCost} from '../packages/simulation/src/treasury.ts';
import type {CampaignState} from '../packages/simulation/src/types.ts';
import {newRoomCode} from '../apps/server/src/lobby.ts';
import {EventInbox,noticeOffer,noticePanel,noticeUrgent} from '../apps/web/src/campaign/eventInbox.ts';
import {eventText} from '../apps/web/src/campaign/worldCopy.ts';
import {t} from '../apps/web/src/campaign/i18n.ts';

function fixture(){const s=developedCampaign('treasury','Treasury','crown_seas',42,'verdant');s.status='running';for(const seat of Object.values(s.seats)){seat.human=true;seat.connected=true}const w=s.world!;w.nextIncident=1e9;w.nextObjective=1e9;w.pirates.nextRaid=1e9;return s}
let sequence=0;
function command(s:CampaignState,payload:unknown,seatId='seat-1'){return applyCommand(s,seatId,{id:`treasury-command-${++sequence}`,sequence:s.seats[seatId].sequence+1,contentVersion:CONTENT_VERSION,payload})}
function accept(s:CampaignState,payload:unknown,seatId='seat-1'){const r=command(s,payload,seatId);assert.equal(r.result.key,'command.accepted');return r.state}
function seconds(s:CampaignState,count:number){for(let i=0;i<count;i++){s.time++;s.tick=s.time*20;economy(s)}}
const keys=(s:CampaignState,seatId:string)=>playerView(s,seatId).events.map(e=>e.key);

test('the budget itemises every income and cost per minute and stays private to its nation',()=>{
 const s=fixture(),n=s.nations['nation-1'];seconds(s,60);const f=n.finance!;
 assert.equal(f.residenceTax,n.taxIncome);assert.ok(f.residenceTax>0);assert.ok(f.upkeep>0);assert.ok(f.wages>0);assert.equal(f.businessTax,0);
 assert.equal(f.net,f.residenceTax+f.businessTax+f.production+f.tributeIn-f.upkeep-f.wages-f.tributeOut);
 // One further minute moves the treasury by the stated balance, within the per-second rounding of each entry.
 const before=n.gold;seconds(s,60);assert.ok(Math.abs(n.gold-before-f.net)<=SCALE,`gold moved ${n.gold-before}, budget said ${f.net}`);
 const rival=playerView(s,'seat-2');assert.equal(rival.nation.id,'nation-2');assert.ok(!JSON.stringify(rival.publicNations).includes('finance'));
});

test('a business levy raises income from working workshops and costs them output',()=>{
 const free=fixture(),taxed=accept(fixture(),{type:'business_tax',policy:'heavy'});
 seconds(free,120);seconds(taxed,120);
 const a=free.nations['nation-1'],b=taxed.nations['nation-1'];
 assert.equal(a.finance!.businessTax,0);assert.ok(b.finance!.businessTax>0);assert.ok(b.gold>a.gold);
 assert.ok(b.statistics.produced<a.statistics.produced,'heavy levy should reduce goods produced');
 assert.equal(command(taxed,{type:'business_tax',policy:'ruinous'}).result.accepted,false);
});

test('army pay sets the wage bill and morale, and an empty treasury is announced once',()=>{
 let s=fixture();const n=s.nations['nation-1'],units=()=>Object.values(s.units).filter(u=>u.nationId===n.id);
 for(const u of units())u.morale=60;
 seconds(s,1);const normal=n.finance!.wages;assert.equal(normal,units().length*SCALE);
 s=accept(s,{type:'army_pay',policy:'generous'});seconds(s,10);assert.equal(s.nations[n.id].finance!.wages,normal*1.5);assert.ok(units().every(u=>u.morale>60.9));
 s=accept(s,{type:'army_pay',policy:'low'});seconds(s,600);assert.equal(s.nations[n.id].finance!.wages,normal*.6);assert.ok(units().every(u=>u.morale===40));
 // Founding ships sail before there is a treasury to pay them.
 units()[0].founder=true;seconds(s,1);assert.equal(s.nations[n.id].finance!.wages,(units().length-1)*SCALE*.6);units()[0].founder=false;
 for(const b of Object.values(s.buildings))if(b.nationId===n.id)b.enabled=false;
 s.nations[n.id].gold=0;seconds(s,30);
 assert.equal(s.nations[n.id].finance!.wages,0);assert.ok(units().every(u=>u.morale<40));
 assert.equal(keys(s,'seat-1').filter(k=>k==='event.wages_unpaid').length,1);assert.ok(!keys(s,'seat-2').includes('event.wages_unpaid'));
 s.nations[n.id].gold=1000*SCALE;seconds(s,1);assert.equal(s.nations[n.id].policy!.unpaid,undefined);
});

test('levy, grants and debasement trade gold against satisfaction and inflation',()=>{
 let s=fixture();seconds(s,5);let n=s.nations['nation-1'];
 const calm=Object.values(s.buildings).find(b=>b.nationId===n.id&&b.kind==='residence')!.satisfaction,gold=n.gold,expected=levyYield(n);
 s=accept(s,{type:'treasury_action',action:'levy'});n=s.nations['nation-1'];assert.equal(n.gold,gold+expected);
 assert.equal(command(s,{type:'treasury_action',action:'levy'}).result.key,'error.cooldown');
 seconds(s,1);const home=()=>Object.values(s.buildings).find(b=>b.nationId===n.id&&b.kind==='residence')!;assert.equal(home().satisfaction,calm+LEVY_SATISFACTION);
 const cost=stimulusCost(n),held=n.gold;s=accept(s,{type:'treasury_action',action:'stimulus'});n=s.nations['nation-1'];assert.equal(n.gold,held-cost);
 seconds(s,1);assert.ok(home().satisfaction>calm+LEVY_SATISFACTION);assert.equal(command(s,{type:'treasury_action',action:'stimulus'}).result.key,'error.cooldown');
 const upkeep=n.finance!.upkeep,minted=mintYield(n),purse=n.gold;
 s=accept(s,{type:'treasury_action',action:'mint'});n=s.nations['nation-1'];assert.equal(n.gold,purse+minted);assert.equal(n.inflation,MINT_INFLATION);
 seconds(s,1);assert.ok(n.finance!.upkeep>upkeep,'inflation should raise upkeep');assert.ok(n.inflation!<MINT_INFLATION);
 assert.equal(command(s,{type:'treasury_action',action:'mint'}).result.key,'error.cooldown');
 seconds(s,700);assert.equal(n.inflation,0);
 assert.deepEqual(keys(s,'seat-1').filter(k=>/levy|stimulus|mint/.test(k)),['event.levy','event.stimulus','event.mint']);
 assert.deepEqual(s.ledger.map(l=>l.key),['ledger.levy','ledger.stimulus','ledger.mint']);
 const poor=fixture();poor.nations['nation-1'].gold=0;assert.equal(command(poor,{type:'treasury_action',action:'stimulus'}).result.key,'error.gold');
 poor.nations['nation-1'].population=[5,0,0,0];assert.equal(command(poor,{type:'treasury_action',action:'levy'}).result.key,'error.needs');
});

test('treaty, trade, loan and war moves notify the other nation and offers can be answered from the notice',()=>{
 let s=fixture();s.time=1800;s.tick=36000;
 s=accept(s,{type:'treaty_offer',targetNationId:'nation-2',kind:'alliance',duration:1800});
 assert.ok(!keys(s,'seat-1').includes('event.treaty_offer'));assert.ok(!keys(s,'seat-3').includes('event.treaty_offer'));
 let view=playerView(s,'seat-2'),offer=view.events.find(e=>e.key==='event.treaty_offer')!;
 assert.equal(offer.params!.nation,s.nations['nation-1'].name);
 assert.equal(eventText('en',offer,k=>t('en',k)),`${s.nations['nation-1'].name} proposes a treaty: ${t('en','alliance')}.`);
 assert.equal(noticePanel(offer),'diplomacy');assert.equal(noticeUrgent(offer),false);
 const answer=noticeOffer(view,offer)!;assert.deepEqual(answer.accept,{type:'treaty_accept',treatyId:offer.params!.treatyId});
 assert.equal(noticeOffer(playerView(s,'seat-1'),offer),null,'the proposer cannot answer their own offer');
 s=accept(s,answer.decline,'seat-2');assert.equal(Object.values(s.treaties)[0].status,'ended');assert.ok(keys(s,'seat-1').includes('event.treaty_declined'));
 assert.equal(noticeOffer(playerView(s,'seat-2'),offer),null,'an answered offer is no longer actionable');
 assert.equal(command(s,{type:'treaty_decline',treatyId:offer.params!.treatyId},'seat-2').result.accepted,false);

 s=accept(s,{type:'treaty_offer',targetNationId:'nation-2',kind:'trade',duration:1800});
 const second=Object.values(s.treaties).find(y=>y.status==='offered')!;
 assert.equal(command(s,{type:'treaty_decline',treatyId:second.id},'seat-3').result.accepted,false);
 s=accept(s,{type:'treaty_accept',treatyId:second.id},'seat-2');assert.ok(keys(s,'seat-1').includes('event.treaty_accepted'));
 s=accept(s,{type:'treaty_end',treatyId:second.id},'seat-2');assert.ok(keys(s,'seat-1').includes('event.treaty_ended'));

 s=accept(s,{type:'trade_offer',targetNationId:'nation-2',fromSettlementId:'settlement-1',toSettlementId:'settlement-2',give:{planks:10},take:{},giveGold:0,takeGold:20,deadline:600,repeat:1});
 view=playerView(s,'seat-2');const trade=view.events.find(e=>e.key==='event.trade_offer')!;assert.equal(noticePanel(trade),'trade');
 const deal=noticeOffer(view,trade)!;assert.equal(deal.accept.type,'trade_accept');
 s=accept(s,deal.decline,'seat-2');assert.ok(keys(s,'seat-1').includes('event.trade_declined'));
 s=accept(s,{type:'trade_offer',targetNationId:'nation-2',fromSettlementId:'settlement-1',toSettlementId:'settlement-2',give:{planks:10},take:{},giveGold:0,takeGold:20,deadline:600,repeat:1});
 view=playerView(s,'seat-2');s=accept(s,noticeOffer(view,view.events.filter(e=>e.key==='event.trade_offer').at(-1)!)!.accept,'seat-2');assert.ok(keys(s,'seat-1').includes('event.trade_accepted'));

 s=accept(s,{type:'loan_offer',borrowerId:'nation-3',principal:100,interest:5,term:900,settlementId:'settlement-3',collateral:{planks:40}});
 const loan=playerView(s,'seat-3').events.find(e=>e.key==='event.loan_offer')!;assert.equal(noticePanel(loan),'finance');assert.equal(loan.params!.gold,100);
 s=accept(s,{type:'war',targetNationId:'nation-3'});const war=playerView(s,'seat-3').events.find(e=>e.key==='event.war_declared')!;
 assert.equal(noticeUrgent(war),true);assert.ok(!keys(s,'seat-2').includes('event.war_declared'));

 // Every new event has wording in both languages, and the inbox surfaces each one exactly once.
 for(const seat of ['seat-1','seat-2','seat-3'])for(const e of playerView(s,seat).events)for(const locale of ['en','tr'] as const){const text=eventText(locale,e,k=>t(locale,k));assert.ok(!text.startsWith('event.')&&!text.includes('{'),`${locale} ${e.key}: ${text}`)}
 const inbox=new EventInbox(),first=playerView(s,'seat-3');assert.deepEqual(inbox.update({...first,events:[]}),[]);
 assert.deepEqual(inbox.update(first).map(e=>e.key).filter(k=>k!=='event.port_founded'),['event.loan_offer','event.war_declared']);assert.deepEqual(inbox.update(first),[]);
});

test('room codes are nine unambiguous characters and typed codes are normalised',()=>{
 const codes=new Set(Array.from({length:200},newRoomCode));assert.equal(codes.size,200);
 for(const code of codes){assert.equal(code.length,9);assert.ok([...code].every(c=>ROOM_CODE_ALPHABET.includes(c)));assert.ok(!/[IO01]/.test(code))}
 assert.ok(/[A-Z]/.test([...codes].join(''))&&/[2-9]/.test([...codes].join('')),'codes mix letters and digits');
 assert.equal(normalizeRoomCode(' abc-def 234 '),'ABCDEF234');assert.equal(roomCodeSchema.parse('abc def 234'),'ABCDEF234');
 for(const bad of ['ABCDEF23','ABCDEF2345','ABCDEF10O','']){assert.equal(roomCodeSchema.safeParse(bad).success,false,bad)}
});
