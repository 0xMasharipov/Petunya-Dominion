// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {isLand,type Point} from '../../../../packages/content/src/maps.ts';
import {campaignLakes,lakeAt} from '../../../../packages/content/src/lakes.ts';
import {buildingTransform} from '../../../../packages/simulation/src/planning.ts';
import {isRoad} from '../../../../packages/simulation/src/roads.ts';
import type {BuildingState,PlayerView} from '../../../../packages/simulation/src/types.ts';
import type {VillagerRoute} from './people.ts';
/** Prefer a real town errand; otherwise find a connected walk beside the celebration. */
export function festivalParadeRoute(view:PlayerView,site:BuildingState,routes:VillagerRoute[]=[]):VillagerRoute{
 const {width,depth}=buildingTransform(site),cx=site.x+width/2,cy=site.y+depth/2;
 const distance=(p:Point)=>Math.hypot(p.x-cx,p.y-cy);
 const nearby=routes.filter(r=>r.points.length>3&&r.points.some(p=>distance(p)<12)).sort((a,b)=>Number(b.destinationId===site.id)-Number(a.destinationId===site.id)||Math.min(...a.points.map(distance))-Math.min(...b.points.map(distance)))[0];
 if(nearby){const nearest=nearby.points.reduce((best,p,i)=>distance(p)<distance(nearby.points[best])?i:best,0),from=Math.max(0,nearest-10),to=Math.min(nearby.points.length,nearest+11);return {id:'parade:'+site.id,points:nearby.points.slice(from,to),variant:0,purpose:'social',pause:10}}
 const blocked=new Set<string>(),roads=new Set<string>(),key=(x:number,y:number)=>`${x},${y}`,lakes=campaignLakes(view.config);
 for(const b of view.buildings.filter(b=>b.health>0)){
  if(isRoad(b.kind)){roads.add(key(b.x,b.y));continue}const d=buildingTransform(b);
  for(let y=b.y;y<b.y+d.depth;y++)for(let x=b.x;x<b.x+d.width;x++){const aisle=b.kind==='bazaar_square'&&!b.construction&&(b.orientation?(x-b.x===Math.floor(d.width/2)-1||x-b.x===Math.floor(d.width/2)):(y-b.y===Math.floor(d.depth/2)-1||y-b.y===Math.floor(d.depth/2)));if(!aisle)blocked.add(key(x,y))}
 }
 const walkable=(p:Point)=>!blocked.has(key(p.x,p.y))&&isLand(view.config.map,p.x+.5,p.y+.5)&&!lakeAt(lakes,{x:p.x+.5,y:p.y+.5},.2)&&Math.hypot(p.x-cx,p.y-cy)<16;
 const starts:Point[]=[];for(let y=site.y-2;y<site.y+depth+2;y++)for(let x=site.x-2;x<site.x+width+2;x++)if(walkable({x,y}))starts.push({x,y});
 starts.sort((a,b)=>Number(roads.has(key(b.x,b.y)))-Number(roads.has(key(a.x,a.y)))||distance(a)-distance(b));const start=starts[0];if(!start)return {id:'parade:'+site.id,points:[],variant:0,pause:10};
 const points=[start],seen=new Set([key(start.x,start.y)]);for(let i=0;i<20;i++){const p=points.at(-1)!,next=[{x:p.x+1,y:p.y},{x:p.x,y:p.y+1},{x:p.x-1,y:p.y},{x:p.x,y:p.y-1}].filter(q=>walkable(q)&&!seen.has(key(q.x,q.y))).sort((a,b)=>Number(roads.has(key(b.x,b.y)))-Number(roads.has(key(a.x,a.y))))[0];if(!next)break;points.push(next);seen.add(key(next.x,next.y))}
 return {id:'parade:'+site.id,points:points.map(p=>({x:p.x+.5,y:p.y+.5})),variant:0,purpose:'social',pause:10};
}
