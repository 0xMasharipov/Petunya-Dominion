import {useState} from 'react';
import {Package,Bank,Storefront,ShoppingBag,House,Anchor,Buildings} from '@phosphor-icons/react';
import type {Good} from '../../../../packages/content/src/index.ts';

export function CommodityIcon({good,className=''}:{good:Good;className?:string}) {
 const [failed,setFailed]=useState(false);
 return <span className={`mp-commodity-icon ${className}`} aria-hidden="true">{failed?<Package weight="duotone"/>:<img src={`/assets/campaign/goods/${good}.png`} alt="" width={48} height={48} decoding="async" loading="lazy" onError={()=>setFailed(true)}/>}</span>;
}
export function BuildingGlyph({kind,size=30}:{kind:string;size?:number}) {
 const Icon=kind==='town_hall'?Bank:kind==='general_store'?ShoppingBag:kind==='marketplace'?Storefront:kind==='residence'?House:kind==='trading_harbor'?Anchor:Buildings;
 return <Icon size={size} weight="duotone" aria-hidden="true"/>;
}
