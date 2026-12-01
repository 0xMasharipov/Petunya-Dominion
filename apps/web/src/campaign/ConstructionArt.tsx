import {ArtImage} from './ArtImage';
import {Buildings,Hourglass} from '@phosphor-icons/react';
import {BUILDINGS,GOOD_NAMES,type Good,type Locale} from '../../../../packages/content/src/index.ts';
import {CommodityIcon,BuildingGlyph} from './CommodityIcon';
import {constructionImage,navigationImage,type NavigationIcon} from './buildingArtwork';
import {resourceName} from './guidance';
export function ConstructionPortrait({kind,level=1,className=''}:{kind:string;level?:number;className?:string}){
 return <span className={`mp-construction-art ${className}`} aria-hidden="true"><ArtImage key={constructionImage(kind,level)} src={constructionImage(kind,level)} alt="" width={384} height={384} loading="lazy" fallback={<BuildingGlyph kind={kind}/>}/></span>;
}
export function MenuIcon({kind}:{kind:NavigationIcon}){
 return <span className="mp-menu-art" aria-hidden="true"><ArtImage src={navigationImage(kind)} alt="" width={64} height={64} fallback={<Buildings size={28}/>}/></span>;
}
export function ConstructionCard({kind,locale,selected,disabled,onChoose}:{kind:string;locale:Locale;selected:boolean;disabled:boolean;onChoose:()=>void}){
 const d=BUILDINGS[kind],tr=locale==='tr';return <button className={`mp-building-card ${selected?'selected':''}`} onClick={onChoose} disabled={disabled} aria-pressed={selected}>
  <ConstructionPortrait kind={kind}/><b>{d.name[locale]}</b>
  {d.description&&<small className="mp-building-effect">{d.description[locale]}</small>}
  {d.recipe?.allocation&&<small className="mp-resource-requirement">{tr?'Gerekli alan':'Requires'}: {resourceName(d.recipe.allocation,locale)}</small>}
  {d.recipe?.treasury&&<small className="mp-building-yield">+{d.recipe.treasury} {tr?'ulusal altın / 30 sn':'national gold / 30s'}</small>}
  <span className="mp-blueprint"><span><BuildingGlyph kind={kind} size={18}/><small>{d.size.join(' × ')}</small></span><span><Hourglass size={18} weight="duotone" aria-hidden="true"/><small>{tr?'Çağ':'Age'} {d.age} · {d.seconds}s</small></span></span>
  <div className="mp-cost">{Object.entries(d.cost).map(([g,v])=>{const label=g==='gold'?(tr?'Altın':'Gold'):GOOD_NAMES[g as Good][locale];return <span key={g} title={label}>{g==='gold'?<img className="pi-coin" src="/assets/realm/v1/national-gold.png" alt="" width={24} height={24}/>:<CommodityIcon good={g as Good}/>}<i className="pi-cost-name">{label} </i>{v}</span>})}</div>
  <span className="pi-build-cta">{tr?'İnşa et':'Build'}</span>
 </button>;
}
