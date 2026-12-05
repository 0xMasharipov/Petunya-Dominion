import {updateWorld,settlementYield,taxYield,researchYield,pirateTarget,isHostile,damagePirate,reservedShip,recordShot} from './living-world.ts';
import {isFreightHub,storageBonus,providesService,BUILDINGS,CAPACITY,GOODS,SCALE,TECHNOLOGIES,UNITS,type Good,type Goods} from '../../content/src/index.ts';
import {isLand,seaPoint} from '../../content/src/maps.ts';
import {plateauFootprint} from '../../content/src/mountains.ts';
import {isRoad} from './roads.ts';
import {applyCommand} from './commands.ts';
import {cancelContract,repay,updateContracts,updateLoans} from './commerce.ts';
import {add,fixed,holds,space,total,inventory} from './inventory.ts';
import {pathfind} from './pathfinding.ts';
import {planAI} from './ai.ts';
import {armyCommandCapacity} from './planning.ts';
import {BUSINESS_TAX,emptyFinance,inflationFactor,payForces,treasuryMood} from './treasury.ts';
import {residenceCapacity,residenceTaxPerMinute,satisfactionScore} from './citizens.ts';
import {canTravel,blockedNavigation} from './navigation.ts';
import {event,uid,makeBuilding} from './state.ts';
import {dimensions,permission,updateVision,visible} from './visibility.ts';
import type {BuildingState,CampaignState,CompanyState,SettlementState} from './types.ts';
export const TICKS_PER_SECOND=20;
function distance(a:{x:number;y:number},b:{x:number;y:number}) {return Math.hypot(a.x-b.x,a.y-b.y)}
/** The gold a nation receives with the Summit Builder achievement. */
export const SUMMIT_BUILDER_GOLD=2000;
/** The first building a nation completes on a mountain plateau earns the Summit Builder achievement and its gold, once. Roads do not count. */
function summitAward(s:CampaignState,b:BuildingState){
 const n=s.nations[b.nationId];if(!n||isRoad(b.kind)||n.achievements?.includes('summit_builder'))return;const [w,h]=dimensions(b);if(!plateauFootprint(s.config.map,b,w,h))return;
 (n.achievements??=[]).push('summit_builder');n.gold+=SUMMIT_BUILDER_GOLD*SCALE;event(s,'event.achievement_summit',[n.id],{settlement:s.settlements[b.settlementId]?.name??'',gold:SUMMIT_BUILDER_GOLD});
}
function working(b:BuildingState) {return !b.construction&&b.enabled&&b.health>0}
function roadNetwork(s:CampaignState,t:SettlementState) {
 const roads=Object.values(s.buildings).filter(b=>b.settlementId===t.id&&['dirt_road','paved_road','cobblestone_road','concrete_road','railway','bridge'].includes(b.kind)&&working(b));
 const warehouses=Object.values(s.buildings).filter(b=>b.settlementId===t.id&&isFreightHub(b.kind)&&working(b));
 const atPoint=new Map(roads.map(r=>[`${r.x},${r.y}`,r]));
 const queue=roads.filter(r=>warehouses.some(w=>touching(r,w,3))),connected=new Set(queue.map(r=>r.id));
 for(let at=0;at<queue.length;at++){const r=queue[at];for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const next=atPoint.get(`${r.x+dx},${r.y+dy}`);if(next&&!connected.has(next.id)){connected.add(next.id);queue.push(next)}}}
 return roads.filter(r=>connected.has(r.id));
}
function touching(a:{x:number;y:number},b:BuildingState,range=2) {const [w,h]=dimensions(b);return a.x>=b.x-range&&a.x<=b.x+w+range&&a.y>=b.y-range&&a.y<=b.y+h+range}
export function economy(s:CampaignState) {
 const season=Math.floor(s.time/900)%4;
 for(const nation of Object.values(s.nations)){nation.taxIncome=0;nation.finance=emptyFinance()}
 for(const t of Object.values(s.settlements)) {
  const n=s.nations[t.nationId],f=n.finance!,levy=BUSINESS_TAX[n.businessTax??'none'],mood=treasuryMood(n,s.time),i=t.inventory,buildings=Object.values(s.buildings).filter(b=>b.settlementId===t.id),roads=roadNetwork(s,t);
  const workingByKind=new Map<string,BuildingState[]>();
  for(const building of buildings)if(working(building)){const list=workingByKind.get(building.kind);if(list)list.push(building);else workingByKind.set(building.kind,[building])}
  i.capacity=(4000+buildings.filter(b=>storageBonus(b.kind)>0&&working(b)).reduce((sum,b)=>sum+storageBonus(b.kind)*b.level,0))*SCALE;
  // Preserve protected cargo and collateral if a warehouse is damaged or demolished.
  i.capacity=Math.max(i.capacity,total(i.available)+total(i.reserved)+total(i.inbound)+total(i.collateral));
  let workers=buildings.filter(b=>b.kind==='residence'&&working(b)).reduce((sum,b)=>sum+b.residents,0),handling=40*SCALE;
  const power=buildings.find(b=>b.kind==='power_station'&&working(b));if(power&&i.available.fuel>=2*SCALE&&Math.floor(s.time)%30===0){i.available.fuel-=2*SCALE;t.electricityUntil=s.time+30}
  for(const b of buildings) {
   const d=BUILDINGS[b.kind];
   if(b.freightJob){const job=b.freightJob;job.remaining--;if(job.remaining<=0){if(job.direction==='output'){add(i.inbound,job.goods,-1);add(i.available,job.goods)}else{add(i.outbound,job.goods,-1);add(b.health>0?b.inputBuffer:i.available,job.goods)}delete b.freightJob}}
   if(!working(b)){b.operating=b.health<=0?'ruined':b.construction?'construction':'idle';continue}
   const needs=Math.ceil(d.workers*(1+(b.level-1)*.2));
   if(needs>workers){b.operating='workers';continue}workers-=needs;
   const upkeep=d.upkeep*SCALE/60*inflationFactor(n);if(n.gold<upkeep){b.operating='funds';continue}n.gold-=Math.floor(upkeep);f.upkeep+=Math.floor(upkeep)*60;
   if(d.researchRate)n.research+=Math.round(d.researchRate*SCALE*researchYield(s,t));
   if(d.id==='school'||d.id==='university')n.research+=Math.round((d.id==='university'?.5:.12)*SCALE*researchYield(s,t));
   if(!d.recipe||d.id==='power_station'){b.operating='working';continue}
   const r=d.recipe;
   if(!roads.some(road=>touching(road,b))&&!d.coastal){b.operating='transport';continue}
   if(handling<=0){b.operating='congestion';continue}
   // Buffer transfers reserve a cart job. Distance and road surface determine its travel time.
   const cycleInput=fixed(r.input),nearest=roads.filter(road=>touching(road,b)).sort((a,c)=>distance(a,b)-distance(c,b))[0];
   const warehouse=buildings.filter(w=>isFreightHub(w.kind)&&working(w)).sort((a,c)=>distance(a,b)-distance(c,b))[0];
   const travel=Math.max(1,Math.ceil((warehouse?distance(warehouse,b):8)/(nearest?.kind==='railway'?16:nearest?.kind==='concrete_road'?12:nearest?.kind==='cobblestone_road'?11:nearest?.kind==='paved_road'?10:8)));
   if(!b.freightJob&&total(b.outputBuffer)>0&&space(i)>=total(b.outputBuffer)&&handling>=total(b.outputBuffer)){
    const cargo={...b.outputBuffer};b.outputBuffer={};add(i.inbound,cargo);handling-=total(cargo);b.freightJob={goods:cargo,direction:'output',remaining:travel,total:travel};
   }
   if(!b.freightJob){const cargo:Goods={};for(const [good,q]of Object.entries(cycleInput)){const g=good as Good,need=Math.max(0,q*2-(b.inputBuffer[g]??0)),move=Math.min(need,i.available[g],handling);if(move>0){i.available[g]-=move;handling-=move;cargo[g]=move}}
    if(total(cargo)>0){add(i.outbound,cargo);b.freightJob={goods:cargo,direction:'input',remaining:travel,total:travel}}
   }
   if(!holds(b.inputBuffer,cycleInput)){b.operating=b.freightJob?.direction==='input'?'freight':'input';continue}
   if(total(b.outputBuffer)>=total(fixed(r.output))*2&&total(b.outputBuffer)>0){b.operating='storage';continue}
   b.operating='working';b.cycle++;
   // Workshops pay the business levy while they run. A heavier levy also leaves them less to reinvest in output.
   if(levy.rate){const due=Math.floor((1+d.upkeep)*b.level*levy.rate*SCALE/60);n.gold+=due;f.businessTax+=due*60}
   if(r.treasury)f.production+=Math.floor(r.treasury*(1000+(b.level-1)*350)*levy.output)*2;
   if(b.cycle<30)continue;b.cycle=0;add(b.inputBuffer,cycleInput,-1);
   let permille=Math.floor((1000+(b.level-1)*350)*settlementYield(s,t,b.kind)*levy.output);
   if(r.crop)permille=Math.floor(permille*[1000,1150,1250,650][season]/1000);
   if(n.faction==='verdant'&&(r.crop||['cattle_farm','sheep_farm'].includes(b.kind)))permille=Math.floor(permille*1.1);
   if(n.faction==='ironridge'&&['iron_furnace','steelworks'].includes(b.kind))permille=Math.floor(permille*1.1);
   if(r.electricity&&t.electricityUntil>s.time)permille=Math.floor(permille*1.25);
   if(n.discoveries.includes('automation'))permille=Math.floor(permille*1.1);
   if((b.kind==='lumber_camp'&&n.discoveries.includes('forestry'))||(r.crop&&n.discoveries.includes('crop_rotation')))permille=Math.floor(permille*1.1);
   const exclusive=(r.crop&&(workingByKind.get('agricultural_institute')??[]).some(x=>distance(x,b)<32))||(['iron_furnace','steelworks','copper_smelter'].includes(b.kind)&&(workingByKind.get('central_foundry')??[]).some(x=>distance(x,b)<32));if(exclusive)permille=Math.floor(permille*1.1);
   if(r.treasury)n.gold+=Math.floor(r.treasury*permille);
   for(const [g,q] of Object.entries(r.output)){const output=Math.floor(q*permille);b.outputBuffer[g as Good]=(b.outputBuffer[g as Good]??0)+output;n.statistics.produced+=output}
  }
  const homes=buildings.filter(b=>b.kind==='residence'&&working(b)),population=homes.reduce((sum,b)=>sum+b.residents,0);
  let food=Math.ceil(population*SCALE/600),fed=food;
  for(const [g,equivalent] of [['fish',1],['bread',1],['meat',2]] as const){const use=Math.min(i.available[g],Math.ceil(food/equivalent));i.available[g]-=use;food-=use*equivalent;if(food<=0)break}
  fed-=Math.max(0,food);const healthy=food<=0;t.shortageSeconds=healthy?0:t.shortageSeconds+1;
  let satisfied=0;
  for(const home of homes){
   const services=['town_hall','well','marketplace','general_store',...(home.residenceClass>=1?['police_station']:[]),...(home.residenceClass>=2?['school','hospital']:[]),...(home.residenceClass>=3?['university']:[])];
   const covered=services.filter(service=>buildings.some(b=>working(b)&&providesService(b.kind,service)&&distance(b,home)<40)).length;
   const requiredGoods=home.residenceClass===0?[]:home.residenceClass===1?['garments']:home.residenceClass===2?['garments','beer']:['garments','medicine','newspapers'];
   let supplied=0;
   for(const good of requiredGoods){const g=good as Good,q=Math.ceil(home.residents*SCALE/3600);if(i.available[g]>=q){i.available[g]-=q;supplied++}}
   const requiresPower=home.residenceClass===3,powered=t.electricityUntil>=s.time;
   const amenity=Math.max(0,...buildings.filter(b=>working(b)&&b.operating==='working'&&distance(b,home)<(BUILDINGS[b.kind].amenityRadius??40)).map(b=>BUILDINGS[b.kind].happinessBonus??0));
   home.satisfaction=Math.max(0,Math.min(100,mood+amenity+((s.world?.unrest[t.id]?.festivalUntil??0)>s.time?5:0)+satisfactionScore(healthy,covered,services.length,supplied+(requiresPower&&powered?1:0),requiredGoods.length+(requiresPower?1:0),n.tax)));
   const met=healthy&&covered===services.length&&supplied===requiredGoods.length&&(!requiresPower||powered);
   if(met)satisfied++;
   if(Math.floor(s.time)%30===0){if(met&&home.satisfaction>=60&&home.residents<residenceCapacity(home))home.residents++;else if(t.shortageSeconds>120&&home.residents>0)home.residents--}
   home.taxIncome=Math.floor(residenceTaxPerMinute(home.residents,home.residenceClass,home.satisfaction,n.tax,n.faction)*taxYield(s,t));n.taxIncome+=home.taxIncome;f.residenceTax+=home.taxIncome;n.gold+=Math.floor(home.taxIncome/60);
  }
  if(t.occupiedBy){const tribute=Math.min(n.gold,Math.floor(population*SCALE/120));n.gold-=tribute;s.nations[t.occupiedBy].gold+=tribute;f.tributeOut+=tribute*60;s.nations[t.occupiedBy].finance!.tributeIn+=tribute*60}
  if(satisfied===homes.length&&homes.length)n.servicePrestige=Math.min(1000,n.servicePrestige+.1);
 }
 for(const n of Object.values(s.nations)) {
  n.population=[0,0,0,0];for(const b of Object.values(s.buildings))if(b.nationId===n.id&&b.kind==='residence'&&working(b))n.population[b.residenceClass]+=b.residents;
  const homes=Object.values(s.buildings).filter(b=>b.nationId===n.id&&b.kind==='residence'&&working(b)),weight=homes.reduce((sum,b)=>sum+Math.max(1,b.residents),0);n.happiness=weight?Math.round(homes.reduce((sum,b)=>sum+b.satisfaction*Math.max(1,b.residents),0)/weight):75;n.armyCapacity=armyCommandCapacity(Object.values(s.buildings),n.id);
  const f=n.finance!;f.wages=payForces(s,n);f.net=f.residenceTax+f.businessTax+f.production+f.tributeIn-f.upkeep-f.wages-f.tributeOut;
  if(n.researching){n.researching.remaining--;if(n.researching.remaining<=0){n.discoveries.push(n.researching.id);const next=n.researchQueue.shift(),t=TECHNOLOGIES.find(t=>t.id===next);n.researching=t?{id:t.id,remaining:t.seconds}:null;event(s,'event.research',[n.id])}}
  n.prestige=Math.floor(Math.min(2000,n.population.reduce((a,b)=>a+b,0))+n.discoveries.length*100+n.servicePrestige+n.tradePrestige+(n.fairStage===3?5000:0));
 }
 if(Math.floor(s.time)%300===0)for(const good of GOODS)s.npcStocks[good]=Math.min(200*SCALE,s.npcStocks[good]+40*SCALE);
 for(const l of Object.values(s.loans))if(l.status==='active'&&s.time>=l.nextPayment){const amount=Math.min(l.total-l.paid,Math.ceil(l.total/(l.term/300)));if(s.nations[l.borrower].gold>=amount){repay(s,l,amount)}}
 updateLoans(s);updateContracts(s);victory(s);
}
function combatMultiplier(attacker:string,defender:string) {if(['field_guns','siege_battery','armored_howitzer'].includes(defender)&&['militia','line_infantry','rifle_company'].includes(attacker))return 2;if(['dragoons','mounted_guard'].includes(attacker))return defender==='skirmishers'?2:defender==='line_infantry'?.5:1;return 1}
function removeUnit(s:CampaignState,u:CompanyState) {for(const id of u.loadedUnitIds??[])if(s.units[id]){s.nations[s.units[id].nationId].statistics.losses++;delete s.units[id]}if(u.contractId){const c=s.contracts[u.contractId];if(c)cancelContract(s,c,true)}s.nations[u.nationId].statistics.losses++;delete s.units[u.id]}
function moveUnits(s:CampaignState) {
 let pathBudget=1;
 for(const u of Object.values(s.units)) {
  const d=UNITS[u.kind],ship=d?.ship??false,n=s.nations[u.nationId],order=u.orders[0];u.cooldown=Math.max(0,u.cooldown-1);
  if(u.contractId&&s.contracts[u.contractId]?.status==='blocked')continue;
  if(!order)continue;
  if(order.type==='escort'){const target=s.units[order.targetId??''];if(!target||target.nationId!==u.nationId){u.orders.shift();u.path=[];continue}if(distance(order,target)>8)u.path=[];const destination=target.id==='pirate-cove'?seaPoint(s.config.map,target):target;order.x=destination.x;order.y=destination.y;if(distance(u,target)<10)continue}
  if(u.embarkedOn)continue;
  if(order.type==='outpost'&&distance(u,order)<12){
   const kit=fixed({planks:100,tools:20});
   if(u.kind==='engineers'&&isLand(s.config.map,u.x,u.y)&&holds(u.cargo,kit)&&n.gold>=160*SCALE&&!Object.values(s.settlements).some(t=>distance(t,u)<t.claimRadius+32)){
    const id=uid(s,'settlement'),inv=inventory();add(inv.available,u.cargo);inv.available.planks-=16*SCALE;n.gold-=160*SCALE;u.cargo={};
    s.settlements[id]={id,nationId:n.id,name:n.name+' '+id.split('-').at(-1),x:Math.round(u.x),y:Math.round(u.y),capital:false,occupiedBy:null,inventory:inv,claimRadius:32,electricityUntil:0,shortageSeconds:0};
    const fort=makeBuilding(s,id,'frontier_outpost',Math.round(u.x),Math.round(u.y));s.buildings[fort.id]=fort;u.settlementId=id;
   }u.orders.shift();continue;
  }
  if(order.type==='attack') {
   const target=(s.units[order.targetId??'']??s.buildings[order.targetId??'']??pirateTarget(s,order.targetId??'')) as CompanyState|BuildingState|undefined;if(!target||!isHostile(s,n.id,target.nationId)||!(visible(s,n.id,target)||target.nationId==='pirates'&&target.id==='pirate-cove'&&s.world?.pirates.revealed)){u.orders.shift();u.path=[];continue}
   if(distance(u,target)<(d?.range??3)+(target.id==='pirate-cove'?20:0)){if(!u.cooldown&&(s.time>=1800||target.nationId==='pirates')){const damage=(d?.attack??1)*(u.captain==='gunner'?1.2:1)*(u.supply<20?.5:1)*(u.morale<30?.5:1)*('morale' in target?combatMultiplier(u.kind,target.kind):d?.points>=4?2:.5);recordShot(s,u,target,d?.ship?'ship':'land');if(target.nationId==='pirates'){if(damagePirate(s,target.id,damage,n.id))u.experience=(u.experience??0)+1;u.cooldown=20;continue}target.health-=damage;u.cooldown=20;u.morale=Math.max(0,u.morale-.2);if('morale' in target){target.morale=Math.max(0,target.morale-damage);if(target.health<=0)removeUnit(s,target)}else if(target.health<=0){target.health=0;target.operating='ruined'}updateVision(s)}continue}
   const destination=target.id==='pirate-cove'?seaPoint(s.config.map,target):target;order.x=destination.x;order.y=destination.y;
  }
  if(['escort','garrison','repair','load','unload'].includes(order.type)&&distance(u,order)<8){if(order.type==='repair'&&d)u.health=Math.min(d.hp,u.health+.05);if(order.type==='escort')continue;u.orders.shift();continue}
  if(!u.path.length&&pathBudget>0){pathBudget--;const path=pathfind(s.config.map,u,order,ship,blockedNavigation(s,u,order));if(path)u.path=path;else{u.orders.shift();event(s,'event.no_route',[u.nationId]);continue}}
  const next=u.path[0];if(next&&!canTravel(s,u,next)){u.orders=[];u.path=[];event(s,'error.treaty',[u.nationId]);continue}if(next){const len=distance(u,next),steam=['steam_freighter','ironclad'].includes(u.kind),speed=(d?.speed??5)/20*(u.captain==='navigator'?1.15:1)*(u.supply<20?.6:1)*(steam&&(u.cargo.fuel??0)<=0?.5:1);if(len<=speed){u.x=next.x;u.y=next.y;u.path.shift()}else{u.x+=(next.x-u.x)*speed/len;u.y+=(next.y-u.y)*speed/len}}
  if(u.path.length===0&&distance(u,order)<2){if(order.type==='patrol'){u.orders.shift();u.orders.push(order)}else if(order.type!=='attack')u.orders.shift()}
  for(const id of u.loadedUnitIds??[]){const company=s.units[id];if(company){company.x=u.x;company.y=u.y}}
  if(s.tick%20===0){if(['steam_freighter','ironclad'].includes(u.kind))u.cargo.fuel=Math.max(0,(u.cargo.fuel??0)-100);const supplied=Object.values(s.settlements).some(t=>t.nationId===u.nationId&&distance(t,u)<80);u.supply=Math.max(0,Math.min(100,u.supply+(supplied?2:-.1)));if(u.morale<25&&s.settlements[u.settlementId])u.orders=[{type:'retreat',x:s.settlements[u.settlementId].x,y:s.settlements[u.settlementId].y}];if(['attack_move','patrol'].includes(order.type)&&s.time>=1800){const target=Object.values(s.units).find(v=>n.wars.includes(v.nationId)&&distance(u,v)<(d?.range??4));if(target)u.orders.unshift({type:'attack',targetId:target.id,x:target.x,y:target.y})}}
 }
 if(s.tick%20===0&&s.time>=1800) {
  for(const b of Object.values(s.buildings).filter(b=>['watchtower','frontier_outpost','coastal_battery'].includes(b.kind)&&working(b))){const target=Object.values(s.units).find(u=>s.nations[b.nationId].wars.includes(u.nationId)&&distance(b,u)<(b.kind==='coastal_battery'?65:22));if(target){target.health-=b.kind==='coastal_battery'?18:5;if(target.health<=0)removeUnit(s,target)}}
  for(const t of Object.values(s.settlements).filter(t=>t.capital)){const hall=Object.values(s.buildings).find(b=>b.settlementId===t.id&&b.kind==='town_hall');if(hall&&hall.health<=0){const invaders=Object.values(s.units).filter(u=>UNITS[u.kind]&&!UNITS[u.kind].ship&&(UNITS[u.kind].points??0)<4&&s.nations[t.nationId].wars.includes(u.nationId)&&distance(t,u)<10);if(invaders.length&&new Set(invaders.map(u=>u.nationId)).size===1&&!Object.values(s.units).some(u=>u.nationId===t.nationId&&distance(t,u)<16)){t.occupiedBy=invaders[0].nationId;event(s,'event.occupied',[t.nationId,t.occupiedBy])}}}
 }
}
function victory(s:CampaignState) {
 if(s.continued)return;
 for(const n of Object.values(s.nations)){
  const capitals=Object.values(s.settlements).filter(t=>t.capital&&(t.occupiedBy===n.id||t.nationId===n.id&&!t.occupiedBy)).length;
  if(capitals>=3){n.dominionSince??=s.time;if(s.time-n.dominionSince>=s.config.victory.dominionSeconds){s.winner=n.id;s.victoryReason='dominion'}}else n.dominionSince=null;
  if(n.fairStage===3&&n.prestige>=s.config.victory.prestige){s.winner=n.id;s.victoryReason='prosperity'}
 }
 if(!s.winner&&s.time>=s.config.victory.resultSeconds){s.winner=Object.values(s.nations).sort((a,b)=>b.prestige-a.prestige)[0].id;s.victoryReason='prestige'}
 if(s.winner)s.status='finished';
}
function ai(s:CampaignState):CampaignState {
 const interval=s.config.difficulty==='easy'?80:s.config.difficulty==='hard'?20:40;
 for(const seat of Object.values(s.seats)) {
  if(seat.human&&!seat.defensiveAI||s.tick%interval!==Number(seat.id.split('-')[1])*5%interval)continue;
  const payload=planAI(s,seat);if(!payload)continue;
  const id=`ai-${seat.id}-${s.tick}`,result=applyCommand(s,seat.id,{id,sequence:seat.sequence+1,contentVersion:s.config.contentVersion,payload});s=result.state;if(!result.result.accepted&&payload.type==='trade_accept')(s.seats[seat.id].aiCooldowns??={})[payload.proposalId]=s.time+300;delete s.results[seat.id+':'+id];
 }
 return s;
}
export function advanceTick(s:CampaignState):CampaignState {
 if(s.status!=='running')return s;s.tick++;s.time=s.tick/20;
 for(const b of Object.values(s.buildings))if(b.construction){b.construction.remaining=Math.max(0,b.construction.remaining-.05);if(b.construction.remaining<=0){add(s.settlements[b.settlementId].inventory.reserved,b.construction.cost,-1);b.construction=null;b.operating='idle';summitAward(s,b);if(b.kind==='world_fair')s.nations[b.nationId].fairStage=b.level}}
 moveUnits(s);if(s.tick%20===0){economy(s);if(s.status==='running')updateWorld(s);}if(s.tick%5===0)updateVision(s);s=ai(s);return s;
}
