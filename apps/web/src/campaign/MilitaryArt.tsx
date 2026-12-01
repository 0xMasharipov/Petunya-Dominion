import {Anchor,Shield} from '@phosphor-icons/react';
import {ArtImage} from './ArtImage';
export const MILITARY_ART='/assets/military/v1';
export function UnitArtwork({kind,className=''}:{kind:string;className?:string}){
 return <ArtImage className={`military-unit-art ${className}`} src={`${MILITARY_ART}/units/${kind}.webp`} width={512} height={512} alt="" aria-hidden="true" loading="lazy" fallback={<Shield size={40} weight="duotone"/>}/>;
}
export function UnitPortrait({kind}:{kind:string}){return <span className="pi-unit-portrait" aria-hidden="true"><UnitArtwork key={kind} kind={kind}/></span>}
export type CaptainRole='navigator'|'gunner'|'quartermaster';
export function CaptainPortrait({role}:{role:CaptainRole}){return <ArtImage className="military-captain-portrait" src={`${MILITARY_ART}/art/${role}.png`} width={1254} height={1254} alt="" aria-hidden="true" loading="lazy" fallback={<Anchor size={32}/>}/>}
