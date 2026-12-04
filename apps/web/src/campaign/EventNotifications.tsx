import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {Locale} from '../../../../packages/content/src/index.ts';
import type {Payload} from '../../../../packages/protocol/src/index.ts';
import type {GameEvent,PlayerView} from '../../../../packages/simulation/src/types.ts';
import {EventInbox,noticeArt,noticeArtPath,noticeOffer,noticePanel,noticeUrgent,type NoticePanel} from './eventInbox';
export type {NoticePanel};
import {eventText} from './worldCopy';
import {t} from './i18n';
const urgent=noticeUrgent;
const TITLES:Record<NoticePanel,[string,string]>={diplomacy:['Diplomacy','Diplomasi'],trade:['Trade','Ticaret'],finance:['Treasury','Hazine'],events:['News','Haberler']};
const SHOWN=3,LINGER=12000;
const priority=(event:GameEvent)=>urgent(event)?2:event.key==='event.festival_started'?1:0;
export function EventNotifications({view,locale,onOpen,send}:{view:PlayerView;locale:Locale;onOpen:(panel:NoticePanel)=>void;send:(payload:Payload)=>void}){
 const inbox=useRef(new EventInbox()),[items,setItems]=useState<GameEvent[]>([]),session=useRef(''),host=useRef<HTMLDivElement>(null),tr=locale==='tr';
 useEffect(()=>{const key=view.id+':'+view.seatId,newEvents=inbox.current.update(view);if(session.current!==key){session.current=key;setItems([])}if(newEvents.length)setItems(old=>[...newEvents.reverse(),...old].sort((a,b)=>priority(b)-priority(a)).slice(0,20))},[view]);
 const dismiss=(id:string)=>setItems(old=>old.filter(e=>e.id!==id));
 // Ordinary news clears itself. Warnings and offers that still await an answer stay until the player deals with them.
 const waiting=items.slice(0,SHOWN).filter(e=>!urgent(e)&&!noticeOffer(view,e)).map(e=>e.id).join(',');
 useEffect(()=>{if(!waiting)return;const ids=waiting.split(','),timer=setTimeout(()=>setItems(old=>old.filter(e=>!ids.includes(e.id))),LINGER);return()=>clearTimeout(timer)},[waiting]);
 // The bars above change height with the layout and the interface scale, so the stack measures where they end.
 const place=()=>{
  const node=host.current,root=node?.closest<HTMLElement>('.mp-root');if(!node||!root)return;
  const top=root.getBoundingClientRect().top,bars=[...root.querySelectorAll<HTMLElement>('.mp-hud,.mp-local')].map(bar=>bar.getBoundingClientRect().bottom-top);
  node.style.setProperty('--lw-top',Math.round(Math.max(0,...bars)+10)+'px');
  // An open side panel takes part of the screen. While the map beside it is wide enough, the stack centres on the map so it never covers the panel.
  const frame=root.getBoundingClientRect(),panel=root.querySelector<HTMLElement>('.mp-drawer')?.getBoundingClientRect(),menu=root.querySelector<HTMLElement>('.mp-nav')?.getBoundingClientRect();
  const from=panel&&menu&&menu.height>menu.width&&menu.right<=panel.left?menu.right-frame.left:0,to=panel&&panel.width>0?panel.left-frame.left:frame.width,free=to-from;
  if(panel&&free>=320&&to<frame.width){node.style.setProperty('--lw-left',Math.round(from+free/2)+'px');node.style.setProperty('--lw-width',Math.round(Math.min(520,free-24))+'px')}
  else{node.style.removeProperty('--lw-left');node.style.removeProperty('--lw-width')}
 };
 useLayoutEffect(place);
 useLayoutEffect(()=>{
  const root=host.current?.closest<HTMLElement>('.mp-root');if(!root||typeof ResizeObserver==='undefined')return;
  const observer=new ResizeObserver(place);observer.observe(root);for(const bar of root.querySelectorAll('.mp-hud,.mp-local'))observer.observe(bar);return()=>observer.disconnect();
 },[items.length>0]);
 if(!items.length)return null;
 return <div ref={host} className="lw-notifications" aria-label={tr?'Sefer bildirimleri':'Campaign notifications'}>{items.slice(0,SHOWN).map(event=>{
  const panel=noticePanel(event),offer=noticeOffer(view,event),pressing=urgent(event),timed=!pressing&&!offer;
  return <article key={event.id} className={`lw-notification lw-${panel} ${pressing?'lw-urgent':''} ${offer?'lw-offer':''}`} role={pressing?'alert':'status'}>
   <span className="lw-medal" aria-hidden="true"><img src={noticeArtPath(noticeArt(event))} alt="" width={56} height={56} draggable={false}/></span>
   <small className="lw-kicker">{pressing?(tr?'Acil':'Urgent'):offer?(tr?'Yanıt bekliyor':'Awaiting your answer'):TITLES[panel][tr?1:0]}</small>
   <p>{eventText(locale,event,key=>t(locale,key))}</p><div>
   {offer&&<><button className="lw-accept" onClick={()=>{send(offer.accept);dismiss(event.id)}}>{tr?'Kabul et':'Accept'}</button><button onClick={()=>{send(offer.decline);dismiss(event.id)}}>{tr?'Reddet':'Decline'}</button></>}
   <button onClick={()=>{onOpen(panel);dismiss(event.id)}}>{panel==='events'?(tr?'Olayları aç':'Review events'):(tr?'Ayrıntılar':'Details')}</button>
   <button className="lw-dismiss" aria-label={tr?'Bildirimi kapat':'Dismiss notification'} onClick={()=>dismiss(event.id)}>×</button></div>{timed&&<i className="lw-timer" style={{animationDuration:LINGER+'ms'}} aria-hidden="true"/>}</article>})}
  {items.length>SHOWN&&<button className="lw-notification-more" onClick={()=>{onOpen('events');setItems([])}}>{tr?`${items.length-SHOWN} bildirim daha · tümünü aç`:`${items.length-SHOWN} more notifications · review all`}</button>}</div>;
}
