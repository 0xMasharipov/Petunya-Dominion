import {useState} from 'react';
import {BUILDINGS,GOODS,GOOD_NAMES,type Good,type Locale} from '../../../../packages/content/src/index.ts';
import type {PlayerView} from '../../../../packages/simulation/src/types.ts';
import {t} from './i18n';

export function ProductionReference({locale,view,onInspect}:{locale:Locale;view?:PlayerView;onInspect?:(id:string)=>void}) {
 const [good,setGood]=useState<Good>('bread');
 const producers=Object.values(BUILDINGS).filter(b=>(b.recipe?.output[good]??0)>0);
 function chain(item:Good,ancestors:Good[]=[]) {
  if(ancestors.includes(item))return null;
  const definition=Object.values(BUILDINGS).find(b=>(b.recipe?.output[item]??0)>0);
  if(!definition?.recipe)return null;
  const inputs=Object.entries(definition.recipe.input) as [Good,number][];
  return <li key={item}><div><b>{GOOD_NAMES[item][locale]}</b><span>{definition.name[locale]} · {t(locale,'age')} {definition.age}</span><small>{inputs.length?inputs.map(([g,q])=>`${q} ${GOOD_NAMES[g][locale]}`).join(' + '):t(locale,'localExtraction')} · {t(locale,'yield')}: {definition.recipe.output[item]} · 30 {t(locale,'seconds')}</small></div>{inputs.length>0&&<ul>{inputs.map(([g])=>chain(g,[...ancestors,item]))}</ul>}</li>;
 }
 return <section className="mp-reference"><h3>{t(locale,'chains')}</h3><p>{t(locale,'chainHelp')}</p><label>{t(locale,'good')}<select value={good} onChange={e=>setGood(e.target.value as Good)}>{GOODS.map(g=><option key={g} value={g}>{GOOD_NAMES[g][locale]}</option>)}</select></label><ul className="mp-chain">{chain(good)}</ul>{producers.map(d=>{
  const buildings=view?.buildings.filter(b=>b.nationId===view.nation.id&&b.kind===d.id)??[];
  return <section key={d.id} className="mp-subsection"><h3>{d.name[locale]}</h3><p>{t(locale,'workforce')}: {d.workers} · {t(locale,'upkeep')}: {d.upkeep} {t(locale,'goldPerMinute')}</p>{view&&<><p>{t(locale,'ownedProducers')}: {buildings.length} · {t(locale,'working')}: {buildings.filter(b=>b.operating==='working').length}</p>{buildings.map(b=><button key={b.id} className="mp-list-item" onClick={()=>onInspect?.(b.id)}><span>{view.settlements.find(s=>s.id===b.settlementId)?.name} · {b.x}, {b.y}<small>{t(locale,b.operating)}</small></span></button>)}{buildings.length===0&&<p>{t(locale,'noProducer')}</p>}</>}</section>;
 })}</section>;
}

export function CampaignGuide({locale}:{locale:Locale}) {
 return <div className="mp-reference"><p>{t(locale,'guideIntro')}</p>{['food','roads','growth','cargo','diplomacy','recovery'].map(key=><section key={key} className="mp-subsection"><h3>{t(locale,'guide.'+key+'.title')}</h3><p>{t(locale,'guide.'+key+'.body')}</p></section>)}<ProductionReference locale={locale}/></div>;
}
