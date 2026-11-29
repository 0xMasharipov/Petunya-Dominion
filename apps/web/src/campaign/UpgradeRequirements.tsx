import {AGE_REQUIREMENTS,BUILDINGS,GOOD_NAMES,SCALE,TECHNOLOGIES,type Cost,type Good,type Locale} from '../../../../packages/content/src/index.ts';
import {PROMOTION_COST,REPAIR_COST} from '../../../../packages/content/src/upgrades.ts';
import type {BuildingState,PlayerView} from '../../../../packages/simulation/src/types.ts';
import type {Payload} from '../../../../packages/protocol/src/index.ts';
import {CommodityIcon} from './CommodityIcon';
import {format,t} from './i18n';
const say=(locale:Locale,en:string,tr:string)=>locale==='tr'?tr:en;
export function canAfford(cost:Cost,gold:number,goods:Partial<Record<Good,number>>){return Object.entries(cost).every(([g,q])=>(g==='gold'?gold:goods[g as Good]??0)>=(q??0)*SCALE)}
export function CostBreakdown({cost,gold,goods,locale}:{cost:Cost;gold:number;goods:Partial<Record<Good,number>>;locale:Locale}){
 return <div className="pd-requirements"><small>{say(locale,'Cost · available / required','Bedel · mevcut / gerekli')}</small><dl>{Object.entries(cost).map(([key,quantity])=>{const available=(key==='gold'?gold:goods[key as Good]??0)/SCALE,required=quantity??0,short=available<required;return <div key={key} className={short?'pd-missing':'pd-met'}>{key!=='gold'&&<CommodityIcon good={key as Good}/>}<dt>{key==='gold'?t(locale,'gold'):GOOD_NAMES[key as Good][locale]}</dt><dd>{format(locale,available)} / {format(locale,required)}{short&&<small>{say(locale,'Need','Eksik')} {format(locale,required-available)}</small>}</dd></div>})}</dl></div>;
}
function Checkline({met,children}:{met:boolean;children:React.ReactNode}){return <p className={`pd-check ${met?'pd-met':'pd-missing'}`}><span aria-hidden="true">{met?'✓':'○'}</span>{children}</p>}
export function AgeAdvancement({view,locale,send}:{view:PlayerView;locale:Locale;send:(p:Payload)=>void}){
 const n=view.nation,r=AGE_REQUIREMENTS[n.age],capital=view.settlements.find(s=>s.capital&&s.nationId===n.id),goods=capital?.inventory.available??{},population=n.population.reduce((a,b)=>a+b,0),discoveries=n.discoveries.filter(id=>TECHNOLOGIES.find(t=>t.id===id)?.age===n.age).length;
 if(!r)return <p>{say(locale,'You have reached the final age.','Son çağa ulaştınız.')}</p>;
 const ready=!!capital&&!capital.occupiedBy&&population>=r.population&&discoveries>=r.discoveries&&canAfford(r.cost,n.gold,goods);
 return <section className="pd-upgrade" aria-label={say(locale,'Age advancement requirements','Çağ ilerleme gereksinimleri')}><h3>{t(locale,'advance')} · {t(locale,'age')} {n.age+1}</h3><small>{say(locale,'Resources are paid from your capital','Kaynaklar başkentten ödenir')}{capital?' · '+capital.name:''}</small><Checkline met={population>=r.population}>{t(locale,'population')}: {population} / {r.population}</Checkline><Checkline met={discoveries>=r.discoveries}>{say(locale,'Discoveries in current age','Mevcut çağdaki keşifler')}: {discoveries} / {r.discoveries}</Checkline><CostBreakdown cost={r.cost} gold={n.gold} goods={goods} locale={locale}/><button disabled={!ready||view.status!=='running'} onClick={()=>send({type:'advance_age'})}>{t(locale,'advance')}</button></section>;
}
export function BuildingActions({building:b,view,locale,send}:{building:BuildingState;view:PlayerView;locale:Locale;send:(p:Payload)=>void}){
 const n=view.nation,d=BUILDINGS[b.kind],settlement=view.settlements.find(s=>s.id===b.settlementId),goods=settlement?.inventory.available??{},running=view.status==='running'&&!settlement?.occupiedBy,upgradeAge=Math.max(d.age,b.level),promoteAge=b.residenceClass+2;
 if(b.construction)return <button disabled={!running} onClick={()=>send({type:'cancel',buildingId:b.id})}>{t(locale,'cancel')}</button>;
 return <div className="mp-button-stack pd-building-actions">
 {b.level<3?<section className="pd-upgrade"><h3>{t(locale,'upgrade')} · {t(locale,'level')} {b.level+1}</h3><Checkline met={n.age>=upgradeAge}>{t(locale,'age')}: {n.age} / {upgradeAge}</Checkline><CostBreakdown cost={d.cost} gold={n.gold} goods={goods} locale={locale}/><small>{d.seconds}s</small><button disabled={!running||n.age<upgradeAge||!canAfford(d.cost,n.gold,goods)} onClick={()=>send({type:'upgrade',buildingId:b.id})}>{t(locale,'upgrade')}</button></section>:<p>{say(locale,'Maximum building level','En yüksek bina seviyesi')}</p>}
 {b.kind==='residence'&&b.residenceClass<3&&<section className="pd-upgrade"><h3>{t(locale,'promote')}</h3><Checkline met={n.age>=promoteAge}>{t(locale,'age')}: {n.age} / {promoteAge}</Checkline><Checkline met={n.happiness>=70}>{t(locale,'happiness')}: {n.happiness}% / 70%</Checkline><CostBreakdown cost={PROMOTION_COST} gold={n.gold} goods={goods} locale={locale}/><button disabled={!running||n.age<promoteAge||n.happiness<70||!canAfford(PROMOTION_COST,n.gold,goods)} onClick={()=>send({type:'promote',buildingId:b.id})}>{t(locale,'promote')}</button></section>}
 <button disabled={!running} onClick={()=>send({type:'toggle',buildingId:b.id})}>{t(locale,'toggle')}</button>
 {b.health<100&&<section className="pd-upgrade"><CostBreakdown cost={REPAIR_COST} gold={n.gold} goods={goods} locale={locale}/><button disabled={!running||!canAfford(REPAIR_COST,n.gold,goods)} onClick={()=>send({type:'repair',buildingId:b.id})}>{t(locale,'repair')}</button></section>}
 {b.kind!=='town_hall'&&<button disabled={!running} onClick={()=>send({type:'demolish',buildingId:b.id})}>{t(locale,'demolish')}</button>}
 </div>;
}
export function ResearchChoice({tech,view,locale,send}:{tech:typeof TECHNOLOGIES[number];view:PlayerView;locale:Locale;send:(p:Payload)=>void}){
 const n=view.nation,done=n.discoveries.includes(tech.id),queued=n.researchQueue.includes(tech.id)||n.researching?.id===tech.id,prerequisite=TECHNOLOGIES.find(t=>t.id===tech.prerequisite),met=!prerequisite||n.discoveries.includes(prerequisite.id),affordable=n.research>=tech.cost*SCALE;
 return <div className="pd-research-choice"><b>{tech.name[locale]}</b><small className={affordable?'pd-met':'pd-missing'}>{t(locale,'researchBalance')}: {format(locale,n.research/SCALE)} / {tech.cost} · {tech.seconds/60} min</small>{prerequisite&&<small className={met?'pd-met':'pd-missing'}>{say(locale,'Requires','Gerekli')}: {prerequisite.name[locale]}</small>}{n.age<tech.age&&<small className="pd-missing">{t(locale,'age')} {tech.age}</small>}<button disabled={done||queued||!met||!affordable||n.age<tech.age||n.researchQueue.length>=3||view.status!=='running'} onClick={()=>send({type:'research',technology:tech.id})}>{done?say(locale,'Completed','Tamamlandı'):queued?say(locale,'In progress / queued','Devam ediyor / sırada'):say(locale,'Research','Araştır')}</button></div>;
}
