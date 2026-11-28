import {CAPACITY,SCALE} from '../../content/src/index.ts';
import type {NationState} from './types.ts';
export function residenceCapacity(home:{residenceClass:number;level:number}) {return Math.floor(CAPACITY[home.residenceClass]*(100+35*(home.level-1))/100)}
export function satisfactionScore(food:boolean,services:number,requiredServices:number,goods:number,requiredGoods:number,tax:NationState['tax']) {
 const policy={low:8,balanced:0,high:-15,emergency:-30}[tax];
 return Math.max(0,Math.min(100,Math.round((food?40:0)+35*(requiredServices?services/requiredServices:1)+25*(requiredGoods?goods/requiredGoods:1)+policy)));
}
export function residenceTaxPerMinute(residents:number,residenceClass:number,satisfaction:number,tax:NationState['tax'],faction:string) {
 return Math.floor(residents*SCALE*({low:1,balanced:2,high:3,emergency:4}[tax])*[100,135,175,225][residenceClass]*satisfaction*(faction==='aurelian'?110:100)/1_000_000);
}
