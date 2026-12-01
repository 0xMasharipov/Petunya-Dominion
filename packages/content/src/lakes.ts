import {MAPS,islandAt,deposits,resourceIslands,layoutHarborPoint,type MapId,type Point} from './maps.ts';
import {mountains,MOUNTAIN_CLEARANCE} from './mountains.ts';
export interface Lake extends Point {id:string;island:number;radius:number;phase:number}
/** Campaigns created under earlier rules keep their dry land, so nothing already built ends up under water. */
export const LAKE_RULES_VERSION=5;
/** Nothing is built on the water or on the strip of beach around it. */
export const LAKE_SHORE=2;
/** Lakes keep this far from every coast, which leaves the port district and any town founded behind it untouched. */
const COAST_MARGIN=64;
function generator(map:MapId,seed:number,salt:number){let n=(Math.imul(seed|0,0x9e3779b1)^Math.imul(salt,0x85ebca6b)^Array.from(map).reduce((v,c)=>Math.imul(v,31)+c.charCodeAt(0),23))>>>0;return()=>{n=(n+0x6d2b79f5)>>>0;let t=Math.imul(n^(n>>>15),1|n);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}}
/** The shoreline wanders around a circle: a broad bay, a narrower one and small inlets, different for every lake. */
export function lakeOutline(lake:Lake,bearing:number){return lake.radius*(1+.2*Math.sin(bearing*2+lake.phase)+.11*Math.sin(bearing*3+lake.phase*1.7)+.05*Math.sin(bearing*5-lake.phase*2.3))}
/** 0 at the middle of the lake, 1 on its waterline, larger on the land around it. */
export function lakeEdge(lake:Lake,x:number,y:number){const dx=x-lake.x,dy=y-lake.y;return Math.hypot(dx,dy)/lakeOutline(lake,Math.atan2(dy,dx))}
/** Distance in tiles from the waterline: negative over water. */
export function lakeDistance(lake:Lake,x:number,y:number){const dx=x-lake.x,dy=y-lake.y;return Math.hypot(dx,dy)-lakeOutline(lake,Math.atan2(dy,dx))}
const cache=new Map<string,Lake[]>();
/**
 * Freshwater lakes of one campaign. The seed places them, so every game has different country;
 * they always lie well inland, clear of the mountain and its mines, of every marked deposit and of the harbours.
 */
export function lakes(map:MapId,seed:number):Lake[]{
 const key=`${map}:${seed}`,cached=cache.get(key);if(cached)return cached;
 const shapes=MAPS[map].islands,result:Lake[]=[];
 if(shapes){
  const remote=new Set(resourceIslands(map,seed).map(p=>p.id)),marked=deposits(map,seed),ports=MAPS[map].spawns.map(p=>layoutHarborPoint(map,p)),peaks=mountains(map);
  for(const [island,shape]of shapes.entries()){
   if(remote.has(island))continue;const random=generator(map,seed,island+1),peak=peaks.find(m=>m.island===island),wanted=Math.min(shape.rx,shape.ry)>=230?2:1;
   let placed=0;
   for(let attempt=0;attempt<400&&placed<wanted;attempt++){
    const radius=11+random()*8,bearing=random()*Math.PI*2,reach=random(),inner=(peak?peak.radius+MOUNTAIN_CLEARANCE+24:20)+radius*1.4,outer=Math.max(shape.rx,shape.ry);
    const distance=inner+reach*(outer-inner),lake:Lake={id:`${map}-lake-${island}-${placed}`,island,x:Math.round(shape.x+Math.cos(bearing)*distance),y:Math.round(shape.y+Math.sin(bearing)*distance),radius,phase:random()*Math.PI*2};
    const inland=(margin:number)=>{for(let i=0;i<20;i++){const a=i*Math.PI/10;if(islandAt(map,lake.x+Math.cos(a)*margin,lake.y+Math.sin(a)*margin)!==island)return false}return true};
    if(islandAt(map,lake.x,lake.y)!==island||!inland(radius*1.4+COAST_MARGIN)||!inland(radius+COAST_MARGIN*.5))continue;
    if(peak&&Math.hypot(peak.x-lake.x,peak.y-lake.y)<inner)continue;
    if(marked.some(d=>Math.hypot(d.x-lake.x,d.y-lake.y)<d.radius+radius*1.4+5)||ports.some(p=>Math.hypot(p.x-lake.x,p.y-lake.y)<70)||result.some(other=>Math.hypot(other.x-lake.x,other.y-lake.y)<other.radius+radius+50))continue;
    result.push(lake);placed++;
   }
  }
 }
 if(cache.size>=64)cache.clear();cache.set(key,result);return result;
}
/** The lakes that apply to a campaign: none for campaigns that began before lakes were charted. */
export function campaignLakes(config:{map:MapId;seed:number;rulesVersion:number}):Lake[]{return config.rulesVersion>=LAKE_RULES_VERSION?lakes(config.map,config.seed):[]}
export function lakeAt(all:Lake[],p:Point,margin=0){return all.find(lake=>Math.hypot(lake.x-p.x,lake.y-p.y)<lake.radius*1.4+margin&&lakeDistance(lake,p.x,p.y)<margin)}
/** True when any part of the footprint would stand in the water or on the beach around it. */
export function lakeFootprintBlocked(all:Lake[],p:Point,width:number,depth:number){
 for(const lake of all){
  if(Math.hypot(Math.max(p.x-lake.x,0,lake.x-p.x-width),Math.max(p.y-lake.y,0,lake.y-p.y-depth))>=lake.radius*1.4+LAKE_SHORE)continue;
  // The lake's middle may lie inside a large footprint whose corners are all dry.
  if(lake.x>=p.x&&lake.x<=p.x+width&&lake.y>=p.y&&lake.y<=p.y+depth)return true;
  for(let y=0;y<=depth;y++)for(let x=0;x<=width;x++)if(lakeDistance(lake,p.x+x,p.y+y)<LAKE_SHORE)return true;
 }
 return false;
}
