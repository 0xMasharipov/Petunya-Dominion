import type {GameEvent,PlayerView} from '../../../../packages/simulation/src/types.ts';
export class EventInbox {
 private session='';private seen=new Set<string>();
 update(view:Pick<PlayerView,'id'|'seatId'|'events'>):GameEvent[]{
  const session=view.id+':'+view.seatId;
  if(this.session!==session){this.session=session;this.seen=new Set(view.events.map(e=>e.id));return []}
  const incoming=view.events.filter(e=>!this.seen.has(e.id));for(const event of view.events)this.seen.add(event.id);
  if(this.seen.size>500)this.seen=new Set([...this.seen].slice(-250));
  return incoming.filter(e=>e.key.startsWith('event.')&&e.key!=='event.saved');
 }
}
