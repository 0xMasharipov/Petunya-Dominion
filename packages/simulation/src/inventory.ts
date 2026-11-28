import {GOODS,SCALE,type Good,type Goods} from '../../content/src/index.ts';
import type {Inventory} from './types.ts';
export function stock():Record<Good,number> {return Object.fromEntries(GOODS.map(g=>[g,0])) as Record<Good,number>}
export function inventory(capacity=4000):Inventory {return {available:stock(),reserved:stock(),inbound:stock(),outbound:stock(),collateral:stock(),capacity:capacity*SCALE}}
export function fixed(goods:Goods):Goods {return Object.fromEntries(Object.entries(goods).filter(([g])=>GOODS.includes(g as Good)).map(([g,n])=>[g,n*SCALE]))}
export function total(goods:Goods) {return Object.values(goods).reduce((a,n)=>a+(n??0),0)}
export function holds(stock:Goods,goods:Goods) {return Object.entries(goods).every(([g,n])=>(stock[g as Good]??0)>=(n??0))}
export function add(stock:Goods,goods:Goods,sign=1) {for(const [g,n] of Object.entries(goods))stock[g as Good]=(stock[g as Good]??0)+n*sign}
export function space(i:Inventory) {return i.capacity-total(i.available)-total(i.reserved)-total(i.collateral)-total(i.inbound)}
export function reserve(i:Inventory,goods:Goods) {if(!holds(i.available,goods))throw new Error('error.stock');add(i.available,goods,-1);add(i.reserved,goods)}
export function release(i:Inventory,goods:Goods) {add(i.reserved,goods,-1);add(i.available,goods)}
export function assertInventory(i:Inventory) {for(const bucket of [i.available,i.reserved,i.inbound,i.outbound,i.collateral])for(const v of Object.values(bucket))if(!Number.isSafeInteger(v)||v<0)throw new Error('Inventory invariant');if(space(i)<0)throw new Error('Capacity invariant')}
