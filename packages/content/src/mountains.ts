import {MAPS,isLand,islandAt,type MapId,type Point} from './maps.ts';
export interface Mountain extends Point {id:string;island:number;radius:number;height:number;phase:number}
export const MOUNTAIN_CLEARANCE=8;
const cache=new Map<MapId,Mountain[]>();
/** Exactly one summit per island on the current charts. Retired chart terrain is unchanged. */
export function mountains(map:MapId):Mountain[]{
 const cached=cache.get(map);if(cached)return cached;const shapes=MAPS[map].islands;
 const result=(shapes??[]).map((p,island)=>{const radius=Math.min(34,Math.min(p.rx,p.ry)*.18);return {id:`${map}-mountain-${island}`,island,x:p.x,y:p.y,radius,height:radius*1.45,phase:(p.phase??island)+.8}});cache.set(map,result);return result;
}
export function mountainAt(map:MapId,p:Point,clearance=0){return mountains(map).find(m=>Math.hypot(m.x-p.x,m.y-p.y)<m.radius+clearance)}
/** The entire footprint must clear the rocky mass and its eight-tile safety margin. */
export function mountainFootprintBlocked(map:MapId,p:Point,width:number,depth:number){return mountains(map).some(m=>Math.hypot(Math.max(p.x-m.x,0,m.x-p.x-width),Math.max(p.y-m.y,0,m.y-p.y-depth))<m.radius+MOUNTAIN_CLEARANCE)}
export function mountainRelief(map:MapId,x:number,y:number){
 const m=mountainAt(map,{x,y});if(!m)return 0;const dx=x-m.x,dy=y-m.y,r=Math.hypot(dx,dy)/m.radius,a=Math.atan2(dy,dx);
 return m.height*Math.pow(Math.max(0,1-r),1.15)*(1+.32*Math.sin(a*5+m.phase)*Math.sin(Math.PI*r)+.045*Math.sin(dx*.55)*Math.cos(dy*.61)*Math.sin(Math.PI*r));
}
/** Five marked mining aprons surround the same mountain, outside its protected perimeter. */
export function mountainDeposits(map:MapId){return mountains(map).flatMap(m=>['stone','coal','iron','gold','gems'].map((kind,i)=>{
 const angle=m.phase+i*Math.PI*2/5,radius=m.radius+MOUNTAIN_CLEARANCE+13;
 const p={kind,x:Math.round(m.x+Math.cos(angle)*radius),y:Math.round(m.y+Math.sin(angle)*radius),radius:10};
 if(!isLand(map,p.x,p.y)||islandAt(map,p.x,p.y)!==m.island)throw new Error('Mountain mining apron must stay on its island');return p;
}))}
