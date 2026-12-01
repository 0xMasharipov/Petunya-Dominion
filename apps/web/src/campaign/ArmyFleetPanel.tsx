import {useState} from 'react';
import {Anchor,MagnifyingGlass,Shield} from '@phosphor-icons/react';
import {UNITS,type Locale,type UnitDef} from '../../../../packages/content/src/index.ts';
import type {PlayerView} from '../../../../packages/simulation/src/types.ts';
import type {Payload} from '../../../../packages/protocol/src/index.ts';
import {ArtImage} from './ArtImage';
import {MILITARY_ART,UnitArtwork} from './MilitaryArt';
import {CostBreakdown} from './UpgradeRequirements';
import {CaptainPanel} from './WorldPanels';
import {t} from './i18n';
import './military.css';
type Force='army'|'fleet';
interface Props{view:PlayerView;settlement:PlayerView['settlements'][number];locale:Locale;send:(payload:Payload)=>void;onSelect:(unit:PlayerView['units'][number])=>void}
const text=(locale:Locale,en:string,tr:string)=>locale==='tr'?tr:en;
function role(unit:UnitDef,locale:Locale){
 if(unit.ship)return ['patrol_cutter','frigate','ironclad'].includes(unit.id)?text(locale,'Warship','Savaş gemisi'):text(locale,'Trade & transport','Ticaret ve nakliye');
 if(['dragoons','mounted_guard'].includes(unit.id))return text(locale,'Cavalry','Süvari');
 if(['field_guns','siege_battery','armored_howitzer'].includes(unit.id))return text(locale,'Artillery','Topçu');
 if(['engineers','caravan'].includes(unit.id))return text(locale,'Support & logistics','Destek ve ikmal');
 return text(locale,'Infantry','Piyade');
}
export function ArmyFleetPanel({view,settlement,locale,send,onSelect}:Props){
 const [force,setForce]=useState<Force>('army'),[query,setQuery]=useState(''),fleet=force==='fleet',nation=view.nation,own=view.units.filter(u=>u.nationId===nation.id);
 const choices=Object.values(UNITS).filter(u=>!!u.ship===fleet&&(!u.faction||u.faction===nation.faction)),visible=choices.filter(u=>(u.name[locale]+' '+role(u,locale)).toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale)));
 const current=own.filter(u=>!!UNITS[u.kind]?.ship===fleet),used=own.reduce((sum,u)=>sum+(UNITS[u.kind]?.points??0),0);
 return <section className="military-panel">
  <div className="military-force-switch" role="group" aria-label={text(locale,'Force type','Kuvvet türü')}>
   {(['army','fleet']as const).map(mode=><button key={mode} aria-pressed={force===mode} onClick={()=>{setForce(mode);setQuery('')}}>{mode==='army'?<Shield weight="duotone"/>:<Anchor weight="duotone"/>}<span>{mode==='army'?text(locale,'Armies','Ordular'):text(locale,'Fleets','Filolar')}</span><small>{own.filter(u=>!!UNITS[u.kind]?.ship===(mode==='fleet')).length}</small></button>)}
  </div>
  <div className="military-banner">
   <ArtImage key={force} src={`${MILITARY_ART}/art/${force}-header.png`} width={2172} height={724} alt="" aria-hidden="true"/>
   <div><small>{text(locale,'National command','Ulusal komuta')}</small><h3>{fleet?text(locale,'Command the seas','Denizlere hükmedin'):text(locale,'Prepare your companies','Birliklerinizi hazırlayın')}</h3></div>
  </div>
  <p className="military-summary">{fleet?text(locale,'Merchant vessels, transports and warships. Appoint experienced captains below.','Ticaret, nakliye ve savaş gemileri. Aşağıdan deneyimli kaptanlar atayın.'):text(locale,'Infantry, cavalry, artillery and the supplies that keep them moving.','Piyade, süvari, topçu ve onları ayakta tutan ikmal birlikleri.')}</p>
  {!fleet&&<div className="military-capacity"><span>{t(locale,'armyCapacity')}</span><b>{used} / {nation.armyCapacity??0}</b></div>}
  <details aria-label={text(locale,'Current forces','Mevcut kuvvetler')} className="military-owned"><summary>{fleet?text(locale,'Your fleet','Filonuz'):text(locale,'Your companies','Birlikleriniz')} <small>{current.length}</small></summary>
   {current.length?current.map(unit=><button className="military-owned-unit" key={unit.id} onClick={()=>onSelect(unit)} aria-label={`${text(locale,'Select','Seç')} ${unit.name??UNITS[unit.kind]?.name[locale]??unit.id}`}><UnitArtwork kind={unit.kind}/><span><b>{unit.name??UNITS[unit.kind]?.name[locale]??unit.id}</b><small>{Math.floor(unit.health)} / {UNITS[unit.kind]?.hp??unit.health} {t(locale,'health')}{unit.captain?' · '+text(locale,'Veteran captain','Deneyimli kaptan'):''}</small><progress max={UNITS[unit.kind]?.hp??unit.health} value={unit.health} aria-label={`${t(locale,'health')} ${unit.id}`}/></span></button>):<p className="military-empty">{fleet?text(locale,'Your first vessel will appear here.','İlk geminiz burada görünecek.'):text(locale,'Recruit your first company below.','İlk birliğinizi aşağıdan oluşturun.')}</p>}
  </details>
  <h3>{fleet?text(locale,'Commission a vessel','Gemi siparişi verin'):text(locale,'Recruit a company','Birlik oluşturun')}</h3>
  <label className="military-search"><MagnifyingGlass aria-hidden="true"/><span className="military-sr-only">{text(locale,'Search units','Birlik ara')}</span><input aria-label={text(locale,'Search units','Birlik ara')} placeholder={text(locale,'Search by name or role…','Ad veya görev ara…')} value={query} onChange={e=>setQuery(e.target.value)}/></label>
  <div className="military-catalog">
   {visible.map(unit=><button className="military-unit-card" key={unit.id} data-unit-kind={unit.id} disabled={unit.age>nation.age} aria-label={`${t(locale,'recruit')} ${unit.name[locale]}`} onClick={()=>send({type:'recruit',kind:unit.id,settlementId:settlement.id})}>
    <UnitArtwork kind={unit.id}/><span className="military-unit-info"><small>{role(unit,locale)}</small><b>{unit.name[locale]}</b><span className="military-unit-stats"><span>{t(locale,'health')} <strong>{unit.hp}</strong></span><span>{text(locale,'Attack','Saldırı')} <strong>{unit.attack}</strong></span>{unit.cargo>0&&<span>{text(locale,'Cargo','Yük')} <strong>{unit.cargo}</strong></span>}<span>{t(locale,'age')} <strong>{unit.age}</strong></span></span><span className="military-recruit-label">{unit.age>nation.age?text(locale,'Available in a later age','İleri çağda kullanılabilir'):fleet?text(locale,'Commission','Sipariş ver'):t(locale,'recruit')} →</span></span>
    <CostBreakdown cost={unit.cost} gold={nation.gold} goods={settlement.inventory.available} locale={locale}/>
   </button>)}
  </div>
  {!visible.length&&<p role="status" className="military-empty">{text(locale,'No units match your search.','Aramanıza uygun birlik yok.')}</p>}
  {fleet&&<CaptainPanel view={view} locale={locale} send={send}/>}
 </section>;
}
