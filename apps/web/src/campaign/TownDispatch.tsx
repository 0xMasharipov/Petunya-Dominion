// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {useState} from 'react';
import {Anchor,ChatCircle,CaretDown,CaretUp} from '@phosphor-icons/react';
import {GOOD_NAMES,SCALE,type Locale} from '../../../../packages/content/src/index.ts';
import type {PlayerView} from '../../../../packages/simulation/src/types.ts';
import type {Payload} from '../../../../packages/protocol/src/index.ts';
import {CommodityIcon} from './CommodityIcon';
import {incidentVoices,incidentBlock} from './townDispatch.ts';
import './townDispatch.css';
export function TownDispatch({view,locale,settlementId,hidden,send,onOpen,onFocus}:{view:PlayerView;locale:Locale;settlementId:string;hidden:boolean;send:(p:Payload)=>void;onOpen:(panel:'events'|'trade')=>void;onFocus:(p:{x:number;y:number})=>void}){
 const [folded,setFolded]=useState(false),tr=locale==='tr',incident=view.world?.incidents.filter(i=>i.status==='open'&&i.expires>view.time).sort((a,b)=>a.expires-b.expires)[0];
 const order=view.world?.objectives.find(o=>!o.claimedBy&&o.expires>view.time),town=view.settlements.find(s=>s.id===(incident?.settlementId??settlementId))??view.settlements[0];
 const festival=town&&view.world?.unrest.find(u=>u.settlementId===town.id&&(u.festivalUntil??0)>view.time);
 const port=town&&view.buildings.find(b=>b.settlementId===town.id&&b.kind==='trading_harbor'&&!b.construction&&b.enabled&&b.health>0);
 if(hidden||!town||!port||view.status!=='running'||(!incident&&!order&&!festival))return null;
 const voice=incident?incidentVoices[incident.kind]:null,index=tr?1:0,block=incident?incidentBlock(view,incident,locale):'',amount=order?Math.floor((town.inventory.available[order.good]??0)/SCALE):0;
 return <aside className="pd-town-dispatch" aria-label={tr?'Kasabadan haberler':'Town dispatch'}>
  <button className="pd-dispatch-heading" aria-expanded={!folded} onClick={()=>setFolded(v=>!v)}><ChatCircle weight="duotone"/><span>{voice?voice.speaker[index]:tr?'Liman müdürü Mira':'Harbormaster Mira'}<small>{town.name}</small></span>{folded?<CaretDown/>:<CaretUp/>}</button>
  {festival&&<p className="pd-dispatch-festival" role="status">{tr?'Kasaba kutlama yapıyor':'The town is celebrating'} · {Math.ceil(((festival.festivalUntil??0)-view.time)/60)} {tr?'dk':'min'} · +5 {tr?'memnuniyet':'satisfaction'}</p>}
  {!folded&&<div className="pd-dispatch-body" key={incident?.id??order?.id}>
   {incident&&voice?<><h3>{voice.title[index]}</h3><p>{voice.body[index]}</p>{incident.kind==='spy'&&incident.from&&<p>{tr?'Gönderen':'Sent by'}: <b>{incident.from}</b></p>}<p className="pd-dispatch-effect">{voice.effect[index]}</p><small>{tr?'Yanıt için':'Time to respond'}: {Math.max(0,Math.ceil((incident.expires-view.time)/60))} {tr?'dk':'min'}</small>{block&&<small className="pd-dispatch-block">{block}</small>}<div className="pd-dispatch-actions"><button disabled={!!block} onClick={()=>send({type:'incident_choice',incidentId:incident.id,choice:'accept'})}>{voice.accept[index]}</button><button onClick={()=>send({type:'incident_choice',incidentId:incident.id,choice:'decline'})}>{'decline' in voice?voice.decline[index]:tr?'Bu kez olmaz':'Not this time'}</button></div></>:order?<><h3>{tr?'Bir sonraki gemi için':'For the next sailing'}</h3><p>{tr?`Gemi kaptanı ${order.amount} birim ${GOOD_NAMES[order.good].tr.toLocaleLowerCase('tr')} arıyor. Yükü rıhtımda hazırlayabilir misiniz?`:`A captain is looking for ${order.amount} ${GOOD_NAMES[order.good].en.toLowerCase()}. Can you have the cargo ready at the quay?`}</p><div className="pd-dispatch-progress"><CommodityIcon good={order.good}/><span>{Math.min(amount,order.amount)} / {order.amount} {GOOD_NAMES[order.good][locale]}</span><progress max={order.amount} value={Math.min(amount,order.amount)} aria-label={tr?'Sipariş ilerlemesi':'Commission progress'}/></div><p className="pd-dispatch-effect">{Math.floor(order.reward/SCALE)} {tr?'altın':'gold'} · +{order.prestige} {tr?'saygınlık':'prestige'} · {Math.max(0,Math.ceil((order.expires-view.time)/60))} {tr?'dk':'min'}</p><div className="pd-dispatch-actions"><button disabled={amount<order.amount} onClick={()=>send({type:'objective_deliver',objectiveId:order.id,settlementId:town.id})}><Anchor/>{tr?'Yükü teslim et':'Deliver cargo'}</button><button onClick={()=>onOpen('trade')}>{tr?'Ticareti aç':'Open trade'}</button></div></>:null}
   <div className="pd-dispatch-footer"><button onClick={()=>onFocus(port)}>{tr?'Rıhtımı göster':'Visit the quay'}</button><button onClick={()=>onOpen('events')}>{tr?'Diğer haberler':'More news'}</button></div>
  </div>}
 </aside>;
}
