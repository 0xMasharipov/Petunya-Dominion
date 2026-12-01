import {CIVIC_PAVING,PAVED_CIVIC_BUILDINGS} from '../../../../packages/content/src/paving.ts';
import type {BuildingState} from '../../../../packages/simulation/src/types.ts';
import type {Locale} from '../../../../packages/content/src/index.ts';
import type {Payload} from '../../../../packages/protocol/src/index.ts';
export function CivicPavingOptions({building,locale,send}:{building:BuildingState;locale:Locale;send:(p:Payload)=>void}){
 if(!PAVED_CIVIC_BUILDINGS.includes(building.kind)||building.construction||building.health<=0)return null;
 return <section className="pd-paving-options"><h3>{locale==='en'?'Courtyard materials':'Avlu malzemeleri'}</h3><p>{locale==='en'?'Lay a finished forecourt beneath this civic building.':'Bu kamu binasının altına tamamlanmış bir avlu döşeyin.'}</p>{(Object.entries(CIVIC_PAVING)).map(([kind,option])=><button key={kind} disabled={building.paving===kind} onClick={()=>send({type:'civic_paving',buildingId:building.id,kind:kind as 'concrete'|'marble'})}><b>{option.name[locale]}</b><small>{building.paving===kind?(locale==='en'?'Installed':'Döşendi'):Object.entries(option.cost).map(([g,n])=>`${n} ${g}`).join(' · ')}</small></button>)}</section>;
}
