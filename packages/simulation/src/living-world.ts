import {BUILDINGS,PRICES,SCALE,UNITS,type Good,type Goods} from '../../content/src/index.ts';
import {harborPoint,isLand,pirateIsland,resourceIslands,seaPoint,type Point} from '../../content/src/maps.ts';
import type {Payload} from '../../protocol/src/index.ts';
import {cancelContract,requireRule} from './commerce.ts';
import {add,fixed,holds,space,total} from './inventory.ts';
import {pathfind} from './pathfinding.ts';
import {residenceCapacity} from './citizens.ts';
import {event,random,uid} from './state.ts';
import {visible} from './visibility.ts';
import type {CampaignState,CompanyState,SettlementState} from './types.ts';
import {pirateGunSites,PIRATE_GUNS,type Intrigue,type WorldState,type WorldView,type Unrest,type TradeRoute,type PirateCamp,type Shot,type Incident} from './world-types.ts';
export {pirateGunSites,PIRATE_GUNS};

const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const operational=(b:{enabled:boolean;health:number;construction:unknown})=>b.enabled&&b.health>0&&!b.construction;
/** The fortified island: eight gun emplacements ring the hideout and a standing bounty is paid to whoever destroys it. */
export const PIRATE_STRENGTH=1600,PIRATE_BOUNTY=10000,PIRATE_GUN_RANGE=46,PIRATE_GUN_DAMAGE=4,PIRATE_GUN_RELOAD=5;
/** Emplacements still firing. They fall silent one by one as the hideout is battered; older hideouts have none. */
export function pirateGuns(p:PirateCamp):Point[]{
 if(p.defeated||!p.maxHealth)return [];return pirateGunSites(p).slice(0,Math.ceil(PIRATE_GUNS*p.health/p.maxHealth));
}
/** Records a round for presentation only; rules never read it back. */
export function recordShot(s:CampaignState,from:Point,to:Point,by:Shot['by']){const shots=livingWorld(s).shots??=[];if(shots.length<96)shots.push({id:`${s.tick}-${shots.length}`,x:from.x,y:from.y,tx:to.x,ty:to.y,time:s.time,by})}
const intrigue=():Intrigue=>({society:null,counterspyUntil:0,reports:[]});
export function createWorld(s:CampaignState):WorldState {
 const camp=pirateIsland(s.config.map);
 const sites=['wreck','ruins','outpost'].map((kind,i)=>({id:`discovery-${i+1}`,kind:kind as 'wreck'|'ruins'|'outpost',...seaPoint(s.config.map,{x:camp.x+(i-1)*70,y:camp.y+90}),claimedBy:null}));
 return {unrest:{},intrigue:{},missions:{},expeditions:{},sites,objectives:[],incidents:[],routes:{},projects:{},pirates:{id:'pirate-cove',...camp,health:PIRATE_STRENGTH,maxHealth:PIRATE_STRENGTH,bounty:PIRATE_BOUNTY,patrols:{},defeated:false,revealed:false,nextRaid:900,ships:{},plunder:{},captures:0,lastWarning:{}},bank:{reserve:12000*SCALE,deposits:{},charters:{}},nextIncident:180,nextObjective:90};
}
export function livingWorld(s:CampaignState){return s.world??=createWorld(s)}
export function unrestFor(s:CampaignState,t:SettlementState):Unrest {return livingWorld(s).unrest[t.id]??={settlementId:t.id,value:0,pressure:0,phase:'calm',concessionsUntil:0,reliefUntil:0,specialization:'balanced',specializedAt:-600}}
export function settlementYield(s:CampaignState,t:SettlementState,kind:string):number {
 const c=s.world?.unrest[t.id];let factor=c?.phase==='rebellion'?.5:c?.phase==='strike'?.75:1;
 if(c?.specialization==='agriculture'&&(/farm|garden/.test(kind)))factor*=1.2;
 return factor;
}
export function taxYield(s:CampaignState,t:SettlementState){const c=s.world?.unrest[t.id];return c?.phase==='rebellion'?0:c&&c.concessionsUntil>s.time?.6:1}
export function researchYield(s:CampaignState,t:SettlementState){return (s.world?.unrest[t.id]?.specialization==='scholarship'?1.25:1)*(s.world?.intrigue[t.nationId]?.society==='lantern'?1.15:1)}
export function reservedShip(s:CampaignState,id:string){return Object.values(s.world?.expeditions??{}).some(e=>e.shipId===id&&!['completed','lost'].includes(e.status))||Object.values(s.world?.routes??{}).some(r=>r.shipId===id&&r.active)}
export function pirateTarget(s:CampaignState,id:string){const p=s.world?.pirates;return p?.ships[id]??(id===p?.id&&!p.defeated?{...p,nationId:'pirates'}:undefined)}
export function isHostile(s:CampaignState,nationId:string,targetNationId:string){return targetNationId==='pirates'||s.nations[nationId]?.wars.includes(targetNationId)}
function releaseRouteCargo(s:CampaignState,route:TradeRoute){
 const q=route.reservedCargo??0;if(!q)return;
 const from=s.settlements[route.fromId],to=s.settlements[route.toId];
 if(from)from.inventory.outbound[route.good]-=q;if(to)to.inventory.inbound[route.good]-=q;route.reservedCargo=0;
}
export function loseShip(s:CampaignState,u:CompanyState,captured=false){
 const world=livingWorld(s),cargo={...u.cargo};
 if(u.contractId){const c=s.contracts[u.contractId];if(c)cancelContract(s,c,true)}
 for(const id of u.loadedUnitIds??[]){const company=s.units[id];if(company){s.nations[company.nationId].statistics.losses++;delete s.units[id]}}
 for(const route of Object.values(world.routes))if(route.shipId===u.id){releaseRouteCargo(s,route);route.active=false;}
 for(const e of Object.values(world.expeditions))if(e.shipId===u.id&&!['completed','lost'].includes(e.status)){e.status='lost';event(s,'event.expedition_lost',[e.nationId],{ship:u.name??u.id})}
 s.nations[u.nationId].statistics.losses++;delete s.units[u.id];delete world.pirates.lastWarning[u.id];
 if(captured){add(world.pirates.plunder,cargo);world.pirates.captures++;const id=uid(s,'pirate');world.pirates.ships[id]={...u,id,nationId:'pirates',kind:'merchant_schooner',health:60,cargo:{},orders:[],path:[],contractId:null,founder:false,settlementId:'',loadedUnitIds:[],captain:undefined};}
 event(s,captured?'event.ship_captured':'event.ship_sunk',[u.nationId],{ship:u.name??u.id});
}
export function damagePirate(s:CampaignState,id:string,damage:number,nationId:string){
 const p=livingWorld(s).pirates,ship=p.ships[id];
 if(ship){ship.health-=damage;if(ship.health<=0){delete p.ships[id];if(p.patrols)delete p.patrols[id];s.nations[nationId].tradePrestige=Math.min(2500,s.nations[nationId].tradePrestige+30);event(s,'event.pirate_sunk',[nationId]);return true}return false}
 if(id!==p.id||p.defeated)return;p.health=Math.max(0,p.health-damage);
 if(p.health===0){const bounty=p.bounty??600;p.defeated=true;s.nations[nationId].gold+=bounty*SCALE;s.nations[nationId].tradePrestige=Math.min(2500,s.nations[nationId].tradePrestige+300);event(s,'event.pirate_defeated',[],{nation:s.nations[nationId].name,bounty:bounty.toLocaleString('en-US')});return true}
}
function ownedSettlement(s:CampaignState,nationId:string,id:string){const t=s.settlements[id];requireRule(t?.nationId===nationId&&!t.occupiedBy,'error.owner');return t}
/** Agents are trained only by a realm that has enlarged its civic center and researched the Secret Service. */
export function canSpy(s:{buildings:Record<string,{nationId:string;kind:string;level:number;enabled:boolean;health:number;construction:unknown}>;nations:Record<string,{discoveries:string[]}>},nationId:string){
 return !!s.nations[nationId]?.discoveries.includes('secret_service')&&Object.values(s.buildings).some(b=>b.nationId===nationId&&b.kind==='town_hall'&&b.level>=2&&operational(b));
}
/** How much harder a nation is to infiltrate: a full treasury pays for watchmen and a standing force keeps strangers in view. At most 0.25. */
export function spySecurity(s:CampaignState,nationId:string){
 const n=s.nations[nationId];if(!n)return 0;const force=Object.values(s.units).reduce((sum,u)=>sum+(u.nationId===nationId?UNITS[u.kind]?.points??0:0),0);
 return Math.min(.125,Math.max(0,n.gold)/(8000*SCALE)*.125)+Math.min(.125,force/24*.125);
}
/** Sentences a prisoner. A thief is hanged or put to labour; a foreign agent is executed or ransomed home, and whoever sent the agent is told either way. */
function judge(s:CampaignState,incident:Incident,execute:boolean){
 const n=s.nations[incident.nationId],t=s.settlements[incident.settlementId],u=t?unrestFor(s,t):null,settlement=t?.name??'';if(!n)return;
 if(incident.kind==='thief'){
  if(execute){if(u)u.value=Math.max(0,u.value-6);n.reputation=Math.max(0,n.reputation-1);event(s,'event.thief_executed',[n.id],{settlement})}
  else{n.gold+=40*SCALE;n.reputation=Math.min(100,n.reputation+2);event(s,'event.thief_pardoned',[n.id],{settlement})}
  return;
 }
 const sender=s.nations[incident.fromNationId??''],from=sender?.name??incident.from??'';
 if(execute){if(u)u.value=Math.max(0,u.value-3);event(s,'event.spy_executed',[n.id],{nation:from});if(sender)event(s,'event.agent_executed',[sender.id],{nation:n.name});return}
 const ransom=sender?Math.min(600*SCALE,Math.max(0,sender.gold-sender.reservedGold)):0;if(sender)sender.gold-=ransom;n.gold+=ransom;
 event(s,'event.spy_ransomed',[n.id],{nation:from,gold:Math.floor(ransom/SCALE)});if(sender)event(s,'event.agent_ransomed',[sender.id],{nation:n.name,gold:Math.floor(ransom/SCALE)});
}
function spend(s:CampaignState,nationId:string,amount:number){requireRule(s.nations[nationId].gold>=amount*SCALE,'error.gold');s.nations[nationId].gold-=amount*SCALE}
export function portPosition(s:CampaignState,t:SettlementState){const port=Object.values(s.buildings).find(b=>b.settlementId===t.id&&b.kind==='trading_harbor'&&operational(b));requireRule(port,'error.coast');return seaPoint(s.config.map,port)}
function sail(s:CampaignState,u:CompanyState,destination:Point){const path=pathfind(s.config.map,u,destination,true);requireRule(path,'error.route');u.orders=[{type:'move',...destination}];u.path=path}

