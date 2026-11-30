import {ArtImage} from './ArtImage';
import {Buildings} from '@phosphor-icons/react';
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
 const d=BUILDINGS[kind];return <button className={`mp-building-card ${selected?'selected':''}`} onClick={onChoose} disabled={disabled} aria-pressed={selected}>
  <ConstructionPortrait kind={kind}/><span className="mp-blueprint"><BuildingGlyph kind={kind} size={20}/><small>{d.size.join(' × ')}</small></span><b>{d.name[locale]}</b>
  {d.description&&<small className="mp-building-effect">{d.description[locale]}</small>}
  {d.recipe?.allocation&&<small className="mp-resource-requirement">{locale==='tr'?'Gerekli alan':'Requires'}: {resourceName(d.recipe.allocation,locale)}</small>}
  {d.recipe?.treasury&&<small className="mp-building-yield">+{d.recipe.treasury} {locale==='tr'?'ulusal altın / 30 sn':'national gold / 30s'}</small>}
  <small>{locale==='tr'?'Çağ':'Age'} {d.age} · {d.seconds}s</small><div className="mp-cost">{Object.entries(d.cost).map(([g,v])=><span key={g}>{g!=='gold'&&<CommodityIcon good={g as Good}/>}{g==='gold'?(locale==='tr'?'Altın':'Gold'):GOOD_NAMES[g as Good][locale]} {v}</span>)}</div>
 </button>;
}
