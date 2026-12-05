import {createWorld} from './living-world.ts';
import {BUILDINGS,LEGACY_BUILDING_SIZES,CONTENT_VERSION,FACTIONS,GOODS,RULES_VERSION,SCALE,type Faction} from '../../content/src/index.ts';
import {MAPS,harborPoint,seaPoint,type MapId} from '../../content/src/maps.ts';
import {fixed,stock,total} from './inventory.ts';
import {startingLoadout,type StartingResources} from '../../content/src/starts.ts';
import type {BuildingState,CampaignState} from './types.ts';
export function uid(s:CampaignState,prefix:string) {return `${prefix}-${s.nextId++}`}
export function random(s:CampaignState) {let x=s.prng;x^=x<<13;x^=x>>>17;x^=x<<5;s.prng=x>>>0;return s.prng/4294967296}
export function event(s:CampaignState,key:string,nations:string[]=[],params?:Record<string,string|number>) {s.events.push({id:uid(s,'event'),tick:s.tick,nations,key,...(params?{params}:{})});if(s.events.length>150)s.events.shift()}
export function ledger(s:CampaignState,key:string,participants:string[],amount:number,reference:string) {s.ledger.push({id:uid(s,'ledger'),time:s.time,key,participants,amount,reference});if(s.ledger.length>500)s.ledger.shift()}
export function makeBuilding(s:CampaignState,settlementId:string,kind:string,x:number,y:number,complete=true):BuildingState {
 const settlement=s.settlements[settlementId],d=BUILDINGS[kind];
 return {id:uid(s,'building'),nationId:settlement.nationId,settlementId,kind,x,y,...(LEGACY_BUILDING_SIZES[kind]||kind==='government_agency'?{footprint:[...d.size] as [number,number]}:{}),level:1,residenceClass:0,residents:kind==='residence'?10:0,orientation:0,construction:complete?null:{remaining:d.seconds,total:d.seconds,cost:fixed(d.cost),gold:(d.cost.gold??0)*SCALE},health:100,enabled:true,cycle:0,inputBuffer:{},outputBuffer:{},operating:complete?'idle':'construction',satisfaction:75,taxIncome:0};
}
export function createCampaign(id:string,name:string,map:MapId,seed:number,faction:Faction,difficulty:'easy'|'normal'|'hard'='normal',startingAge=1,startingResources:StartingResources='standard',mode:'solo'|'multiplayer'='multiplayer'):CampaignState {
 const s:CampaignState={id,name,config:{mode,map,mapVersion:MAPS[map].version,seed,contentVersion:CONTENT_VERSION,rulesVersion:RULES_VERSION,difficulty,startingAge,startingResources,victory:{prestige:12000,dominionSeconds:900,resultSeconds:21600}},tick:0,time:0,prng:seed>>>0||1,nextId:1,status:'lobby',pauseReason:'',speed:1,hostSeatId:'seat-1',seats:{},nations:{},settlements:{},buildings:{},units:{},proposals:{},contracts:{},shipments:{},treaties:{},loans:{},quotes:{},ledger:[],events:[],results:{},pauseVotes:{},speedVotes:{},aiVotes:[],lastSeen:{},winner:null,victoryReason:null,continued:false,npcStocks:stock()};
 // Rotate positions independently of faction; Fisher-Yates uses a seeded integer PRNG.
 const positions=MAPS[map].spawns.map((_,i)=>i);for(let i=positions.length-1;i>0;i--){const j=Math.floor(random(s)*(i+1));[positions[i],positions[j]]=[positions[j],positions[i]]}
 const factions=[faction,...FACTIONS.map(f=>f.id).filter(f=>f!==faction)];
 for(let i=0;i<positions.length;i++) {
  const seatId=`seat-${i+1}`,nationId=`nation-${i+1}`,settlementId=`settlement-${i+1}`,f=FACTIONS.find(f=>f.id===factions[i%factions.length])!,p=MAPS[map].spawns[positions[i]];
  s.seats[seatId]={id:seatId,nationId,human:i===0,connected:false,ready:false,defensiveAI:false,profile:(['steward','merchant','expansionist'] as const)[i%3],sequence:0};
  const loadout=startingLoadout(startingAge,startingResources);
  s.nations[nationId]={id:nationId,seatId,name:i===4?f.name.en+' Overseas':f.name.en,color:i===4?'#a97ab5':f.color,faction:f.id,gold:loadout.gold,reservedGold:0,age:startingAge,research:loadout.research,discoveries:loadout.discoveries,researchQueue:[],researching:null,population:[0,0,0,0],happiness:75,prestige:0,tradePrestige:0,servicePrestige:0,reputation:100,tax:'balanced',wars:[],statistics:{produced:0,delivered:0,losses:0},dominionSince:null,fairStage:0,taxIncome:0,armyCapacity:0};
  const harbor=harborPoint(map,p),sea=seaPoint(map,harbor);
  const u={id:uid(s,'unit'),nationId,settlementId:'',kind:'merchant_schooner',...sea,health:60,morale:100,supply:100,orders:[],path:[],cargo:loadout.goods,capacity:Math.max(total(loadout.goods),Math.floor(100*SCALE*(f.id==='azure'?1.15:1))),contractId:null,cooldown:0,founder:true};s.units[u.id]=u;
  s.lastSeen[nationId]={};
 }
 s.world=createWorld(s);
 for(const good of GOODS)s.npcStocks[good]=200*SCALE;
 return s;
}
