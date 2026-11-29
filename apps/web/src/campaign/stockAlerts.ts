import {BUILDINGS,GOODS,SCALE,type Good} from '../../../../packages/content/src/index.ts';
import type {PlayerView} from '../../../../packages/simulation/src/types.ts';

export interface StockAlert {
 id:string;settlementId:string;settlementName:string;good:Good;food:boolean;
 amount:number;threshold:number;incoming:number;secondsLeft:number|null;
 severity:'empty'|'critical'|'low';reason:'incoming'|'construction'|'build'|'expand'|'locked'|string;
 producer:string;buildingId?:string;missingInputs:Good[];
}
interface Sample {time:number;amounts:Map<string,number>}
const foodGoods:Good[]=['fish','bread','meat'];
const key=(settlement:string,good:string)=>`${settlement}:${good}`;
/** Client advice uses only the authorized view. Quantities are whole goods here. */
export function stockAlerts(view:PlayerView,previous?:Sample,watched?:Map<string,Set<Good>>):StockAlert[]{
 const alerts:StockAlert[]=[];
 for(const settlement of view.settlements){
  if(settlement.nationId!==view.nation.id)continue;
  const buildings=view.buildings.filter(b=>b.settlementId===settlement.id&&b.nationId===view.nation.id&&b.health>0);
  const homes=buildings.filter(b=>b.kind==='residence'&&!b.construction&&b.enabled);
  const population=homes.reduce((sum,b)=>sum+b.residents,0),needed=new Map<Good,number>([['planks',20],['stone',10]]);
  for(const g of GOODS)if(settlement.inventory.available[g]>0&&!foodGoods.includes(g))needed.set(g,Math.max(needed.get(g)??0,10));
  for(const g of watched?.get(settlement.id)??[])if(!foodGoods.includes(g))needed.set(g,Math.max(needed.get(g)??0,10));
  for(const b of buildings){
   if(!b.enabled||b.construction)continue;
   for(const [g,amount] of Object.entries(BUILDINGS[b.kind]?.recipe?.input??{}))needed.set(g as Good,Math.max(needed.get(g as Good)??0,amount*3));
  }
  for(const home of homes){
   const needs:Good[]=home.residenceClass===0?[]:home.residenceClass===1?['garments']:home.residenceClass===2?['garments','beer']:['garments','medicine','newspapers'];
   for(const g of needs)needed.set(g,Math.max(needed.get(g)??0,population/20,5));
  }
  const evaluate=(good:Good,food=false)=>{
   const weights=(g:Good)=>food&&g==='meat'?2:1,goods=food?foodGoods:[good];
   const amount=goods.reduce((sum,g)=>sum+settlement.inventory.available[g]*weights(g)/SCALE,0);
   const incoming=goods.reduce((sum,g)=>sum+settlement.inventory.inbound[g]*weights(g)/SCALE,0);
   const threshold=food?Math.max(5,population*180/600):needed.get(good)??10;
   const id=key(settlement.id,food?'food':good),elapsed=previous?view.time-previous.time:0,old=previous?.amounts.get(id);
   const drain=old!==undefined&&elapsed>=20&&elapsed<=180?Math.max(0,(old-amount)/elapsed):0;
   const secondsLeft=food&&population?amount/(population/600):drain>0?amount/drain:null;
   if(amount>=threshold&&(secondsLeft===null||secondsLeft>=180))return;
   const producers=Object.values(BUILDINGS).filter(d=>goods.some(g=>(d.recipe?.output[g]??0)>0)&&(!d.faction||d.faction===view.nation.faction)).sort((a,b)=>a.age-b.age||Object.keys(a.recipe?.input??{}).length-Object.keys(b.recipe?.input??{}).length);
   const local=buildings.filter(b=>producers.some(p=>p.id===b.kind));
   const blocked=local.find(b=>!b.construction&&(!b.enabled||b.operating!=='working'));
   const existing=blocked??local.find(b=>!b.construction)??local[0];
   const producer=existing?BUILDINGS[existing.kind]:producers.find(p=>p.age<=view.nation.age)??producers[0];
   const reason=incoming>0?'incoming':local.some(b=>b.construction)?'construction':blocked?(!blocked.enabled?'idle':blocked.operating):local.length?'expand':producer&&producer.age>view.nation.age?'locked':'build';
   alerts.push({id,settlementId:settlement.id,settlementName:settlement.name,good,food,amount,threshold,incoming,secondsLeft,
    severity:amount<=0?'empty':amount<threshold*.25||(secondsLeft!==null&&secondsLeft<60)?'critical':'low',
    reason,producer:producer?.id??'',buildingId:blocked?.id??local.find(b=>!b.construction)?.id,
    missingInputs:blocked?Object.entries(BUILDINGS[blocked.kind]?.recipe?.input??{}).filter(([g,q])=>(blocked.inputBuffer[g as Good]??0)<q*SCALE).map(([g])=>g as Good):[]});
  };
  if(population>0)evaluate('fish',true);
  for(const good of needed.keys())evaluate(good);
 }
 const rank={empty:0,critical:1,low:2};
 return alerts.sort((a,b)=>rank[a.severity]-rank[b.severity]||Number(b.food)-Number(a.food)||a.id.localeCompare(b.id));
}
export class StockMonitor {
 private campaign='';private samples:Sample[]=[];private watched=new Map<string,Set<Good>>();
 update(view:PlayerView){
  const campaign=view.id+':'+view.seatId;
  if(campaign!==this.campaign||view.time<(this.samples.at(-1)?.time??0)){this.samples=[];this.watched.clear();this.campaign=campaign}
  this.samples=this.samples.filter(s=>view.time-s.time<=180);
  for(const s of view.settlements){let goods=this.watched.get(s.id);if(!goods){goods=new Set();this.watched.set(s.id,goods)}for(const g of GOODS)if(s.inventory.available[g]>0)goods.add(g)}
  const previous=this.samples.find(s=>view.time-s.time>=30),alerts=stockAlerts(view,previous,this.watched);
  if(!this.samples.length||view.time-this.samples.at(-1)!.time>=10){
   const amounts=new Map<string,number>();
   for(const s of view.settlements){for(const g of GOODS)amounts.set(key(s.id,g),s.inventory.available[g]/SCALE);amounts.set(key(s.id,'food'),(s.inventory.available.fish+s.inventory.available.bread+s.inventory.available.meat*2)/SCALE)}
   this.samples.push({time:view.time,amounts});
  }
  return alerts;
 }
}