/** Called inside the existing atomic command transaction. */
export function worldCommand(s:CampaignState,nationId:string,p:Payload):boolean {
 const w=livingWorld(s),n=s.nations[nationId],c=w.intrigue[nationId]??=intrigue();
 switch(p.type){
 case 'civic_action':{
  const t=ownedSettlement(s,n.id,p.settlementId),u=unrestFor(s,t);requireRule(u.value>0,'error.unrest');
  if(p.action==='relief'){requireRule(u.reliefUntil<=s.time,'error.cooldown');const food=(['bread','fish','meat'] as const).find(g=>t.inventory.available[g]>=10*SCALE);requireRule(food,'error.stock');spend(s,n.id,100);t.inventory.available[food]-=10*SCALE;u.value=Math.max(0,u.value-25);u.reliefUntil=s.time+120}
  if(p.action==='negotiate'){requireRule(u.concessionsUntil<=s.time,'error.cooldown');spend(s,n.id,250);u.value=Math.max(0,u.value-50);u.concessionsUntil=s.time+600;u.pressure=0}
  if(p.action==='suppress'){requireRule(u.reliefUntil<=s.time,'error.cooldown');const guards=Object.values(s.units).filter(v=>v.nationId===n.id&&!v.embarkedOn&&!UNITS[v.kind]?.ship&&(UNITS[v.kind]?.attack??0)>0&&distance(v,t)<40);requireRule(guards.length>=2,'error.guards');spend(s,n.id,100);for(const guard of guards)guard.morale=Math.max(10,guard.morale-15);u.value=Math.max(0,u.value-35);n.reputation=Math.max(0,n.reputation-10);u.reliefUntil=s.time+120}
  event(s,'event.civic_relief',[n.id],{settlement:t.name});return true;
 }
 case 'specialize':{const t=ownedSettlement(s,n.id,p.settlementId),u=unrestFor(s,t);requireRule(s.time-u.specializedAt>=600&&u.specialization!==p.specialization,'error.cooldown');if(p.specialization!=='balanced')spend(s,n.id,200);u.specialization=p.specialization;u.specializedAt=s.time;event(s,'event.specialization',[n.id],{settlement:t.name});return true}
 case 'society_join':requireRule(n.age>=2&&!c.society,'error.society');spend(s,n.id,150);c.society=p.society;event(s,'event.society_joined',[n.id]);return true;
 case 'counterspy':requireRule(c.counterspyUntil<=s.time,'error.cooldown');spend(s,n.id,600);c.counterspyUntil=s.time+300;event(s,'event.counterspy',[n.id]);return true;
 case 'spy_mission':{
  requireRule(canSpy(s,n.id),'error.spy_school');
  const target=Object.values(s.settlements).find(t=>t.nationId===p.targetNationId&&t.capital);requireRule(target&&p.targetNationId!==n.id,'error.owner');
  requireRule(Object.values(s.lastSeen[n.id]??{}).some(b=>b.nationId===p.targetNationId)||visible(s,n.id,target),'error.undiscovered');
  requireRule(Object.values(w.missions).filter(m=>m.nationId===n.id&&m.status==='active').length<2,'error.mission_cap');
  spend(s,n.id,p.kind==='recon'?700:1200);const id=uid(s,'spy');w.missions[id]={id,nationId:n.id,targetNationId:p.targetNationId,kind:p.kind,ends:s.time+90,status:'active'};event(s,'event.spy_departed',[n.id]);return true;
 }
 case 'expedition':{
  const ship=s.units[p.shipId],site=w.sites.find(site=>site.id===p.siteId);requireRule(ship?.nationId===n.id&&!ship.founder&&UNITS[ship.kind]?.ship&&!ship.contractId&&!reservedShip(s,ship.id)&&!ship.loadedUnitIds?.length&&total(ship.cargo)===0,'error.carrier');requireRule(site&&!site.claimedBy,'error.discovery');
  const t=ownedSettlement(s,n.id,ship.settlementId),origin=portPosition(s,t);requireRule(distance(ship,origin)<30,'error.range');requireRule(ship.capacity>=20*SCALE,'error.capacity');
  requireRule(t.inventory.available.bread>=10*SCALE&&t.inventory.available.tools>=5*SCALE,'error.stock');spend(s,n.id,p.approach==='careful'?150:75);t.inventory.available.bread-=10*SCALE;t.inventory.available.tools-=5*SCALE;
  sail(s,ship,site);site.claimedBy=n.id;const id=uid(s,'expedition');w.expeditions[id]={id,nationId:n.id,shipId:ship.id,siteId:site.id,approach:p.approach,status:'sailing',ends:0,reward:{},gold:0,origin};event(s,'event.expedition_departed',[n.id],{ship:ship.name??ship.id});return true;
 }
 case 'objective_deliver':{
  const t=ownedSettlement(s,n.id,p.settlementId),o=w.objectives.find(o=>o.id===p.objectiveId);requireRule(o&&!o.claimedBy&&o.expires>s.time,'error.objective');portPosition(s,t);requireRule(t.inventory.available[o.good]>=o.amount*SCALE,'error.stock');
  t.inventory.available[o.good]-=o.amount*SCALE;o.claimedBy=n.id;const bonus=100+(unrestFor(s,t).specialization==='commerce'?10:0)+(w.intrigue[n.id]?.society==='tide'?10:0)+(w.bank.charters[n.id]==='guild'?10:0);n.gold+=Math.floor(o.reward*bonus/100);n.tradePrestige=Math.min(2500,n.tradePrestige+o.prestige);event(s,'event.objective_completed',[],{nation:n.name,amount:o.amount,good:o.good});return true;
 }
 case 'incident_choice':{
  const incident=w.incidents.find(i=>i.id===p.incidentId);requireRule(incident?.nationId===n.id&&incident.status==='open'&&incident.expires>s.time,'error.incident');const t=ownedSettlement(s,n.id,incident.settlementId),u=unrestFor(s,t);
  if(incident.kind==='thief'||incident.kind==='spy'){judge(s,incident,p.choice==='accept');incident.choice=p.choice;incident.status='resolved';return true}
  if(p.choice==='accept'){
   if(incident.kind==='refugees'){requireRule(t.inventory.available.bread>=15*SCALE,'error.stock');const homes=Object.values(s.buildings).filter(b=>b.settlementId===t.id&&b.kind==='residence'&&operational(b));requireRule(homes.some(home=>home.residents<residenceCapacity(home)),'error.needs');t.inventory.available.bread-=15*SCALE;let remaining=12;for(const home of homes){const cap=residenceCapacity(home);const count=Math.min(remaining,Math.max(0,Math.floor(cap)-home.residents));home.residents+=count;remaining-=count}n.reputation=Math.min(100,n.reputation+5)}
   if(incident.kind==='guild'){requireRule(space(t.inventory)>=20*SCALE,'error.capacity');spend(s,n.id,150);t.inventory.available.tools+=20*SCALE;u.value=Math.min(99,u.value+8)}
   if(incident.kind==='festival'){spend(s,n.id,120);u.value=Math.max(0,u.value-20);u.reliefUntil=s.time+180;u.festivalUntil=s.time+180;u.festivalNextAt=s.time+900;event(s,'event.festival_started',[n.id],{settlement:t.name,duration:180});n.servicePrestige=Math.min(1000,n.servicePrestige+20)}
   if(incident.kind==='storm'){spend(s,n.id,100);for(const ship of Object.values(s.units))if(ship.nationId===n.id&&UNITS[ship.kind]?.ship&&!ship.founder&&!ship.contractId&&!reservedShip(s,ship.id))sail(s,ship,portPosition(s,t))}
  }
  incident.choice=p.choice;incident.status='resolved';event(s,'event.incident_resolved',[n.id],{settlement:t.name,kind:incident.kind,choice:p.choice});return true;
 }
 case 'bank_charter':requireRule(!w.bank.charters[n.id]&&Object.values(s.buildings).some(b=>b.nationId===n.id&&b.kind==='bank'&&operational(b)),'error.bank_building');spend(s,n.id,300);w.bank.reserve+=300*SCALE;w.bank.charters[n.id]=p.charter;event(s,'event.bank_chartered',[n.id]);return true;
 case 'bank_deposit':{
  requireRule(w.bank.charters[n.id],'error.bank_charter');const amount=p.amount*SCALE;
  if(p.withdraw){requireRule((w.bank.deposits[n.id]??0)>=amount&&w.bank.reserve>=amount,'error.bank_liquidity');w.bank.deposits[n.id]-=amount;w.bank.reserve-=amount;n.gold+=amount}else{spend(s,n.id,p.amount);w.bank.reserve+=amount;w.bank.deposits[n.id]=(w.bank.deposits[n.id]??0)+amount}return true;
 }
 case 'route_create':{
  const from=ownedSettlement(s,n.id,p.fromId),to=ownedSettlement(s,n.id,p.toId),ship=s.units[p.shipId];requireRule(from.id!==to.id,'error.route');requireRule(ship?.nationId===n.id&&UNITS[ship.kind]?.ship&&!ship.founder&&!ship.contractId&&!reservedShip(s,ship.id)&&!ship.loadedUnitIds?.length&&total(ship.cargo)===0,'error.carrier');requireRule(ship.capacity>=p.amount*SCALE,'error.capacity');
  const origin=portPosition(s,from),destination=portPosition(s,to);requireRule(distance(ship,origin)<30,'error.range');requireRule(pathfind(s.config.map,ship,destination,true),'error.route');const id=uid(s,'route');w.routes[id]={id,nationId:n.id,shipId:ship.id,fromId:from.id,toId:to.id,good:p.good,amount:p.amount,reserve:p.reserve,leg:'loading',active:true,notified:false};event(s,'event.route_started',[n.id]);return true;
 }
 case 'route_cancel':{const route=w.routes[p.routeId];requireRule(route?.nationId===n.id&&route.active,'error.owner');releaseRouteCargo(s,route);route.active=false;return true}
 case 'captain':{const ship=s.units[p.shipId];requireRule(ship?.nationId===n.id&&UNITS[ship.kind]?.ship&&!ship.founder&&!ship.captain&&(ship.experience??0)>=3,'error.captain');spend(s,n.id,100);ship.captain=p.specialization;ship.name=p.name;event(s,'event.captain',[n.id],{ship:p.name});return true}
 case 'public_project':{
  const t=ownedSettlement(s,n.id,p.settlementId),required={observatory:'observatory',harbor:'trading_harbor',exhibition:'world_fair'}[p.kind];requireRule(Object.values(s.buildings).some(b=>b.settlementId===t.id&&b.kind===required&&operational(b)),'error.project_building');
  let project=Object.values(w.projects).find(v=>v.nationId===n.id&&v.kind===p.kind);requireRule(!project||project.settlementId===t.id&&!project.completed,'error.project');const stage=project?.stage??0,cost=fixed({planks:20*(stage+1),tools:10*(stage+1),stone:15*(stage+1)});requireRule(holds(t.inventory.available,cost),'error.stock');spend(s,n.id,200*(stage+1));add(t.inventory.available,cost,-1);
  if(!project){const id=uid(s,'project');project=w.projects[id]={id,nationId:n.id,settlementId:t.id,kind:p.kind,stage:0,completed:false}}project.stage++;project.completed=project.stage===3;n.servicePrestige=Math.min(1000,n.servicePrestige+(project.completed?300:50));event(s,project.completed?'event.project_completed':'event.project_stage',[],{nation:n.name,stage:project.stage});return true;
 }
 default:return false;
 }
}

