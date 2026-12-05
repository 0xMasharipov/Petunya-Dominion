import {campaignLakes,lakeFootprintBlocked} from '../../content/src/lakes.ts';
import {CIVIC_PAVING,PAVED_CIVIC_BUILDINGS} from '../../content/src/paving.ts';
import {worldCommand,livingWorld,reservedShip,pirateTarget,isHostile} from './living-world.ts';
import {mountainBuildBlocked} from '../../content/src/mountains.ts';
import {PROMOTION_COST,REPAIR_COST} from '../../content/src/upgrades.ts';
import {AGE_REQUIREMENTS,BUILDINGS,PRICES,CONTENT_VERSION,SCALE,TECHNOLOGIES,UNITS,type Good} from '../../content/src/index.ts';
import {allocated,isShore,isLand,seaPoint,settlementAnchor,mapHeight,mapWidth} from '../../content/src/maps.ts';
import {commandSchema,type Command,type CommandResult,type Payload} from '../../protocol/src/index.ts';
import {activateLoan,BANK_PRODUCTS,cancelContract,dispatchContract,repay,requireRule,reserveContract,valueCollateral} from './commerce.ts';
import {add,fixed,holds,reserve,release,space,total,inventory} from './inventory.ts';
import {armyCommandCapacity,constructionAccess,CAPITAL_RADIUS,districtError,foundingSiteError} from './planning.ts';
import {event,makeBuilding,uid} from './state.ts';
import {inflationFactor,treasuryAction} from './treasury.ts';
import {canTravel} from './navigation.ts';
import {SpatialIndex} from './spatial.ts';
import {ROAD_LIGHT_COST,roadLightAt} from '../../content/src/roadLighting.ts';
import {connectedStroke,isRoad} from './roads.ts';
import {dimensions,permission,visible} from './visibility.ts';
import type {CampaignState,CompanyState} from './types.ts';
const controls=new Set(['ready','start','pause_vote','speed_vote','ai_vote','save','rename','continue']);
// Built once per tick. A building placed later in the same tick is added to it, so a second order cannot claim the same ground.
const placementIndexes=new WeakMap<CampaignState,{tick:number;index:SpatialIndex<CampaignState['buildings'][string]>}>();
function placementIndex(s:CampaignState) {
 const cached=placementIndexes.get(s);if(cached?.tick===s.tick)return cached.index;
 const index=new SpatialIndex<CampaignState['buildings'][string]>();
 for(const building of Object.values(s.buildings))index.insert(building);
 placementIndexes.set(s,{tick:s.tick,index});return index;
}
export function placementError(s:CampaignState,nationId:string,settlementId:string,kind:string,x:number,y:number,orientation=0) {
 const d=BUILDINGS[kind],t=s.settlements[settlementId],n=s.nations[nationId];
 if(!d)return 'error.content';if(!t||t.nationId!==nationId||t.occupiedBy)return 'error.owner';
 const district=districtError(Object.values(s.buildings),settlementId,kind,{x,y});if(district)return district;
 if(d.age>n.age)return 'error.age';if(d.faction&&d.faction!==n.faction)return 'error.faction';
 const [w,h]=orientation?[d.size[1],d.size[0]]:d.size;
 if(x<0||y<0||x+w>mapWidth(s.config.map)||y+h>mapHeight(s.config.map))return 'error.terrain';
 for(let dx=0;dx<w;dx++)for(let dy=0;dy<h;dy++)if(!isLand(s.config.map,x+dx,y+dy))return 'error.terrain';
 // The initial harbor is a server-authored exception; player expansion follows claims.
 if(mountainBuildBlocked(s.config.map,{x,y},w,h,isRoad(kind)))return 'error.mountain';
 if(lakeFootprintBlocked(campaignLakes(s.config),{x,y},w,h))return 'error.lake';
 const inClaim=constructionAccess(s.config.map,nationId,t,Object.values(s.buildings),{x:x+w/2,y:y+h/2});
 const portDistrict=d.coastal&&Object.values(s.buildings).some(b=>b.settlementId===t.id&&b.kind==='trading_harbor'&&Math.hypot(x-b.x,y-b.y)<=20);
 if(!inClaim&&!portDistrict)return 'error.territory';
 if(Object.values(s.settlements).some(other=>other.nationId!==nationId&&Math.hypot(x-other.x,y-other.y)<other.claimRadius))return 'error.territory';
 if(placementIndex(s).near({x,y},Math.max(w,h)+12).some(b=>{const [bw,bh]=dimensions(b);return x<b.x+bw&&x+w>b.x&&y<b.y+bh&&y+h>b.y}))return 'error.occupied';
 if(d.coastal&&!isShore(s.config.map,x,y,w,h))return 'error.coast';
 if(d.recipe?.allocation&&!allocated(s.config.map,d.recipe.allocation,{x,y},s.config.seed))return 'error.deposit';
 if(kind==='bridge')return 'error.crossing'; // No authored crossing exists on these sea-separated islands.
 if(n.gold<(d.cost.gold??0)*SCALE)return 'error.gold';if(!holds(t.inventory.available,fixed(d.cost)))return 'error.stock';
 return null;
}
function execute(s:CampaignState,seatId:string,p:Payload) {
 const seat=s.seats[seatId],n=s.nations[seat.nationId],own=(id:string)=>{const b=s.buildings[id];requireRule(b&&b.nationId===n.id&&!s.settlements[b.settlementId].occupiedBy,'error.owner');return b};
 requireRule(controls.has(p.type)||s.status==='running','error.paused');
 if(worldCommand(s,n.id,p))return;
 switch(p.type) {
 case 'civic_paving': {
  const b=own(p.buildingId);requireRule(PAVED_CIVIC_BUILDINGS.includes(b.kind)&&!b.construction&&b.health>0&&b.paving!==p.kind,'error.construction');
  const cost=CIVIC_PAVING[p.kind].cost,inv=s.settlements[b.settlementId].inventory,goods=fixed(cost);
  requireRule(n.gold>=cost.gold*SCALE,'error.gold');requireRule(holds(inv.available,goods),'error.stock');
  n.gold-=cost.gold*SCALE;add(inv.available,goods,-1);b.paving=p.kind;break;
 }

 case 'road_stroke': {
  requireRule(connectedStroke(p.tiles),'error.road_stroke');
  const settlement=s.settlements[p.settlementId];requireRule(settlement?.nationId===n.id&&!settlement.occupiedBy,'error.owner');
  for(const point of p.tiles){
   const old=Object.values(s.buildings).find(b=>b.x===point.x&&b.y===point.y&&isRoad(b.kind)),wasLit=!!old?.roadLights,wantsLight=!!p.lighting&&roadLightAt(point);
   if(old){
    requireRule(old.nationId===n.id&&old.settlementId===settlement.id,'error.owner');
    const rank:Record<string,number>={dirt_road:0,paved_road:1,cobblestone_road:2,concrete_road:3};
    if(old.kind===p.kind||p.kind==='dirt_road'||(rank[old.kind]!==undefined&&rank[p.kind]<rank[old.kind])){
     if(wantsLight&&!wasLit){requireRule(!old.construction,'error.construction');requireRule(n.gold>=ROAD_LIGHT_COST.gold*SCALE,'error.gold');requireRule(holds(settlement.inventory.available,fixed(ROAD_LIGHT_COST)),'error.stock');n.gold-=ROAD_LIGHT_COST.gold*SCALE;add(settlement.inventory.available,fixed(ROAD_LIGHT_COST),-1);old.roadLights=true}continue;
    }
    requireRule(rank[old.kind]!==undefined&&rank[p.kind]>rank[old.kind]&&!old.construction,'error.construction');
    delete s.buildings[old.id];
   }
   // New road tiles invalidate the placement spatial index within this same atomic stroke.
   placementIndexes.delete(s);
   const issue=placementError(s,n.id,p.settlementId,p.kind,point.x,point.y,0);requireRule(!issue,issue??'error.terrain');
   const road=makeBuilding(s,p.settlementId,p.kind,point.x,point.y,false);
   if(wasLit||wantsLight)road.roadLights=true;
   if(wantsLight&&!wasLit){road.construction!.cost.planks=(road.construction!.cost.planks??0)+ROAD_LIGHT_COST.planks*SCALE;road.construction!.gold+=ROAD_LIGHT_COST.gold*SCALE}
   requireRule(n.gold>=road.construction!.gold,'error.gold');requireRule(holds(settlement.inventory.available,road.construction!.cost),'error.stock');
   reserve(settlement.inventory,road.construction!.cost);n.gold-=road.construction!.gold;s.buildings[road.id]=road;
  }
  break;
 }
 case 'found_port': {
  const ship=s.units[p.shipId];requireRule(ship?.nationId===n.id&&ship.founder&&!ship.contractId,'error.founding_ship');
  requireRule(!Object.values(s.settlements).some(t=>t.nationId===n.id),'error.port_exists');
  const issue=foundingSiteError(s.config.map,ship,p,Object.values(s.settlements),p.orientation);requireRule(!issue,issue??'error.terrain');
  const d=BUILDINGS.trading_harbor,cost=fixed(d.cost);requireRule(holds(ship.cargo,cost)&&n.gold>=(d.cost.gold??0)*SCALE,'error.stock');
  const center=settlementAnchor(s.config.map,p),id=`settlement-${n.id.split('-')[1]}`,inv=inventory();inv.capacity=Math.max(inv.capacity,total(ship.cargo)+1000*SCALE);add(inv.available,ship.cargo);
  s.settlements[id]={id,nationId:n.id,name:n.name,...center,capital:true,occupiedBy:null,inventory:inv,claimRadius:CAPITAL_RADIUS,electricityUntil:0,shortageSeconds:0};
  const port=makeBuilding(s,id,'trading_harbor',p.x,p.y,false);port.orientation=p.orientation;reserve(inv,port.construction!.cost);n.gold-=port.construction!.gold;s.buildings[port.id]=port;
  ship.cargo={};ship.capacity=Math.floor(100*SCALE*(n.faction==='azure'?1.15:1));ship.founder=false;ship.settlementId=id;ship.orders=[];ship.path=[];event(s,'event.port_founded',[n.id]);break;
 }

 case 'build': {const error=placementError(s,n.id,p.settlementId,p.kind,p.x,p.y,p.orientation);requireRule(!error,error??'error.terrain');const b=makeBuilding(s,p.settlementId,p.kind,p.x,p.y,false);b.orientation=p.orientation;reserve(s.settlements[p.settlementId].inventory,b.construction!.cost);n.gold-=b.construction!.gold;s.buildings[b.id]=b;placementIndexes.get(s)?.index.insert(b);break}
 case 'cancel': {const b=own(p.buildingId),c=b.construction;requireRule(c,'error.construction');const remaining=c.remaining/c.total,refund=Object.fromEntries(Object.entries(c.cost).map(([g,v])=>[g,Math.floor(v*remaining)]));const i=s.settlements[b.settlementId].inventory;add(i.reserved,c.cost,-1);add(i.available,refund);n.gold+=Math.floor(c.gold*remaining);if(b.level>1){b.level--;b.construction=null}else delete s.buildings[b.id];break}
 case 'demolish': {const b=own(p.buildingId);requireRule(b.kind!=='town_hall'&&!b.construction&&!b.freightJob,'error.construction');const i=s.settlements[b.settlementId].inventory,refund=fixed(BUILDINGS[b.kind].cost);for(const g of Object.keys(refund) as Good[])refund[g]=Math.floor((refund[g]??0)/2);requireRule(space(i)>=total(refund)+total(b.inputBuffer)+total(b.outputBuffer),'error.capacity');add(i.available,refund);add(i.available,b.inputBuffer);add(i.available,b.outputBuffer);delete s.buildings[b.id];break}
 case 'upgrade': {const b=own(p.buildingId),d=BUILDINGS[b.kind],i=s.settlements[b.settlementId].inventory;requireRule(!b.construction&&b.level<3&&n.age>=Math.max(d.age,b.level),'error.age');const cost=fixed(d.cost),gold=(d.cost.gold??0)*SCALE;requireRule(n.gold>=gold&&holds(i.available,cost),'error.stock');reserve(i,cost);n.gold-=gold;b.level++;b.construction={remaining:d.seconds,total:d.seconds,cost,gold};break}
 case 'toggle': {const b=own(p.buildingId);b.enabled=!b.enabled;break}
 case 'repair': {const b=own(p.buildingId);requireRule(n.gold>=REPAIR_COST.gold*SCALE,'error.gold');n.gold-=REPAIR_COST.gold*SCALE;b.health=100;break}
 case 'promote': {const b=own(p.buildingId);requireRule(b.kind==='residence'&&b.residenceClass<3&&n.age>b.residenceClass+1,'error.age');requireRule(n.happiness>=70,'error.needs');const i=s.settlements[b.settlementId].inventory,cost=fixed(PROMOTION_COST);requireRule(holds(i.available,cost),'error.stock');add(i.available,cost,-1);b.residenceClass++;break}
 case 'research': {const t=TECHNOLOGIES.find(t=>t.id===p.technology);requireRule(t&&t.age<=n.age,'error.age');requireRule(!n.discoveries.includes(t.id)&&n.researching?.id!==t.id&&!n.researchQueue.includes(t.id),'error.researched');requireRule(!t.prerequisite||n.discoveries.includes(t.prerequisite),'error.prerequisite');requireRule(n.research>=t.cost*SCALE&&n.researchQueue.length<3,'error.research');n.research-=t.cost*SCALE;if(n.researching)n.researchQueue.push(t.id);else n.researching={id:t.id,remaining:t.seconds};break}
 case 'advance_age': {const r=AGE_REQUIREMENTS[n.age];requireRule(r&&n.age<4,'error.age');requireRule(n.population.reduce((a,b)=>a+b,0)>=r.population&&n.discoveries.filter(id=>TECHNOLOGIES.find(t=>t.id===id)?.age===n.age).length>=r.discoveries,'error.prerequisite');const settlement=Object.values(s.settlements).find(t=>t.nationId===n.id&&t.capital)!,cost=fixed(r.cost);requireRule(n.gold>=r.cost.gold*SCALE&&holds(settlement.inventory.available,cost),'error.stock');n.gold-=r.cost.gold*SCALE;add(settlement.inventory.available,cost,-1);n.age++;event(s,'event.age',[n.id],{age:n.age});break}
 case 'tax':n.tax=p.policy;break;
 case 'business_tax':n.businessTax=p.policy;break;
 case 'army_pay':n.armyPay=p.policy;break;
 case 'treasury_action':treasuryAction(s,n,p.action);break;
 case 'recruit': {const d=UNITS[p.kind],t=s.settlements[p.settlementId];requireRule(t?.nationId===n.id&&!t.occupiedBy,'error.owner');requireRule(d&&d.age<=n.age&&(!d.faction||d.faction===n.faction),'error.age');const us=Object.values(s.units).filter(u=>u.nationId===n.id);requireRule(d.cargo?us.filter(u=>u.capacity>0&&!u.founder).length<20:d.ship?us.filter(u=>UNITS[u.kind]?.ship&&!u.capacity).length<12:us.reduce((v,u)=>v+(UNITS[u.kind]?.points??0),0)+d.points<=armyCommandCapacity(Object.values(s.buildings),n.id),'error.unit_cap');requireRule(Object.values(s.buildings).some(b=>b.settlementId===t.id&&!b.construction&&b.health>0&&b.enabled&&b.kind===(d.ship?'shipyard':d.id==='caravan'?'warehouse':d.points>=4?'artillery_works':'barracks')),'error.recruitment');requireRule(n.gold>=(d.cost.gold??0)*SCALE&&holds(t.inventory.available,fixed(d.cost)),'error.stock');n.gold-=(d.cost.gold??0)*SCALE;add(t.inventory.available,fixed(d.cost),-1);let pos={x:t.x+8,y:t.y+8};if(d.ship){const h=Object.values(s.buildings).find(b=>b.settlementId===t.id&&b.kind==='trading_harbor');requireRule(h,'error.coast');pos=seaPoint(s.config.map,h)}const u:CompanyState={id:uid(s,'unit'),nationId:n.id,settlementId:t.id,kind:d.id,...pos,health:d.hp,morale:100,supply:100,orders:[],path:[],cargo:{},capacity:Math.floor(d.cargo*SCALE*(n.faction==='azure'?1.15:1)),contractId:null,cooldown:0};s.units[u.id]=u;break}
 case 'order': {for(const id of p.unitIds){const u=s.units[id];requireRule(u&&u.nationId===n.id&&!u.contractId&&!reservedShip(s,u.id),'error.owner');
  if(p.order==='load') {const ship=s.units[p.targetId??''];requireRule(!UNITS[u.kind]?.ship&&ship?.nationId===n.id&&ship.kind==='transport_barge'&&ship.capacity>0&&!ship.contractId&&!reservedShip(s,ship.id)&&!u.embarkedOn,'error.carrier');requireRule(Math.hypot(u.x-ship.x,u.y-ship.y)<24,'error.range');const kit=u.kind==='engineers'?fixed({planks:100,tools:20}):{},t=s.settlements[u.settlementId];for(const good of Object.keys(kit) as Good[])kit[good]=Math.max(0,kit[good]!-(u.cargo[good]??0));const port=Object.values(s.buildings).find(b=>b.settlementId===t.id&&b.kind==='trading_harbor')??t;requireRule(!t.occupiedBy&&(Math.hypot(u.x-t.x,u.y-t.y)<30||Math.hypot(u.x-port.x,u.y-port.y)<30),'error.range');requireRule(holds(t.inventory.available,kit),'error.stock');const weight=(ship.loadedUnitIds??[]).reduce((sum,id)=>sum+20*SCALE+total(s.units[id]?.cargo??{}),total(ship.cargo));requireRule(weight+20*SCALE+total(u.cargo)+total(kit)<=ship.capacity,'error.capacity');add(t.inventory.available,kit,-1);add(u.cargo,kit);u.embarkedOn=ship.id;u.orders=[];u.path=[];(ship.loadedUnitIds??=[]).push(u.id);continue}
  if(p.order==='unload') {requireRule(UNITS[u.kind]?.ship&&u.loadedUnitIds?.length&&!u.contractId,'error.carrier');requireRule(isLand(s.config.map,p.x,p.y)&&Math.hypot(u.x-p.x,u.y-p.y)<24,'error.range');for(const id of u.loadedUnitIds){const company=s.units[id];if(company){requireRule(canTravel(s,company,p),'error.treaty');company.embarkedOn=null;company.x=p.x;company.y=p.y}}u.loadedUnitIds=[];continue}
  requireRule(!u.embarkedOn,'error.carrier');requireRule(canTravel(s,u,p),'error.treaty');
requireRule(p.order==='outpost'||['load','unload'].includes(p.order)||p.order==='attack'&&p.targetId==='pirate-cove'&&!!UNITS[u.kind]?.ship||isLand(s.config.map,p.x,p.y)!==!!UNITS[u.kind]?.ship,'error.terrain');if(p.order==='attack'){const target=s.units[p.targetId??'']??s.buildings[p.targetId??'']??pirateTarget(s,p.targetId??'');requireRule(target&&isHostile(s,n.id,target.nationId)&&(target.nationId==='pirates'||s.time>=1800)&&(visible(s,n.id,target)||target.nationId==='pirates'&&livingWorld(s).pirates.revealed&&target.id==='pirate-cove'),'error.war')}const order={type:p.order,x:p.x,y:p.y,...(p.targetId?{targetId:p.targetId}:{})};if(p.queued){requireRule(u.orders.length<24,'error.queue');u.orders.push(order)}else{u.orders=[order];u.path=[]}}break}
 case 'cargo_transfer': {const u=s.units[p.carrierId],t=s.settlements[p.settlementId];requireRule(u?.nationId===n.id&&t?.nationId===n.id&&!u.contractId&&!reservedShip(s,u.id)&&!t.occupiedBy,'error.owner');const port=Object.values(s.buildings).find(b=>b.settlementId===t.id&&b.kind==='trading_harbor')??t;requireRule(Math.hypot(u.x-port.x,u.y-port.y)<30,'error.range');const amount=p.amount*SCALE;if(p.load){const occupied=total(u.cargo)+(u.loadedUnitIds??[]).reduce((sum,id)=>sum+20*SCALE+total(s.units[id]?.cargo??{}),0);requireRule(occupied+amount<=u.capacity&&t.inventory.available[p.good]>=amount,'error.capacity');t.inventory.available[p.good]-=amount;u.cargo[p.good]=(u.cargo[p.good]??0)+amount}else{requireRule((u.cargo[p.good]??0)>=amount&&space(t.inventory)>=amount,'error.stock');u.cargo[p.good]=(u.cargo[p.good]??0)-amount;t.inventory.available[p.good]+=amount}break}
 case 'npc_trade': {const t=s.settlements[p.settlementId];requireRule(t?.nationId===n.id&&!t.occupiedBy,'error.owner');requireRule(Object.values(s.buildings).some(b=>b.settlementId===t.id&&b.kind==='trading_harbor'&&!b.construction&&b.health>0&&b.enabled),'error.coast');const q=p.amount*SCALE,price=PRICES[p.good];if(p.buy){const cost=Math.ceil(q*price*1.2*inflationFactor(n));requireRule(s.npcStocks[p.good]>=q&&n.gold>=cost&&space(t.inventory)>=q,'error.stock');s.npcStocks[p.good]-=q;n.gold-=cost;t.inventory.available[p.good]+=q}else{requireRule(t.inventory.available[p.good]>=q&&s.npcStocks[p.good]+q<=400*SCALE,'error.stock');t.inventory.available[p.good]-=q;n.gold+=Math.floor(q*price*.65);s.npcStocks[p.good]+=q;n.tradePrestige=Math.min(1500,n.tradePrestige+p.amount)}break}
 case 'trade_offer': {requireRule(p.targetNationId!==n.id&&s.nations[p.targetNationId],'error.owner');requireRule(s.settlements[p.fromSettlementId]?.nationId===n.id&&s.settlements[p.toSettlementId]?.nationId===p.targetNationId,'error.owner');requireRule(total(p.give)+total(p.take)+p.giveGold+p.takeGold>0,'error.amount');const old=p.proposalId?s.proposals[p.proposalId]:null;if(p.proposalId)requireRule(old&&(old.from===n.id||old.to===n.id)&&old.status==='offered'&&[old.from,old.to].includes(p.targetNationId),'error.proposal');const id=old?.id??uid(s,'proposal');s.proposals[id]={id,from:n.id,to:p.targetNationId,fromSettlementId:p.fromSettlementId,toSettlementId:p.toSettlementId,give:fixed(p.give),take:fixed(p.take),giveGold:p.giveGold*SCALE,takeGold:p.takeGold*SCALE,revision:(old?.revision??0)+1,expires:s.time+300,deadline:p.deadline,repeat:p.repeat,status:'offered'};event(s,'event.trade_offer',[p.targetNationId],{nation:n.name,proposalId:id});break}
 case 'trade_accept': {const p2=s.proposals[p.proposalId];requireRule(p2?.to===n.id&&p2.status==='offered'&&p2.expires>s.time,'error.proposal');requireRule(p2.revision===p.revision,'error.revision');reserveContract(s,p2);p2.status='accepted';event(s,'event.trade_accepted',[p2.from],{nation:n.name});break}
 case 'trade_decline': {const v=s.proposals[p.proposalId];requireRule(v?.to===n.id&&v.status==='offered','error.owner');v.status='declined';event(s,'event.trade_declined',[v.from],{nation:n.name});break}
 case 'trade_cancel': {const c=s.contracts[p.contractId];requireRule(c&&(c.proposal.from===n.id||c.proposal.to===n.id),'error.owner');requireRule(!c.proposal.loanRecoveryId&&(c.status==='reserved'||c.status==='blocked'&&!c.carrierId),'error.contract_state');cancelContract(s,c);break}
 case 'ship_contract': {const c=s.contracts[p.contractId];requireRule(c&&(c.proposal.carrierNationId??c.proposal.from)===n.id,'error.owner');dispatchContract(s,c,p.carrierId);break}
 case 'treaty_offer': {requireRule(p.targetNationId!==n.id&&s.nations[p.targetNationId],'error.owner');const id=uid(s,'treaty');s.treaties[id]={id,from:n.id,to:p.targetNationId,kind:p.kind,status:'offered',expires:s.time+p.duration,noticeSeconds:60,bond:0};event(s,'event.treaty_offer',[p.targetNationId],{nation:n.name,treaty:p.kind,treatyId:id});break}
 case 'treaty_accept': {const t=s.treaties[p.treatyId];requireRule(t?.to===n.id&&t.status==='offered'&&t.expires>s.time,'error.owner');if(t.kind==='alliance')requireRule(!Object.values(s.treaties).some(a=>a.status==='active'&&a.kind==='alliance'&&[a.from,a.to].some(id=>id===t.from||id===t.to)),'error.alliance');t.status='active';if(t.kind==='ceasefire'||t.kind==='alliance'){n.wars=n.wars.filter(id=>id!==t.from);s.nations[t.from].wars=s.nations[t.from].wars.filter(id=>id!==n.id)}event(s,'event.treaty_accepted',[t.from],{nation:n.name,treaty:t.kind});break}
 case 'treaty_decline': {const t=s.treaties[p.treatyId];requireRule(t?.to===n.id&&t.status==='offered','error.owner');t.status='ended';event(s,'event.treaty_declined',[t.from],{nation:n.name,treaty:t.kind});break}
 case 'treaty_end': {const t=s.treaties[p.treatyId];requireRule(t&&(t.from===n.id||t.to===n.id)&&t.status==='active','error.owner');t.status='ended';n.reputation=Math.max(0,n.reputation-10);event(s,'event.treaty_ended',[t.from===n.id?t.to:t.from],{nation:n.name,treaty:t.kind});break}
 case 'war': {const other=s.nations[p.targetNationId];requireRule(other&&other.id!==n.id&&s.time>=1800,'error.peace');requireRule(!permission(s,n.id,other.id,'ceasefire')&&!permission(s,n.id,other.id,'non_aggression')&&!permission(s,n.id,other.id,'alliance'),'error.treaty');if(!n.wars.includes(other.id)){n.wars.push(other.id);other.wars.push(n.id);event(s,'event.war_declared',[other.id],{nation:n.name})}for(const c of Object.values(s.contracts))if(!c.exchanged&&['reserved','in_transit'].includes(c.status)&&[c.proposal.from,c.proposal.to].includes(n.id)&&[c.proposal.from,c.proposal.to].includes(other.id)){c.status='blocked';c.reason='error.war'}break}
 case 'liberate': {const t=s.settlements[p.settlementId];requireRule(t&&(t.nationId===n.id||t.occupiedBy===n.id),'error.owner');requireRule(t.occupiedBy===n.id||Object.values(s.units).some(u=>u.nationId===n.id&&Math.hypot(u.x-t.x,u.y-t.y)<12),'error.range');t.occupiedBy=null;break}
 case 'bank_quote': {const product=BANK_PRODUCTS[p.product];requireRule(n.age>=product.age,'error.age');const bank=livingWorld(s).bank;requireRule(bank.reserve>=product.principal*SCALE,'error.bank_liquidity');requireRule(!Object.values(s.loans).some(l=>l.borrower===n.id&&l.lender==='bank'&&['active','overdue'].includes(l.status)),'error.loan_active');const id=uid(s,'quote');s.quotes[id]={id,nationId:n.id,principal:product.principal*SCALE,fee:Math.max(0,product.fee-(n.faction==='aurelian'?1:0)-(n.discoveries.includes('accounting')?1:0)-(bank.charters[n.id]==='cooperative'?1:0)),term:product.term,expires:s.time+60};break}
 case 'bank_accept': {const q=s.quotes[p.quoteId];requireRule(q?.nationId===n.id&&q.expires>s.time,'error.quote');requireRule(!Object.values(s.loans).some(l=>l.borrower===n.id&&l.lender==='bank'&&['active','overdue'].includes(l.status)),'error.loan_active');requireRule(livingWorld(s).bank.reserve>=q.principal,'error.bank_liquidity');const id=uid(s,'loan'),l={id,lender:'bank',borrower:n.id,principal:q.principal,interest:q.fee,total:Math.ceil(q.principal*(100+q.fee)/100),paid:0,term:q.term,started:s.time,nextPayment:0,status:'offered' as const,settlementId:'',collateral:{},valuation:0};s.loans[id]=l;activateLoan(s,l);delete s.quotes[q.id];break}
 case 'loan_offer': {requireRule(s.nations[p.borrowerId]&&p.borrowerId!==n.id,'error.owner');const id=uid(s,'loan'),collateral=fixed(p.collateral);s.loans[id]={id,lender:n.id,borrower:p.borrowerId,principal:p.principal*SCALE,interest:p.interest,total:Math.ceil(p.principal*SCALE*(100+p.interest)/100),paid:0,term:p.term,started:s.time,nextPayment:0,status:'offered',settlementId:p.settlementId,collateral,valuation:valueCollateral(collateral)};event(s,'event.loan_offer',[p.borrowerId],{nation:n.name,gold:p.principal});break}
 case 'loan_accept': {const l=s.loans[p.loanId];requireRule(l?.borrower===n.id,'error.owner');activateLoan(s,l);break}
 case 'collect_collateral': {const l=s.loans[p.loanId],destination=s.settlements[p.settlementId];requireRule(l?.lender===n.id&&l.status==='defaulted'&&l.claimedCollateral&&!l.recoveryContractId&&destination?.nationId===n.id,'error.loan_state');const i=s.settlements[l.settlementId].inventory;requireRule(holds(i.collateral,l.claimedCollateral),'error.collateral');add(i.collateral,l.claimedCollateral,-1);add(i.available,l.claimedCollateral);const proposal={id:uid(s,'recovery'),from:l.borrower,to:l.lender,fromSettlementId:l.settlementId,toSettlementId:p.settlementId,give:{...l.claimedCollateral},take:{},giveGold:0,takeGold:0,revision:1,expires:s.time+3600,deadline:3600,repeat:1,status:'accepted' as const,carrierNationId:n.id,loanRecoveryId:l.id};const c=reserveContract(s,proposal);l.recoveryContractId=c.id;break}
 case 'repay': {const l=s.loans[p.loanId];requireRule(l?.borrower===n.id,'error.owner');repay(s,l,p.amount*SCALE);break}
 case 'restructure': {const l=s.loans[p.loanId];requireRule(l?.borrower===n.id&&l.lender!=='bank'&&['active','overdue'].includes(l.status),'error.owner');l.restructureTerm=p.term;break}
 case 'restructure_accept': {const l=s.loans[p.loanId];requireRule(l?.lender===n.id&&l.restructureTerm&&['active','overdue'].includes(l.status),'error.owner');requireRule(l.restructureTerm===p.term,'error.revision');l.term+=l.restructureTerm;l.nextPayment=s.time+300;l.status='active';delete l.graceUntil;delete l.restructureTerm;break}
 case 'ready':requireRule(s.status==='lobby','error.lobby');seat.ready=p.ready;break;
 case 'start': requireRule(s.hostSeatId===seatId&&s.status==='lobby','error.owner');requireRule(Object.values(s.seats).filter(v=>v.human).every(v=>v.ready&&v.connected),'error.ready');s.status='running';break;
 case 'pause_vote': {requireRule(['running','paused','suspended'].includes(s.status),'error.lobby');s.pauseVotes[seatId]=p.pause;const humans=Object.values(s.seats).filter(v=>v.human&&v.connected);if(humans.every(v=>s.pauseVotes[v.id]===p.pause)){if(!p.pause)requireRule(Object.values(s.seats).filter(v=>v.human).every(v=>v.connected||v.defensiveAI),'error.disconnected');s.status=p.pause?'paused':'running';s.pauseReason=p.pause?'tactical':'';s.pauseVotes={}}break}
 case 'speed_vote': {s.speedVotes[seatId]=p.speed;if(Object.values(s.seats).filter(v=>v.human&&v.connected).every(v=>s.speedVotes[v.id]===p.speed)){s.speed=p.speed;s.speedVotes={}}break}
 case 'ai_vote': {requireRule(s.pauseReason==='disconnect'&&Object.values(s.seats).some(v=>v.human&&!v.connected),'error.disconnected');if(!s.aiVotes.includes(seatId))s.aiVotes.push(seatId);if(Object.values(s.seats).filter(v=>v.human&&v.connected).every(v=>s.aiVotes.includes(v.id))){for(const v of Object.values(s.seats))if(v.human&&!v.connected)v.defensiveAI=true;s.status='running';s.pauseReason='';s.aiVotes=[]}break}
 case 'save':event(s,'event.saved',[n.id]);break;
 case 'rename':n.name=p.name;n.color=p.color;if(p.heraldry){n.heraldry={...p.heraldry,primary:p.color}}else if(n.heraldry)n.heraldry={...n.heraldry,primary:p.color};break;
 case 'continue':requireRule(s.status==='finished','error.result');s.continued=true;s.status='running';break;
 }
}
export function applyCommand(current:CampaignState,seatId:string,input:unknown):{state:CampaignState;result:CommandResult} {
 const parsed=commandSchema.safeParse(input),id=parsed.success?parsed.data.id:'invalid';
 const rejected=(key:string)=>{const result:CommandResult={id,accepted:false,tick:current.tick,key};if(!parsed.success||!current.seats[seatId])return {state:current,result};const state={...current,results:{...current.results,[seatId+':'+id]:result},seats:{...current.seats,[seatId]:{...current.seats[seatId],sequence:Math.max(current.seats[seatId].sequence,parsed.data.sequence)}}};return {state,result}};
 if(!parsed.success)return rejected('error.command');const command:Command=parsed.data;
 const cacheKey=seatId+':'+id;if(current.results[cacheKey])return {state:current,result:current.results[cacheKey]};
 const seat=current.seats[seatId];if(!seat)return rejected('error.owner');if(command.contentVersion!==CONTENT_VERSION)return rejected('error.version');if(command.sequence<=seat.sequence)return rejected('error.sequence');
 // Commands change at most one existing building. Keep other building records
 // out of the transaction clone; ticking already owns and mutates live state.
 // The target is cloned before validation/execution so rejection is atomic.
 const {buildings,...rest}=current;
 const s:CampaignState={...structuredClone(rest),buildings:{...buildings}};
 if(['civic_action','incident_choice'].includes(command.payload.type)){for(const [id,b]of Object.entries(buildings))s.buildings[id]=structuredClone(b)}
 if('buildingId' in command.payload){const target=buildings[command.payload.buildingId];if(target)s.buildings[target.id]=structuredClone(target)}
 let result:CommandResult;
 try{execute(s,seatId,command.payload);result={id,accepted:true,tick:s.tick,key:'command.accepted'}}catch(e){return rejected(e instanceof Error?e.message:'error.command')}
 s.seats[seatId].sequence=command.sequence;s.results[cacheKey]=result;
 return {state:s,result};
}
export function setConnected(s:CampaignState,seatId:string,connected:boolean) {
 const seat=s.seats[seatId];requireRule(seat?.human,'error.owner');const wasDefensive=seat.defensiveAI;seat.connected=connected;seat.defensiveAI=false;s.aiVotes=[];s.pauseVotes={};
 if(s.status==='lobby'||s.status==='finished')return;
 if(!connected){s.status=Object.values(s.seats).some(v=>v.human&&v.connected)?'paused':'suspended';s.pauseReason='disconnect'}
 else if(s.status==='suspended'||wasDefensive&&s.status==='running'){s.status='paused';s.pauseReason='disconnect'}
}
