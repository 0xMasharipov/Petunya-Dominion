import {FLAG_PATTERNS,FLAG_EMBLEMS,defaultHeraldry,type Heraldry} from '../../../../packages/content/src/heraldry.ts';
import type {Locale} from '../../../../packages/content/src/index.ts';
import {FlagPreview} from './FlagEditor';
import {profileSchema} from '../../../../packages/protocol/src/index.ts';
export interface PlayerProfile {name:string;color:string;heraldry:Heraldry}
export function savedProfile():PlayerProfile {
 try{const result=profileSchema.safeParse(JSON.parse(localStorage.getItem('petunya-player')??'null'));if(result.success)return {...result.data,heraldry:result.data.heraldry??defaultHeraldry(result.data.color)}}catch{}
 return {name:'Petunya',color:'#547b55',heraldry:defaultHeraldry('#547b55')};
}
export function PlayerSetup({value,onChange,locale}:{value:PlayerProfile;onChange:(p:PlayerProfile)=>void;locale:Locale}){
 const en=locale==='en',flag=value.heraldry,update=(patch:Partial<Heraldry>)=>{const next={...flag,...patch};onChange({...value,color:next.primary,heraldry:next})};
 return <fieldset className="pd-player-setup"><legend>{en?'Your nation':'Ulusunuz'}</legend><div className="pd-player-preview"><FlagPreview flag={flag}/><span>{en?'Your colours will fly over your city and fleet.':'Renkleriniz şehrinizde ve filonuzda dalgalanacak.'}</span></div>
  <label>{en?'Nation name':'Ulus adı'}<input value={value.name} required maxLength={32} onChange={e=>onChange({...value,name:e.target.value})}/></label>
  <div className="pd-profile-colours">{(['primary','secondary','accent'] as const).map((key,i)=><label key={key}>{(en?['Nation colour','Secondary colour','Emblem colour']:['Ulus rengi','İkinci renk','Amblem rengi'])[i]}<input type="color" value={flag[key]} onChange={e=>update({[key]:e.target.value})}/></label>)}</div>
  <div className="mp-columns"><label>{en?'Flag pattern':'Bayrak deseni'}<select aria-label={en?'Flag pattern':'Bayrak deseni'} value={flag.pattern} onChange={e=>update({pattern:e.target.value as Heraldry['pattern']})}>{FLAG_PATTERNS.map(p=><option key={p} value={p}>{p.replaceAll('_',' ')}</option>)}</select></label><label>{en?'Flag emblem':'Bayrak amblemi'}<select aria-label={en?'Flag emblem':'Bayrak amblemi'} value={flag.emblem} onChange={e=>update({emblem:e.target.value as Heraldry['emblem']})}>{FLAG_EMBLEMS.map(p=><option key={p} value={p}>{p.replaceAll('_',' ')}</option>)}</select></label></div>
 </fieldset>;
}
