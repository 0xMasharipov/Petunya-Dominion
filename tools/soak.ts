import {performance} from 'node:perf_hooks';
import {mkdir,writeFile} from 'node:fs/promises';
import {createCampaign,advanceTick,assertInventory,playerView} from '../packages/simulation/src/index.ts';
import {encode} from '../packages/protocol/src/msgpack.ts';
import type {MapId} from '../packages/content/src/maps.ts';
const hours=Number(process.env.SOAK_HOURS??.25);if(!Number.isFinite(hours)||hours<=0||hours>12)throw new Error('SOAK_HOURS must be between 0 and 12');
const reports=[];
await mkdir('artifacts',{recursive:true});
for(const map of ['verdant_strait','iron_crescent'] as MapId[]){let s=createCampaign('soak','Soak',map,42,'verdant');s.status='running';s.continued=true;for(const seat of Object.values(s.seats))seat.human=false;const samples:number[]=[];let peak=0;const start=performance.now(),ticks=Math.round(hours*3600*20);
 for(let tick=0;tick<ticks;tick++){
  const before=performance.now();s=advanceTick(s);samples.push(performance.now()-before);
  if(tick%1200===0){
   for(const t of Object.values(s.settlements))assertInventory(t.inventory);
   for(const n of Object.values(s.nations))for(const value of [n.gold,n.reservedGold])if(!Number.isSafeInteger(value)||value<0)throw new Error('Gold invariant');
   for(const b of Object.values(s.buildings))for(const goods of [b.inputBuffer,b.outputBuffer,b.freightJob?.goods??{}])for(const value of Object.values(goods))if(!Number.isSafeInteger(value)||value<0)throw new Error('Producer buffer invariant');
   for(const unit of Object.values(s.units))for(const value of Object.values(unit.cargo))if(!Number.isSafeInteger(value)||value<0)throw new Error('Cargo invariant');
   peak=Math.max(peak,process.memoryUsage().heapUsed);
  }
  if(tick>0&&tick%72000===0){
   const progress={map,simulatedHours:s.time/3600,targetHours:hours,elapsedMs:performance.now()-start,ages:Object.values(s.nations).map(n=>n.age)};
   console.log(JSON.stringify({progress}));await writeFile(`artifacts/soak-${hours}h-${map}-progress.json`,JSON.stringify(progress,null,2)+'\n');
  }
 }
 if(process.env.SOAK_SAVE_STATE==='1')await writeFile(`artifacts/soak-${hours}h-${map}-state.json`,JSON.stringify(s));
 samples.sort((a,b)=>a-b);reports.push({map,simulatedHours:hours,ticks,elapsedMs:performance.now()-start,tickP95Ms:samples[Math.floor(samples.length*.95)],tickMaxMs:samples.at(-1),peakHeapMB:peak/1024/1024,fullViewBytes:encode(playerView(s,'seat-1')).length,nations:Object.values(s.nations).map(n=>({faction:n.faction,age:n.age,population:n.population,prestige:n.prestige,gold:n.gold/1000})),limitations:'No human inputs, no network latency, no renderer. This is a stability check, not a campaign balance or hardware acceptance test.'});console.log(JSON.stringify(reports.at(-1),null,2))}
await mkdir('artifacts',{recursive:true});await writeFile(`artifacts/soak-${hours}h.json`,JSON.stringify(reports,null,2)+'\n');
