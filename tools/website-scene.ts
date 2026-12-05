// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
/** A staged, non-overlapping development town. Uses the actual simulation state and current game assets. */
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {livingWorld,unrestFor} from '../packages/simulation/src/living-world.ts';
import {makeBuilding} from '../packages/simulation/src/state.ts';
import {BUILDINGS} from '../packages/content/src/index.ts';
import {isLand,seaPoint} from '../packages/content/src/maps.ts';
import {mountainFootprintBlocked} from '../packages/content/src/mountains.ts';
import {campaignLakes,lakeFootprintBlocked} from '../packages/content/src/lakes.ts';
import {FLAG_PRESETS} from '../packages/content/src/heraldry.ts';
export function websiteScene(){
 const state=developedCampaign('cinematic-town','The Admiralty Coast','crown_seas_wide',42,'verdant');state.status='running';state.time=1100;state.config.mode='solo';state.seats['seat-1'].connected=true;
 const town=state.settlements['settlement-1'],nation=state.nations[town.nationId],port=Object.values(state.buildings).find(b=>b.settlementId===town.id&&b.kind==='trading_harbor')!;
 for(const [id,b]of Object.entries(state.buildings))if(b.settlementId===town.id&&id!==port.id)delete state.buildings[id];
 port.level=3;nation.age=4;nation.gold=25000*100;nation.population=[160,64,24,8];nation.happiness=95;nation.prestige=75;nation.name='Azure Admiralty';nation.heraldry={...FLAG_PRESETS.find(p=>p.id==='admiralty')!.flag};
 const world=livingWorld(state);world.pirates.revealed=true;world.incidents=[];unrestFor(state,town).festivalUntil=state.time+600;
 const origin={x:town.x,y:town.y-12},occupied=new Set<string>(),lakes=campaignLakes(state.config),plots:{kind:string;x:number;y:number;width:number;depth:number}[]=[],skipped:string[]=[];
 const reserve=(x:number,y:number,w:number,d:number)=>{for(let dx=0;dx<w;dx++)for(let dy=0;dy<d;dy++)occupied.add(`${x+dx},${y+dy}`)};reserve(port.x,port.y,...BUILDINGS.trading_harbor.size);
 const put=(kind:string,dx:number,dy:number,level=1)=>{
  const def=BUILDINGS[kind];if(!def)throw new Error('Unknown showcase building '+kind);const x=Math.round(origin.x+dx),y=Math.round(origin.y+dy),[w,d]=def.size;
  if(Array.from({length:w*d},(_,i)=>({x:x+i%w,y:y+Math.floor(i/w)})).some(p=>occupied.has(`${p.x},${p.y}`)||!isLand(state.config.map,p.x,p.y))||mountainFootprintBlocked(state.config.map,{x,y},w,d)||lakeFootprintBlocked(lakes,{x,y},w,d)){skipped.push(`${kind} at ${dx},${dy}`);return null}
  const b=makeBuilding(state,town.id,kind,x,y);b.level=kind==='residence'?3:level;if(['town_hall','bank','university','commercial_exchange'].includes(kind))b.paving='marble';state.buildings[b.id]=b;reserve(x,y,w,d);plots.push({kind,x,y,width:w,depth:d});return b;
 };
 // A temple at the head of the promenade, with commerce and civic districts on its flanks.
 const temple=put('ancient_temple',-6,11,3)!,bazaar=put('bazaar_square',11,11,3)!;
 put('town_hall',-18,10,3);put('university',-21,22,2);put('government_agency',11,25,3);put('bank',12,1,2);put('commercial_exchange',19,1,2);
 put('town_square',-5,-6);put('fountain',2,-4);put('garden',3,-1);put('garden',-5,1);put('royal_pavilion',-4,6);put('statue',3,5);
 put('warehouse',21,-11,3);put('general_store',13,-11,2);put('bakery',-24,-12,2);put('tavern',-17,-12,2);put('brewery',-10,-12,2);
 // A compact waterfront quarter fills the approach from the quay to the civic centre.
 for(const y of [-23,-20,-17])for(const x of [-21,-18,-15,-12,-6,-3,3,6,18,21])put('residence',x,y,2);
 put('warehouse',-27,-21,2);put('marketplace',12,-21,2);put('garden',2,-12);put('fountain',7,-13);
 let homes=0;
 for(const y of [-5,-2,1,4])for(const x of [-25,-22,-19,-16])if(put('residence',x,y,homes++%3?2:3)){}
 for(const y of [-5,-2])for(const x of [12,15,18,21])if(put('residence',x,y,homes++%2?2:3)){}
 for(const y of [31,34,37])for(const x of [-25,-22,-19,-16])if(put('residence',x,y,homes++%3?2:3)){}
 for(const y of [37,40])for(const x of [13,16,19,22])if(put('residence',x,y,homes++%2?2:3)){}
 put('small_church',-5,35,3);put('hospital',3,35,2);put('herb_garden',3,43);put('flour_mill',-19,44,2);put('grain_farm',-25,44,2);put('garden',-11,34);put('garden',7,37);
 // Hedges and flowers frame the public gardens without covering doors or paths.
 for(const x of [-7,7])for(let y=-5;y<=6;y+=2)put('flowering_bush',x,y);
 for(const y of [10,27])for(let x=-5;x<=5;x+=2)put('hedge',x,y);
 for(const x of [-13,9])for(let y=12;y<=25;y+=3)put('flowering_bush',x,y);
 for(const [x,y]of [[-12,0],[-12,4],[7,-4],[7,1],[-12,28],[3,29],[-10,-13],[7,-20]])put('garden',x,y);
 for(const [x,y]of [[-9,6],[6,6],[-9,26],[6,26]])put('flagpole',x,y);
 // Occupy the edges of the central civic blocks rather than leaving large vacant lawns.
 for(const y of [12,15,18,21,24]){put('residence',-12,y,3);put('residence',22,y,3)}
 const road=(x:number,y:number)=>{const b=put('cobblestone_road',x,y);if(b)b.roadLights=(x+2*y)%11===0};
 for(let y=-24;y<=9;y++){road(0,y);road(1,y)}
 for(let y=8;y<=35;y++){road(-8,y);road(8,y)}
 for(const y of [-8,8,28,35])for(let x=-27;x<=27;x++)road(x,y);
 for(const y of [-25,-15])for(let x=-27;x<=27;x++)road(x,y);
 for(const x of [-9,9,16])for(let y=-25;y<=-8;y++)road(x,y);
 for(const x of [-14,25])for(let y=-8;y<=42;y++)road(x,y);
 // Link the original coast-facing harbor into the town's road network.
 const px=port.x+3-origin.x,py=port.y+4-origin.y;for(let y=Math.min(py,-8);y<=Math.max(py,-8);y++)road(px,y);for(let x=Math.min(px,0);x<=Math.max(px,0);x++)road(x,-8);
 const base=Object.values(state.units).find(u=>u.nationId===town.nationId)!;
 for(const [i,kind]of ['line_infantry','dragoons','field_guns'].entries())state.units['showcase-company-'+i]={...structuredClone(base),id:'showcase-company-'+i,kind,x:origin.x-11+i*3,y:origin.y+6,path:[],orders:[],cargo:{},founder:false};
 for(const [i,kind]of ['frigate','schooner','schooner'].entries()){
  const position=seaPoint(state.config.map,{x:port.x-12+i*14,y:port.y-24-i*5}),id='showcase-ship-'+i;state.units[id]={...structuredClone(base),id,kind,...position,path:[],orders:[],cargo:{},founder:false};
 }
 return {state,town,port,origin,temple,bazaar,plots,skipped};
}
