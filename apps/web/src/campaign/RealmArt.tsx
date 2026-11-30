import {ArtImage} from './ArtImage';
import type {Locale} from '../../../../packages/content/src/index.ts';
export type RealmIconKind='national-gold'|'population'|'satisfaction'|'spring'|'summer'|'autumn'|'winter'|'research'|'prestige';
export function RealmIcon({kind,className=''}:{kind:RealmIconKind;className?:string}){return <ArtImage className={`pd-realm-icon ${className}`} src={kind==='research'||kind==='prestige'?`/assets/campaign-polish/v1/${kind}.webp`:`/assets/realm/v1/${kind}.png`} width={80} height={80} alt="" aria-hidden="true"/>}
const seasons=['spring','summer','autumn','winter'] as const;
export function SeasonBadge({time,locale,speed}:{time:number;locale:Locale;speed:number}){const index=Math.floor(time/900)%4,name=(locale==='en'?['Spring','Summer','Autumn','Winter']:['İlkbahar','Yaz','Sonbahar','Kış'])[index];return <span className="pd-season" aria-label={`${name} · ${speed}×`}><RealmIcon kind={seasons[index]}/><span>{name}<small>{speed}×</small></span></span>}