function updateUnrest(s:CampaignState){
 const w=livingWorld(s);
 for(const t of Object.values(s.settlements)){
  const u=unrestFor(s,t),n=s.nations[t.nationId],homes=Object.values(s.buildings).filter(b=>b.settlementId===t.id&&b.kind==='residence'&&operational(b)&&b.residents>0),population=homes.reduce((sum,b)=>sum+b.residents,0);
  const happiness=population?homes.reduce((sum,b)=>sum+b.satisfaction*b.residents,0)/population:100;
  const pressure=s.time>=300&&population>=20&&['high','emergency'].includes(n.tax)&&happiness<50;
  u.pressure=pressure?u.pressure+1:Math.max(0,u.pressure-2);
  const protection=u.concessionsUntil>s.time||u.reliefUntil>s.time;
  if(pressure&&u.pressure>=60&&!protection)u.value=Math.min(100,u.value+(n.tax==='emergency'?.3:.2)*(w.intrigue[n.id]?.society==='oak'?.8:1));
  else if(!pressure||protection)u.value=Math.max(0,u.value-(happiness>=55?.35:.08));
  const old=u.phase;
  // Rebellion persists until grievances have substantially fallen. Incitement alone cannot start it.
  u.phase=old==='rebellion'&&u.value>25?'rebellion':u.value>=100&&pressure?'rebellion':u.value>=70?'strike':u.value>=35?'protest':'calm';
  if(old!==u.phase)event(s,`event.unrest_${u.phase}`,[n.id],{settlement:t.name});
  if(u.phase==='rebellion'&&Math.floor(s.time)%30===0){
   const warehouse=Object.values(s.buildings).find(b=>b.settlementId===t.id&&b.kind==='warehouse'&&operational(b));if(warehouse)warehouse.health=Math.max(30,warehouse.health-2);
   for(const home of homes)home.residents=Math.max(0,home.residents-1);
  }
 }
}
function updateMissions(s:CampaignState){
 const w=livingWorld(s);
 for(const mission of Object.values(w.missions)){
  if(mission.status!=='active'||mission.ends>s.time)continue;
  const target=Object.values(s.settlements).find(t=>t.nationId===mission.targetNationId&&t.capital),n=s.nations[mission.nationId];
  if(!target){mission.status='caught';event(s,'event.spy_failed',[n.id]);continue}
  const protectedTarget=(w.intrigue[mission.targetNationId]?.counterspyUntil??0)>s.time,police=Object.values(s.buildings).some(b=>b.settlementId===target.id&&b.kind==='police_station'&&operational(b));
  const chance=Math.max(.15,.8-(protectedTarget?.4:0)-(police?.15:0)-spySecurity(s,mission.targetNationId)+(w.intrigue[n.id]?.society==='tide'?.1:0));
  if(random(s)>chance){mission.status='caught';n.reputation=Math.max(0,n.reputation-8);event(s,'event.spy_captured',[n.id],{nation:s.nations[mission.targetNationId].name});event(s,'event.spy_caught',[mission.targetNationId],{nation:n.name});w.incidents.push({id:uid(s,'incident'),nationId:mission.targetNationId,settlementId:target.id,kind:'spy',expires:s.time+180,status:'open',fromNationId:n.id,from:n.name});continue}
  mission.status='succeeded';event(s,'event.spy_succeeded',[n.id]);
  if(mission.kind==='recon'){const c=w.intrigue[n.id]??=intrigue();c.reports.push({targetNationId:mission.targetNationId,time:s.time,gold:s.nations[mission.targetNationId].gold,happiness:s.nations[mission.targetNationId].happiness,goods:{...target.inventory.available}});c.reports=c.reports.slice(-6)}
  if(mission.kind==='incite'){const u=unrestFor(s,target);u.value=Math.min(99,u.value+12);event(s,'event.incited',[mission.targetNationId],{settlement:target.name})}
  if(mission.kind==='sabotage'){const warehouse=Object.values(s.buildings).find(b=>b.settlementId===target.id&&b.kind==='warehouse'&&operational(b));if(warehouse)warehouse.health=Math.max(30,warehouse.health-20);event(s,'event.sabotage',[mission.targetNationId],{settlement:target.name})}
 }
 for(const c of Object.values(w.intrigue))c.reports=c.reports.filter(r=>s.time-r.time<=600);
}
function updateExpeditions(s:CampaignState){
 const w=livingWorld(s);
 for(const e of Object.values(w.expeditions)){
  if(['completed','lost'].includes(e.status))continue;const ship=s.units[e.shipId],site=w.sites.find(site=>site.id===e.siteId)!;
  if(!ship){e.status='lost';event(s,'event.expedition_lost',[e.nationId],{ship:e.shipId});continue}
  if(e.status==='sailing'&&distance(ship,site)<12){e.status='exploring';e.ends=s.time+(e.approach==='careful'?90:45);ship.orders=[];ship.path=[];event(s,'event.discovery',[e.nationId])}
  if(e.status==='exploring'&&e.ends<=s.time){
   const risk=e.approach==='bold'?.35:.08;if(random(s)<risk){ship.health=Math.max(10,ship.health-25);event(s,'event.expedition_damaged',[e.nationId])}
   const amount=e.approach==='bold'?20:15;e.reward=site.kind==='wreck'?fixed({tools:amount}):site.kind==='ruins'?fixed({gems:amount}):fixed({garments:amount});e.gold=(e.approach==='bold'?250:180)*SCALE;
   ship.cargo={...e.reward};e.status='returning';sail(s,ship,e.origin);event(s,'event.expedition_returning',[e.nationId]);
  }
  if(e.status==='returning'&&distance(ship,e.origin)<15){const t=s.settlements[ship.settlementId];if(t?.nationId===e.nationId&&!t.occupiedBy&&Object.values(s.buildings).some(b=>b.settlementId===t.id&&b.kind==='trading_harbor'&&operational(b))&&space(t.inventory)>=total(ship.cargo)){add(t.inventory.available,ship.cargo);ship.cargo={};s.nations[e.nationId].gold+=e.gold;s.nations[e.nationId].tradePrestige=Math.min(2500,s.nations[e.nationId].tradePrestige+100);ship.experience=(ship.experience??0)+2;e.status='completed';ship.orders=[];ship.path=[];event(s,'event.expedition_completed',[e.nationId],{ship:ship.name??ship.id})}}
 }
}
function updateRoutes(s:CampaignState){
 for(const route of Object.values(livingWorld(s).routes)){
  if(!route.active)continue;const ship=s.units[route.shipId],from=s.settlements[route.fromId],to=s.settlements[route.toId];
  if(!ship||!from||!to||from.occupiedBy||to.occupiedBy){releaseRouteCargo(s,route);route.active=false;event(s,'event.route_blocked',[route.nationId]);continue}
  let origin:Point,destination:Point;try{origin=portPosition(s,from);destination=portPosition(s,to)}catch{releaseRouteCargo(s,route);route.active=false;event(s,'event.route_blocked',[route.nationId]);continue}
  if(route.leg==='loading'){
   if(distance(ship,origin)>15){if(!ship.orders.length){try{sail(s,ship,origin)}catch{releaseRouteCargo(s,route);route.active=false;event(s,'event.route_blocked',[route.nationId])}}continue}
   const q=route.amount*SCALE;if(from.inventory.available[route.good]-q<route.reserve*SCALE||space(to.inventory)<q){if(!route.notified){event(s,'event.route_waiting',[route.nationId]);route.notified=true}continue}
   try{sail(s,ship,destination)}catch{releaseRouteCargo(s,route);route.active=false;event(s,'event.route_blocked',[route.nationId]);continue}
   from.inventory.available[route.good]-=q;from.inventory.outbound[route.good]+=q;to.inventory.inbound[route.good]+=q;route.reservedCargo=q;ship.cargo={[route.good]:q};route.leg='outbound';route.notified=false;
  }else if(route.leg==='outbound'&&distance(ship,destination)<15){
   if(space(to.inventory)+(route.reservedCargo??0)<total(ship.cargo))continue;releaseRouteCargo(s,route);add(to.inventory.available,ship.cargo);ship.cargo={};ship.experience=(ship.experience??0)+1;route.leg='returning';try{sail(s,ship,origin)}catch{releaseRouteCargo(s,route);route.active=false;event(s,'event.route_blocked',[route.nationId])}
  }else if(route.leg==='returning'&&distance(ship,origin)<15){route.leg='loading';ship.orders=[];ship.path=[]}
 }
}
const patrolCache=new Map<string,Point[]>();
/**
 * Waters the pirates watch: the approaches to their own island, the resource islands, every harbour mouth and the middle of each trade lane.
 * The round follows the compass about the hideout, so ships that start at different stations spread out along it.
 */
