import {Anchor,House,Check,Buildings} from '@phosphor-icons/react';
import {BUILDINGS,GOOD_NAMES,SCALE,type Locale} from '../../../../packages/content/src/index.ts';
import {harborPoint} from '../../../../packages/content/src/maps.ts';
import type {PlayerView} from '../../../../packages/simulation/src/types.ts';
import type {Payload} from '../../../../packages/protocol/src/index.ts';
import {CommodityIcon,BuildingGlyph} from './CommodityIcon';
import {t,format} from './i18n';
import {useGuides,setGuidesEnabled} from './AdvisorGuide';

export function SettlementStart({view,locale,send,chooseTool,hidden=false}:{hidden?:boolean;view:PlayerView;locale:Locale;send:(p:Payload)=>void;chooseTool:(kind:string)=>void}) {
 const guides=useGuides(),tr=(key:string)=>t(locale,key),ship=view.units.find(u=>u.nationId===view.nation.id&&u.founder),settlement=view.settlements[0];
 const port=view.buildings.find(b=>b.settlementId===settlement?.id&&b.kind==='trading_harbor');
 const main=['town_hall','general_store','marketplace','residence'];
 if(hidden||(!guides&&!ship)||view.status==='lobby'||view.status==='finished'||(!ship&&main.every(kind=>view.buildings.some(b=>b.nationId===view.nation.id&&b.kind===kind&&!b.construction))))return null;
 return <aside className="mp-start-guide mp-panel" aria-label={tr('settlementPlan')}>
  {!ship&&<button className="pd-guide-close" onClick={()=>setGuidesEnabled(false)} aria-label={locale==='tr'?'Rehberleri kapat':'Turn guides off'} title={locale==='tr'?'Rehberleri kapat (Ayarlar’dan geri açılır)':'Turn guides off (bring them back in Settings)'}>×</button>}
  <small>{tr('settlementPlan')}</small><h2>{tr(ship?'voyageStart':port?.construction?'portBuilding':'townStart')}</h2>
  <div className="mp-district-diagram" aria-hidden="true"><span><Anchor/>{tr('port')}</span><i/><span><House/>{tr('housingQuarter')}</span><i/><span><Buildings/>{tr('civicDistrict')}</span></div>
  <p>{tr(ship?'foundingHelp':'districtHelp')}</p>
  {ship?<><button className="mp-primary" onClick={()=>send({type:'found_port',shipId:ship.id,...harborPoint(view.config.map,ship),orientation:0})}><Anchor/>{tr('foundPortHere')}</button><button onClick={()=>chooseTool('trading_harbor')}>{tr('chooseCoast')}</button><details><summary>{tr('foundingSupplies')}</summary><div className="mp-start-cargo">{Object.entries(ship.cargo).filter(([,q])=>q&&q>0).map(([good,quantity])=><span key={good}><CommodityIcon good={good as keyof typeof GOOD_NAMES}/>{GOOD_NAMES[good as keyof typeof GOOD_NAMES][locale]}<b>{format(locale,(quantity??0)/SCALE)}</b></span>)}</div></details></>:port?.construction?<><progress max={port.construction.total} value={port.construction.total-port.construction.remaining}/><small>{Math.ceil(port.construction.remaining)} {tr('seconds')}</small></>:<div className="mp-start-checklist">{main.map(kind=>{const done=view.buildings.some(b=>b.nationId===view.nation.id&&b.kind===kind&&!b.construction),planned=view.buildings.some(b=>b.nationId===view.nation.id&&b.kind===kind);return <button key={kind} disabled={done||planned} onClick={()=>chooseTool(kind)}><BuildingGlyph kind={kind} size={23}/><span>{BUILDINGS[kind].name[locale]}</span>{done?<Check/>:planned?<small>{tr('construction')}</small>:null}</button>})}</div>}
 </aside>;
}
