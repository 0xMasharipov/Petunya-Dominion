import {livingWorld,reservedShip} from './living-world.ts';
import {PRICES,SCALE,UNITS,type Goods} from '../../content/src/index.ts';
import {harborPoint,islandAt,seaPoint} from '../../content/src/maps.ts';
import {add,fixed,holds,reserve,release,space,total} from './inventory.ts';
import {uid,event,ledger} from './state.ts';
import {permission} from './visibility.ts';
import {pathfind} from './pathfinding.ts';
import type {CampaignState,LoanContract,TradeContract,TradeProposal} from './types.ts';
export function requireRule(ok:unknown,key:string):asserts ok {if(!ok)throw new Error(key)}
export function reserveContract(s:CampaignState,p:TradeProposal,c?:TradeContract) {
 const a=s.settlements[p.fromSettlementId],b=s.settlements[p.toSettlementId],na=s.nations[p.from],nb=s.nations[p.to];
 requireRule(a&&b&&a.nationId===p.from&&b.nationId===p.to,'error.owner');
 requireRule(p.loanRecoveryId||!na.wars.includes(nb.id),'error.war');
 requireRule(holds(a.inventory.available,p.give)&&holds(b.inventory.available,p.take),'error.stock');
 requireRule(na.gold>=p.giveGold&&nb.gold>=p.takeGold,'error.gold');
 requireRule(space(a.inventory)>=total(p.take)&&space(b.inventory)>=total(p.give),'error.capacity');
 reserve(a.inventory,p.give);reserve(b.inventory,p.take);add(a.inventory.inbound,p.take);add(b.inventory.inbound,p.give);
 na.gold-=p.giveGold;na.reservedGold+=p.giveGold;nb.gold-=p.takeGold;nb.reservedGold+=p.takeGold;
 if(c){c.status='reserved';c.exchanged=false;c.carrierId=null;c.shipmentId=null;c.deadline=s.time+p.deadline;return c}
 const contract:TradeContract={id:uid(s,'contract'),proposal:structuredClone(p),status:'reserved',carrierId:null,shipmentId:null,installment:1,deadline:s.time+p.deadline,exchanged:false};contract.origin={x:a.x,y:a.y};contract.destination={x:b.x,y:b.y};s.contracts[contract.id]=contract;return contract;
}
export function cancelContract(s:CampaignState,c:TradeContract,lost=false) {
 const p=c.proposal,a=s.settlements[p.fromSettlementId].inventory,b=s.settlements[p.toSettlementId].inventory;
 if(c.exchanged) {if(lost){add(a.inbound,p.take,-1);add(b.outbound,p.take,-1);c.status='cargo_lost';if(c.shipmentId)delete s.shipments[c.shipmentId];const u=c.carrierId?s.units[c.carrierId]:null;if(u){u.cargo={};u.contractId=null;u.orders=[];u.path=[]}}return}
 if(c.status==='reserved'||c.status==='blocked'&&!c.carrierId)release(a,p.give);
 else {add(a.outbound,p.give,-1);const u=c.carrierId?s.units[c.carrierId]:null;if(u){u.cargo={};u.contractId=null;u.orders=[];u.path=[]}}
 release(b,p.take);add(a.inbound,p.take,-1);add(b.inbound,p.give,-1);
 for(const [n,g] of [[p.from,p.giveGold],[p.to,p.takeGold]] as const){s.nations[n].reservedGold-=g;s.nations[n].gold+=g}
 if(p.loanRecoveryId&&!lost){add(a.available,p.give,-1);add(a.collateral,p.give);delete s.loans[p.loanRecoveryId].recoveryContractId}
 c.status=lost?'cargo_lost':'canceled';if(c.shipmentId)delete s.shipments[c.shipmentId];event(s,'event.contract_canceled',[p.from,p.to]);
}
export function dispatchContract(s:CampaignState,c:TradeContract,carrierId:string) {
 requireRule(c.status==='reserved','error.contract_state');const p=c.proposal,u=s.units[carrierId];
 requireRule(u&&u.nationId===(p.carrierNationId??p.from)&&!u.contractId&&!reservedShip(s,u.id),'error.carrier');requireRule(total(p.give)<=u.capacity&&total(p.take)<=u.capacity,'error.capacity');
 requireRule(total(u.cargo)===0&&!u.loadedUnitIds?.length&&!u.embarkedOn,'error.carrier');
 const a=s.settlements[p.fromSettlementId],b=s.settlements[p.toSettlementId],maritime=islandAt(s.config.map,a.x,a.y)!==islandAt(s.config.map,b.x,b.y);
 requireRule(maritime?!!UNITS[u.kind]?.ship:u.kind==='caravan','error.carrier');
 const source=maritime?seaPoint(s.config.map,harborPoint(s.config.map,a)):a;
 requireRule(Math.hypot(u.x-source.x,u.y-source.y)<30,'error.range');
 const dest=maritime?seaPoint(s.config.map,harborPoint(s.config.map,b)):b;
 requireRule(pathfind(s.config.map,u,dest,maritime),'error.route');
 add(a.inventory.reserved,p.give,-1);add(a.inventory.outbound,p.give);u.cargo={...p.give};u.contractId=c.id;u.orders=[{type:'move',...dest}];u.path=[];
 c.status='in_transit';c.carrierId=u.id;c.shipmentId=uid(s,'shipment');s.shipments[c.shipmentId]={id:c.shipmentId,contractId:c.id,carrierId:u.id,position:{x:u.x,y:u.y},leg:'outgoing',cargo:{...p.give}};
}
export function updateContracts(s:CampaignState) {
 for(const p of Object.values(s.proposals))if(p.status==='offered'&&p.expires<=s.time)p.status='expired';
 for(const t of Object.values(s.treaties))if(t.status==='active'&&t.expires<=s.time)t.status='ended';
 for(const c of Object.values(s.contracts)) {
  if(!['reserved','in_transit','returning','blocked'].includes(c.status))continue;
  const p=c.proposal,a=s.settlements[p.fromSettlementId],b=s.settlements[p.toSettlementId];
  if(c.status==='reserved'&&s.time>c.deadline){cancelContract(s,c);c.status='expired';continue}
  const war=s.nations[p.from].wars.includes(p.to);
  if(war&&!c.exchanged){c.status='blocked';c.reason='error.war';continue}
  if(c.status==='blocked'){c.status=c.carrierId?'in_transit':'reserved';c.reason=undefined}
  if(!c.carrierId)continue;const u=s.units[c.carrierId];if(!u){cancelContract(s,c,true);continue}
  const sh=c.shipmentId?s.shipments[c.shipmentId]:null;if(sh)sh.position={x:u.x,y:u.y};
  if(u.orders.length||u.path.length)continue;
  const destination=UNITS[u.kind]?.ship?seaPoint(s.config.map,harborPoint(s.config.map,c.exchanged?a:b)):(c.exchanged?a:b);
  if(Math.hypot(u.x-destination.x,u.y-destination.y)>15){c.status='blocked';c.reason='error.route';continue}
  if(c.status==='in_transit') {
   // All parties' stock and money were locked at acceptance. This exchange is one durable tick transaction.
   requireRule(holds(b.inventory.reserved,p.take),'error.stock');
   add(a.inventory.outbound,p.give,-1);add(b.inventory.inbound,p.give,-1);add(b.inventory.available,p.give);
   add(b.inventory.reserved,p.take,-1);add(b.inventory.outbound,p.take);u.cargo={...p.take};
   s.nations[p.from].reservedGold-=p.giveGold;s.nations[p.to].reservedGold-=p.takeGold;s.nations[p.from].gold+=p.takeGold;s.nations[p.to].gold+=p.giveGold;
   c.exchanged=true;c.status='returning';s.nations[p.from].statistics.delivered+=total(p.give);s.nations[p.to].statistics.delivered+=total(p.take);
   ledger(s,'ledger.trade',[p.from,p.to],p.giveGold-p.takeGold,c.id);
   if(p.loanRecoveryId){const loan=s.loans[p.loanRecoveryId];loan.recoveredValue=valueCollateral(p.give);c.status='fulfilled';u.cargo={};u.contractId=null;if(c.shipmentId)delete s.shipments[c.shipmentId];ledger(s,'ledger.collateral',[p.from,p.to],loan.recoveredValue,loan.id);continue}
   const dest=UNITS[u.kind]?.ship?seaPoint(s.config.map,harborPoint(s.config.map,a)):a;u.orders=[{type:'move',...dest}];u.path=[];
   if(sh){sh.leg='return';sh.cargo={...p.take}}
  } else if(c.status==='returning') {
   add(b.inventory.outbound,p.take,-1);add(a.inventory.inbound,p.take,-1);add(a.inventory.available,p.take);u.cargo={};u.contractId=null;if(c.shipmentId)delete s.shipments[c.shipmentId];c.status='fulfilled';u.experience=(u.experience??0)+1;event(s,'event.contract_fulfilled',[p.from,p.to]);
   if(c.installment<p.repeat) {try{reserveContract(s,p,c);c.installment++}catch{c.status='expired';c.reason='error.stock'}}
  }
 }
}
export const BANK_PRODUCTS={relief:{age:2,principal:500,term:900,fee:5},commercial:{age:3,principal:1500,term:1800,fee:8},industrial:{age:4,principal:3000,term:3600,fee:12}};
export function valueCollateral(goods:Goods) {return Object.entries(goods).reduce((sum,[g,n])=>sum+n*PRICES[g as keyof typeof PRICES],0)}
export function activateLoan(s:CampaignState,l:LoanContract) {
 const n=s.nations[l.borrower];requireRule(l.status==='offered','error.loan_state');
 if(l.lender!=='bank') {const lender=s.nations[l.lender],settlement=s.settlements[l.settlementId];requireRule(settlement?.nationId===n.id,'error.owner');requireRule(lender.gold>=l.principal,'error.gold');requireRule(valueCollateral(l.collateral)>=Math.ceil(l.total*110/100),'error.collateral');requireRule(holds(settlement.inventory.available,l.collateral),'error.stock');add(settlement.inventory.available,l.collateral,-1);add(settlement.inventory.collateral,l.collateral);lender.gold-=l.principal}
 if(l.lender!=='bank'){const t=s.settlements[l.settlementId];l.collateralLocation=harborPoint(s.config.map,t)}
 if(l.lender==='bank'){const bank=livingWorld(s).bank;requireRule(bank.reserve>=l.principal,'error.bank_liquidity');bank.reserve-=l.principal}
 n.gold+=l.principal;l.status='active';l.started=s.time;l.nextPayment=s.time+300;ledger(s,'ledger.loan',[l.borrower,l.lender],l.principal,l.id);
}
export function repay(s:CampaignState,l:LoanContract,amount:number) {
 requireRule(['active','overdue'].includes(l.status),'error.loan_state');const n=s.nations[l.borrower];
 const accrued=Math.floor(l.principal*l.interest*Math.min(l.term,s.time-l.started)/(100*l.term));
 const payoff=l.principal+accrued-l.paid,payment=Math.min(amount,Math.max(0,payoff));requireRule(n.gold>=payment,'error.gold');
 n.gold-=payment;l.paid+=payment;if(l.lender!=='bank')s.nations[l.lender].gold+=payment;else livingWorld(s).bank.reserve+=payment;ledger(s,'ledger.repayment',[l.borrower,l.lender],payment,l.id);
 if(l.paid>=l.principal+accrued){l.status='repaid';if(l.lender!=='bank'){const inv=s.settlements[l.settlementId].inventory;add(inv.collateral,l.collateral,-1);add(inv.available,l.collateral)}event(s,'event.loan_repaid',[l.borrower,l.lender])}
 else {const due=Math.min(l.total,Math.floor((s.time-l.started)/300)*Math.ceil(l.total/(l.term/300)));if(l.paid>=due){l.status='active';delete l.graceUntil;l.nextPayment=l.started+(Math.floor((s.time-l.started)/300)+1)*300}}
}
export function updateLoans(s:CampaignState) {for(const [id,q]of Object.entries(s.quotes))if(q.expires<s.time)delete s.quotes[id];
 for(const l of Object.values(s.loans)) {
  if(!['active','overdue'].includes(l.status))continue;
  if(l.status==='active'&&s.time>=l.nextPayment) {l.status='overdue';l.graceUntil=s.time+300;event(s,'event.loan_overdue',[l.borrower,l.lender]);}
  if(l.status==='overdue'&&s.time>=(l.graceUntil??Infinity)) {l.status='defaulted';
   if(l.lender!=='bank'){let remaining=l.total-l.paid;const claim:Goods={},inv=s.settlements[l.settlementId].inventory;for(const [good,quantity]of Object.entries(l.collateral)){const g=good as keyof typeof PRICES,claimed=Math.min(quantity,Math.floor(remaining/PRICES[g]));claim[g]=claimed;remaining-=claimed*PRICES[g];const released=quantity-claimed;inv.collateral[g]-=released;inv.available[g]+=released}l.claimedCollateral=claim}
   s.nations[l.borrower].reputation=Math.max(0,s.nations[l.borrower].reputation-20);event(s,'event.loan_default',[l.borrower,l.lender]);ledger(s,'ledger.default',[l.borrower,l.lender],l.total-l.paid,l.id)}
 }
}
export function hasTradeRights(s:CampaignState,a:string,b:string) {return permission(s,a,b,'trade')&&!permission(s,a,b,'embargo')}
