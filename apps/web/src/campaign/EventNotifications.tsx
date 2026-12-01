import {useEffect,useRef,useState} from 'react';
import type {Locale} from '../../../../packages/content/src/index.ts';
import type {GameEvent,PlayerView} from '../../../../packages/simulation/src/types.ts';
import {EventInbox} from './eventInbox';
import {eventText} from './worldCopy';
import {t} from './i18n';
const urgent=(event:GameEvent)=>/rebellion|pirate_attack|pirate_fort_fire|ship_captured|ship_sunk|loan_overdue/.test(event.key);
export function EventNotifications({view,locale,onOpen}:{view:PlayerView;locale:Locale;onOpen:()=>void}){
 const inbox=useRef(new EventInbox()),[items,setItems]=useState<GameEvent[]>([]),session=useRef('');
 useEffect(()=>{const key=view.id+':'+view.seatId,newEvents=inbox.current.update(view);if(session.current!==key){session.current=key;setItems([])}if(newEvents.length)setItems(old=>[...newEvents.reverse(),...old].sort((a,b)=>Number(urgent(b))-Number(urgent(a))).slice(0,20))},[view]);
 if(!items.length)return null;
 return <div className="lw-notifications" aria-label={locale==='tr'?'Sefer bildirimleri':'Campaign notifications'}>{items.slice(0,1).map(event=><article key={event.id} className={`lw-notification ${urgent(event)?'lw-urgent':''}`} role={urgent(event)?'alert':'status'}><p>{eventText(locale,event,key=>t(locale,key))}</p><div><button onClick={()=>{onOpen();setItems([])}}>{locale==='tr'?'Olayları aç':'Review events'}</button><button aria-label={locale==='tr'?'Bildirimi kapat':'Dismiss notification'} onClick={()=>setItems(old=>old.filter(e=>e.id!==event.id))}>×</button></div></article>)}{items.length>1&&<button className="lw-notification-more" onClick={()=>{onOpen();setItems([])}}>{locale==='tr'?`${items.length-1} bildirim daha · tümünü aç`:`${items.length-1} more notifications · review all`}</button>}</div>;
}
