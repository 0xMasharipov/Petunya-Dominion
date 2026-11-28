import type {PlayerView} from '../../simulation/src/types.ts';

type Entity = {id:string};
interface EntityDelta {upsert:Entity[];remove:string[];order?:string[]}
export interface ViewDelta {
 baseTick:number;
 tick:number;
 set:Partial<PlayerView>;
 entities:Record<string,EntityDelta>;
}

function entityList(value:unknown):value is Entity[] {
 return Array.isArray(value)&&value.every(v=>v!==null&&typeof v==='object'&&typeof v.id==='string');
}

// Diff only the seat-filtered view. Hidden world state never enters the encoder.
export function diffView(previous:PlayerView,next:PlayerView):ViewDelta {
 if(previous.id!==next.id||previous.seatId!==next.seatId)throw new Error('View identity mismatch');
 const delta:ViewDelta={baseTick:previous.tick,tick:next.tick,set:{},entities:{}};
 for(const key of Object.keys(next) as (keyof PlayerView)[]) {
  const before=previous[key],after=next[key];
  if(entityList(before)&&entityList(after)) {
   const old=new Map(before.map(v=>[v.id,v]));
   const ids=new Set(after.map(v=>v.id));
   const upsert=after.filter(v=>JSON.stringify(old.get(v.id))!==JSON.stringify(v));
   const remove=before.filter(v=>!ids.has(v.id)).map(v=>v.id);
   const order=before.length===after.length&&before.every((v,i)=>v.id===after[i].id)?undefined:after.map(v=>v.id);
   if(upsert.length||remove.length||order)delta.entities[key]={upsert,remove,...(order?{order}:{})};
  } else if(JSON.stringify(before)!==JSON.stringify(after)) {
   Object.assign(delta.set,{[key]:after});
  }
 }
 return delta;
}

export function applyViewDelta(previous:PlayerView,delta:ViewDelta):PlayerView {
 if(previous.tick!==delta.baseTick)throw new Error('View update is out of sequence');
 const next={...previous,...delta.set,tick:delta.tick};
 for(const [key,change]of Object.entries(delta.entities)) {
  const list=previous[key as keyof PlayerView];
  if(!entityList(list))throw new Error('Invalid entity update');
  const entities=new Map<string,Entity>(list.map(v=>[v.id,v]));
  for(const id of change.remove)entities.delete(id);
  for(const entity of change.upsert)entities.set(entity.id,entity);
  const ordered=change.order?change.order.map(id=>{
   const entity=entities.get(id);if(!entity)throw new Error('Missing entity in view update');return entity;
  }):[...entities.values()];
  Object.assign(next,{[key]:ordered});
 }
 if(next.id!==previous.id||next.seatId!==previous.seatId)throw new Error('View identity mismatch');
 return next;
}
