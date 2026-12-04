import {useState} from 'react';
import {CaretLeft,CaretRight} from '@phosphor-icons/react';
import {UNIT_PORTRAITS} from './showcase';
/** Player-controlled unit selection also works with arrow keys and touch scrolling. */
export function MilitaryShowcase({locale}:{locale:'en'|'tr'}){
 const [index,setIndex]=useState(0),unit=UNIT_PORTRAITS[index],en=locale==='en',step=(by:number)=>setIndex(i=>(i+by+UNIT_PORTRAITS.length)%UNIT_PORTRAITS.length);
 return <div className="military-showcase site-container" role="region" aria-roledescription={en?'carousel':'slayt gösterisi'} aria-label={en?'Armies and fleets':'Ordular ve filolar'} onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();step(event.key==='ArrowLeft'?-1:1)}}}>
  <div className="unit-stage">
   <figure key={unit.id}><img src={`/assets/website/units/${unit.id}.webp`} width="640" height="640" alt={unit.name[locale]} loading="lazy"/></figure>
   <div className="unit-brief" aria-live="polite" aria-atomic="true"><span className="unit-role">{unit.role[locale]}</span><h3>{unit.name[locale]}</h3><p>{unit.description[locale]}</p><div className="unit-controls"><button onClick={()=>step(-1)} aria-label={en?'Previous unit':'Önceki birlik'}><CaretLeft size={22}/></button><span>{index+1} / {UNIT_PORTRAITS.length}</span><button onClick={()=>step(1)} aria-label={en?'Next unit':'Sonraki birlik'}><CaretRight size={22}/></button></div></div>
  </div>
  <div className="unit-picker" role="group" aria-label={en?'Choose a unit':'Birlik seç'}>{UNIT_PORTRAITS.map((item,i)=><button key={item.id} aria-pressed={index===i} onClick={()=>setIndex(i)}><img src={`/assets/website/units/${item.id}.webp`} width="96" height="96" alt="" loading="lazy"/><span>{item.name[locale]}</span></button>)}</div>
 </div>;
}
