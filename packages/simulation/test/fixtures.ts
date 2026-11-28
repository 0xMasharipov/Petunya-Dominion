import {createCampaign,makeBuilding,uid} from '../src/state.ts';
import {applyCommand} from '../src/commands.ts';
import {add,fixed,stock} from '../src/inventory.ts';
import {harborPoint} from '../../content/src/maps.ts';
import {CONTENT_VERSION,SCALE} from '../../content/src/index.ts';

// Developed settlements isolate economy/finance regressions from onboarding.
// Production campaigns always use createCampaign's single-ship start.
export function developedCampaign(...args:Parameters<typeof createCampaign>) {
 let s=createCampaign(...args);s.status='running';
 for(const seat of Object.values(s.seats)){
  const ship=Object.values(s.units).find(u=>u.nationId===seat.nationId)!;
  const point=harborPoint(s.config.map,ship),result=applyCommand(s,seat.id,{id:`fixture-port-${seat.id}`,sequence:1,contentVersion:CONTENT_VERSION,payload:{type:'found_port',shipId:ship.id,...point,orientation:0}});
  if(!result.result.accepted)throw new Error(result.result.key);s=result.state;
  const t=Object.values(s.settlements).find(t=>t.nationId===seat.nationId)!,n=s.nations[seat.nationId];
  const port=Object.values(s.buildings).find(b=>b.settlementId===t.id)!;port.construction=null;t.inventory.reserved=stock();t.inventory.available=stock();
  add(t.inventory.available,fixed({planks:500,logs:120,stone:120,clay:80,coal:100,bricks:150,grain:100,bread:100,fish:100,wool:60,tools:80}));
  const initial:[string,number,number][]=[['town_hall',0,0],['residence',-8,-8],['residence',-5,-8],['residence',-2,-8],['residence',1,-8],['warehouse',10,9],['marketplace',-10,1],['general_store',10,-10],['well',-6,1],['school',-12,9],['lumber_camp',26,1],['sawmill',20,9],['grain_farm',-10,-29]];
  for(const [kind,dx,dy]of initial){const b=makeBuilding(s,t.id,kind,t.x+dx,t.y+dy);s.buildings[b.id]=b}
  for(let x=-14;x<=32;x++){const b=makeBuilding(s,t.id,'dirt_road',t.x+x,t.y+7);s.buildings[b.id]=b}
  const carrier={...s.units[ship.id],id:uid(s,'unit'),kind:'caravan',x:t.x,y:t.y,capacity:80*SCALE,cargo:{},founder:false};s.units[carrier.id]=carrier;
  n.gold=6000*SCALE;n.population=[40,0,0,0];n.happiness=85;n.prestige=40;n.armyCapacity=4;s.seats[seat.id].sequence=0;
 }
 s.results={};s.status='lobby';return s;
}