export function pirateStations(s:CampaignState):Point[]{
 const w=livingWorld(s),p=w.pirates,map=s.config.map,ports=Object.values(s.buildings).filter(b=>b.kind==='trading_harbor'&&operational(b)),lanes=Object.values(w.routes).filter(r=>r.active);
 const key=`${map}:${s.config.seed}:${ports.map(b=>b.id).join(',')}:${lanes.map(r=>r.id).join(',')}`,cached=patrolCache.get(key);if(cached)return cached;
 const wanted:Point[]=[];
 for(let i=0;i<4;i++)wanted.push({x:p.x+Math.cos(i*Math.PI/2+.4)*70,y:p.y+Math.sin(i*Math.PI/2+.4)*70});
 for(const island of resourceIslands(map,s.config.seed)){const bearing=Math.atan2(p.y-island.y,p.x-island.x);wanted.push({x:island.x+Math.cos(bearing)*95,y:island.y+Math.sin(bearing)*95})}
 // Harbour mouths are watched from well offshore, on the side facing the hideout.
 for(const port of ports){const bearing=Math.atan2(p.y-port.y,p.x-port.x);wanted.push({x:port.x+Math.cos(bearing)*60,y:port.y+Math.sin(bearing)*60})}
 for(const route of lanes){const from=ports.find(b=>b.settlementId===route.fromId),to=ports.find(b=>b.settlementId===route.toId);if(from&&to)wanted.push({x:(from.x+to.x)/2,y:(from.y+to.y)/2})}
 const stations:Point[]=[];
 for(const point of wanted){try{const station=seaPoint(map,point);if(stations.every(other=>distance(other,station)>40))stations.push(station)}catch{/* No open water near this point. */}}
 stations.sort((a,b)=>Math.atan2(a.y-p.y,a.x-p.x)-Math.atan2(b.y-p.y,b.x-p.x));
 if(patrolCache.size>=32)patrolCache.clear();patrolCache.set(key,stations);return stations;
}
function updatePirates(s:CampaignState){
 const w=livingWorld(s),p=w.pirates,second=Math.floor(s.time);
 if(w.shots?.length)w.shots=w.shots.filter(shot=>s.time-shot.time<4);
 if(!p.defeated&&s.time>=p.nextRaid){
  if(!p.revealed){p.revealed=true;event(s,'event.pirates_arrived',[],{bounty:(p.bounty??600).toLocaleString('en-US')})}
  p.nextRaid=s.time+300;
  if(Object.keys(p.ships).length<5){const id=uid(s,'pirate');p.ships[id]={id,nationId:'pirates',settlementId:'',kind:'patrol_cutter',...seaPoint(s.config.map,p),health:90,morale:100,supply:100,orders:[],path:[],cargo:{},capacity:60*SCALE,contractId:null,cooldown:0}}
 }
 const prey=Object.values(s.units).filter(u=>UNITS[u.kind]?.ship&&!u.founder&&!u.embarkedOn),stations=Object.keys(p.ships).length?pirateStations(s):[],patrols=p.patrols??={};
 let pathBudget=1;
 for(const [index,pirate]of Object.values(p.ships).entries()){
  // A raider gives chase to whatever sails near it or near the hideout; otherwise it keeps to its round.
  const target=prey.filter(u=>s.units[u.id]&&(distance(u,pirate)<95||distance(u,p)<140)).sort((a,b)=>distance(a,pirate)-distance(b,pirate))[0];
  let destination:Point;
  if(target)destination=target;
  else if(stations.length){let station=patrols[pirate.id]??=index*2%stations.length;if(distance(pirate,stations[station%stations.length])<24){station=patrols[pirate.id]=(station+1)%stations.length;pirate.path=[]}destination=stations[station%stations.length]}
  else destination=seaPoint(s.config.map,p);
  // A course laid for somewhere else is abandoned as soon as the quarry changes.
  const heading=pirate.path[pirate.path.length-1];if(heading&&distance(heading,destination)>(target?30:12))pirate.path=[];
  if(!pirate.path.length&&distance(pirate,destination)>20&&pathBudget>0){pathBudget--;pirate.path=pathfind(s.config.map,pirate,destination,true)??[]}
  let travel=5;while(pirate.path.length&&travel>0){const next=pirate.path[0],d=distance(pirate,next);if(d<=travel){pirate.x=next.x;pirate.y=next.y;pirate.path.shift();travel-=d}else{pirate.x+=(next.x-pirate.x)/d*travel;pirate.y+=(next.y-pirate.y)/d*travel;travel=0}}
  if(target&&distance(target,pirate)<35){
   const last=p.lastWarning[target.id]??-Infinity;if(s.time-last>=60){p.lastWarning[target.id]=s.time;event(s,'event.pirate_attack',[target.nationId],{ship:target.name??target.id})}
   if(distance(target,pirate)<26){if((second+index)%2===0)recordShot(s,pirate,target,'pirate');target.health-=5;if(target.health<=20&&!target.loadedUnitIds?.length&&random(s)<.35&&Object.keys(p.ships).length<6)loseShip(s,target,true);else if(target.health<=0)loseShip(s,target)}
  }
  // Armed ships automatically protect nearby merchants, even without a player war declaration.
  for(const escort of Object.values(s.units))if(UNITS[escort.kind]?.ship&&(UNITS[escort.kind]?.attack??0)>0&&!escort.founder&&distance(escort,pirate)<(UNITS[escort.kind]?.range??20)){
   if(second%2===0)recordShot(s,escort,pirate,'ship');
   damagePirate(s,pirate.id,Math.max(1,(UNITS[escort.kind].attack)*(escort.captain==='gunner'?1.2:1)),escort.nationId);if(!p.ships[pirate.id]){escort.experience=(escort.experience??0)+1;break}
  }
  if(p.ships[pirate.id])for(const battery of Object.values(s.buildings))if(battery.kind==='coastal_battery'&&operational(battery)&&distance(battery,pirate)<65){if(second%2===0)recordShot(s,battery,pirate,'battery');damagePirate(s,pirate.id,18,battery.nationId);if(!p.ships[pirate.id])break}
 }
 // The island defends itself: each emplacement in turn fires on the nearest ship inside its arc.
 if(p.revealed)for(const [index,gun]of pirateGuns(p).entries()){
  if((second+index)%PIRATE_GUN_RELOAD)continue;
  const target=prey.filter(u=>s.units[u.id]&&distance(u,gun)<PIRATE_GUN_RANGE).sort((a,b)=>distance(a,gun)-distance(b,gun))[0];if(!target)continue;
  recordShot(s,gun,target,'fort');target.health-=PIRATE_GUN_DAMAGE;
  const last=p.lastWarning[target.id]??-Infinity;if(s.time-last>=60){p.lastWarning[target.id]=s.time;event(s,'event.pirate_fort_fire',[target.nationId],{ship:target.name??target.id})}
  if(target.health<=0)loseShip(s,target);
 }
}
function updateOpportunities(s:CampaignState){
 const w=livingWorld(s);
 const ports=Object.values(s.buildings).filter(b=>b.kind==='trading_harbor'&&operational(b)&&!s.settlements[b.settlementId]?.occupiedBy);
 if(s.time>=w.nextObjective){
  if(!ports.length)w.nextObjective=s.time+30;
  else{
   w.nextObjective=s.time+240;const age=Math.min(...ports.map(p=>s.nations[p.nationId]?.age??1)),produced=new Set<Good>();
   for(const b of Object.values(s.buildings))if(operational(b)&&BUILDINGS[b.kind]?.age<=age)for(const good of Object.keys(BUILDINGS[b.kind]?.recipe?.output??{}))produced.add(good as Good);
   const choices:Good[]=['planks','stone','fish','bread','cloth','tools','garments','beer'];let goods=choices.filter(g=>produced.has(g));if(!goods.length)goods=['planks','stone','fish','bread'];
   const last=w.objectives.at(-1)?.good;if(goods.length>1)goods=goods.filter(g=>g!==last);
   const good=goods[Math.floor(random(s)*goods.length)],amount=age===1?10+Math.floor(random(s)*2)*5:20+Math.floor(random(s)*3)*10;
   w.objectives=w.objectives.filter(o=>o.expires>s.time);w.objectives.push({id:uid(s,'objective'),good,amount,reward:Math.floor(amount*PRICES[good]*1.6*SCALE),prestige:75,expires:s.time+420,claimedBy:null});event(s,'event.objective_open',[],{amount,good});
  }
 }
 if(s.time>=w.nextIncident){w.nextIncident=s.time+240;
  for(const n of Object.values(s.nations)){
   const t=Object.values(s.settlements).find(t=>t.nationId===n.id&&t.capital&&!t.occupiedBy);if(!t||!ports.some(p=>p.settlementId===t.id)||w.incidents.some(i=>i.nationId===n.id&&i.status==='open'&&i.expires>s.time))continue;
   const homes=Object.values(s.buildings).filter(b=>b.settlementId===t.id&&b.kind==='residence'&&operational(b));
   const kinds:Incident['kind'][]=['guild'];if(homes.some(h=>h.residents>0))kinds.push('thief');
   if(homes.some(h=>h.residents<residenceCapacity(h))&&t.inventory.available.bread>=15*SCALE)kinds.push('refugees');
   if(homes.some(h=>h.residents>0)&&(w.unrest[t.id]?.festivalUntil??0)<=s.time)kinds.push('festival');
   if(Object.values(s.units).some(u=>u.nationId===n.id&&UNITS[u.kind]?.ship&&!u.founder&&ports.every(p=>distance(u,p)>55)))kinds.push('storm');
   const last=w.incidents.filter(i=>i.nationId===n.id).at(-1)?.kind,choices=kinds.length>1?kinds.filter(k=>k!==last):kinds,kind=choices[Math.floor(random(s)*choices.length)];
   if(kind==='thief'){
    // Citizens raise the alarm more readily where a watch house stands and people are content. A thief who slips away takes a share of the treasury, so richer realms lose more.
    const police=Object.values(s.buildings).some(b=>b.settlementId===t.id&&b.kind==='police_station'&&operational(b));
    if(random(s)>.45+(police?.3:0)+(n.happiness>=60?.1:0)){const stolen=Math.min(200*SCALE,Math.floor(Math.max(0,n.gold-n.reservedGold)*.03));n.gold-=stolen;w.incidents.push({id:uid(s,'incident'),nationId:n.id,settlementId:t.id,kind,expires:s.time,status:'expired'});event(s,'event.theft',[n.id],{settlement:t.name,gold:Math.floor(stolen/SCALE)});continue}
   }
   w.incidents.push({id:uid(s,'incident'),nationId:n.id,settlementId:t.id,kind,expires:s.time+180,status:'open'});event(s,`event.incident_${kind}`,[n.id],{settlement:t.name});
  }
 }
 for(const incident of w.incidents)if(incident.kind==='storm'&&!incident.applied&&incident.expires<=s.time){
  incident.applied=true;const t=s.settlements[incident.settlementId];if(t)for(const ship of Object.values(s.units))if(ship.nationId===incident.nationId&&UNITS[ship.kind]?.ship&&!ship.founder&&distance(ship,t)<260&&!Object.values(s.buildings).some(b=>b.nationId===ship.nationId&&b.kind==='trading_harbor'&&operational(b)&&distance(b,ship)<55))ship.health=Math.max(1,ship.health-8);
  event(s,'event.storm_passed',[incident.nationId]);
 }
 for(const incident of w.incidents)if(incident.status==='open'&&incident.expires<=s.time){incident.status='expired';if(incident.kind==='spy')judge(s,incident,true);else if(incident.kind==='thief')event(s,'event.thief_escaped',[incident.nationId],{settlement:s.settlements[incident.settlementId]?.name??''});else event(s,'event.incident_expired',[incident.nationId])}
 w.incidents=w.incidents.filter(i=>i.status==='open'||i.expires>s.time-600);
 // Bounded histories preserve long-running saves and client packet sizes.
 for(const [id,m] of Object.entries(w.missions))if(m.status!=='active'&&m.ends<s.time-600)delete w.missions[id];
 const expeditions=Object.values(w.expeditions).filter(e=>['completed','lost'].includes(e.status));for(const e of expeditions.slice(0,-20))delete w.expeditions[e.id];
 for(const [id,r]of Object.entries(w.routes))if(!r.active)delete w.routes[id];
}
/** Happy, well-fed towns occasionally organize their own celebration; the cooldown is saved. */
function updateCelebrations(s:CampaignState){
 for(const t of Object.values(s.settlements)){
  if(t.occupiedBy)continue;const n=s.nations[t.nationId],u=unrestFor(s,t);
  if(s.time<(u.festivalNextAt??300)||(u.festivalUntil??0)>s.time||n.happiness<80||u.value>=35)continue;
  const homes=Object.values(s.buildings).filter(b=>b.settlementId===t.id&&b.kind==='residence'&&operational(b));
  if(homes.reduce((sum,b)=>sum+b.residents,0)<20||t.inventory.available.bread+t.inventory.available.fish+t.inventory.available.meat<10*SCALE)continue;
  if(!Object.values(s.buildings).some(b=>b.settlementId===t.id&&['bazaar_square','marketplace','town_hall'].includes(b.kind)&&operational(b)))continue;
  for(const request of livingWorld(s).incidents)if(request.settlementId===t.id&&request.kind==='festival'&&request.status==='open')request.status='resolved';
  u.festivalUntil=s.time+120;u.festivalNextAt=s.time+900;u.reliefUntil=Math.max(u.reliefUntil,s.time+120);event(s,'event.festival_started',[n.id],{settlement:t.name,duration:120});
 }
}
export function updateWorld(s:CampaignState){
 for(const ship of Object.values(s.units))if(UNITS[ship.kind]?.ship&&!ship.founder&&ship.health<UNITS[ship.kind].hp){const t=s.settlements[ship.settlementId];if(t?.nationId===ship.nationId&&!t.occupiedBy&&(ship.captain==='quartermaster'||s.world?.unrest[t.id]?.specialization==='naval')){const port=Object.values(s.buildings).find(b=>b.settlementId===t.id&&b.kind==='trading_harbor'&&operational(b));if(port&&distance(ship,port)<45)ship.health=Math.min(UNITS[ship.kind].hp,ship.health+.25)}}
 livingWorld(s);updateUnrest(s);updateMissions(s);updateExpeditions(s);updateRoutes(s);updatePirates(s);updateOpportunities(s);updateCelebrations(s)}

export function worldView(s:CampaignState,nationId:string):WorldView {
 const w=livingWorld(s),p=w.pirates;
 return {unrest:Object.values(w.unrest).filter(u=>s.settlements[u.settlementId]?.nationId===nationId),intrigue:w.intrigue[nationId]??intrigue(),missions:Object.values(w.missions).filter(m=>m.nationId===nationId),expeditions:Object.values(w.expeditions).filter(e=>e.nationId===nationId),sites:w.sites,objectives:w.objectives.filter(o=>o.expires>s.time),incidents:w.incidents.filter(i=>i.nationId===nationId&&i.status==='open'),routes:Object.values(w.routes).filter(r=>r.nationId===nationId),projects:Object.values(w.projects),pirates:{id:p.id,x:p.x,y:p.y,maxHealth:p.maxHealth??600,bounty:p.bounty??600,guns:p.revealed?pirateGuns(p):[],health:p.revealed?p.health:p.maxHealth??600,defeated:p.defeated,revealed:p.revealed,captures:p.revealed?p.captures:0,ships:Object.values(p.ships).filter(ship=>visible(s,nationId,ship)).map(ship=>({...ship,cargo:{},orders:[],path:[]}))},shots:(w.shots??[]).filter(shot=>visible(s,nationId,shot)||visible(s,nationId,{x:shot.tx,y:shot.ty})),bank:{reserve:w.bank.reserve,deposit:w.bank.deposits[nationId]??0,charter:w.bank.charters[nationId]??null}};
}
