import {MAPS,isLand,islandAt,type MapId,type Point} from './maps.ts';
export interface Mountain extends Point {id:string;island:number;radius:number;height:number;phase:number}
export const MOUNTAIN_CLEARANCE=8;
/** Foothills are drawn this far beyond the rocky core, inside the strip where nothing may be built. */
export const MOUNTAIN_FOOTHILLS=MOUNTAIN_CLEARANCE-1;
/** Drawn summits reach this share of the nominal height, so slopes stay walkable to the eye. */
export const MOUNTAIN_RELIEF_SCALE=.6;
const cache=new Map<MapId,Mountain[]>();
/** Exactly one summit per island on the current charts. Retired chart terrain is unchanged. */
export function mountains(map:MapId):Mountain[]{
 const cached=cache.get(map);if(cached)return cached;const shapes=MAPS[map].islands;
 const result=(shapes??[]).map((p,island)=>{const radius=Math.min(34,Math.min(p.rx,p.ry)*.18);return {id:`${map}-mountain-${island}`,island,x:p.x,y:p.y,radius,height:radius*1.45,phase:(p.phase??island)+.8}});cache.set(map,result);return result;
}
export function mountainAt(map:MapId,p:Point,clearance=0){return mountains(map).find(m=>Math.hypot(m.x-p.x,m.y-p.y)<m.radius+clearance)}
/** The entire footprint must clear the rocky mass and its eight-tile safety margin. */
export function mountainFootprintBlocked(map:MapId,p:Point,width:number,depth:number){return mountains(map).some(m=>Math.hypot(Math.max(p.x-m.x,0,m.x-p.x-width),Math.max(p.y-m.y,0,m.y-p.y-depth))<m.radius+MOUNTAIN_CLEARANCE)}
function reliefHash(x:number,y:number,seed:number){let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
function reliefNoise(x:number,y:number,seed:number){const ix=Math.floor(x),iy=Math.floor(y),tx=x-ix,ty=y-iy,sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty),a=reliefHash(ix,iy,seed),b=reliefHash(ix+1,iy,seed),c=reliefHash(ix,iy+1,seed),d=reliefHash(ix+1,iy+1,seed);return (a+(b-a)*sx)*(1-sy)+(c+(d-c)*sx)*sy}
/** Ridged noise: sharp crests where the underlying noise crosses its midline, like eroded spurs. */
function ridged(x:number,y:number,seed:number){let total=0,amplitude=.5,frequency=1,weight=1;for(let octave=0;octave<4;octave++){let v=1-Math.abs(reliefNoise(x*frequency,y*frequency,seed+octave*19)*2-1);v*=v*weight;weight=Math.min(1,v*1.6);total+=v*amplitude;frequency*=2.07;amplitude*=.5}return total}
/**
 * Visual relief only. A massif with an off-centre summit, two lower shoulders, radiating spurs and eroded gullies.
 * It is exactly zero where the foothills end, inside the protected perimeter, so buildable terrain and every placement rule are unaffected.
 */
export function mountainRelief(map:MapId,x:number,y:number){
 const m=mountainAt(map,{x,y},MOUNTAIN_FOOTHILLS);if(!m)return 0;const seed=Math.round(m.phase*977)+m.island*131,dx=x-m.x,dy=y-m.y,bearing=Math.atan2(dy,dx);
 // The foot of the massif wanders in and out instead of tracing a circle, but never leaves the protected perimeter.
 const r=Math.hypot(dx,dy)/((m.radius+MOUNTAIN_FOOTHILLS)*(.74+.26*reliefNoise(Math.cos(bearing)*1.9+7,Math.sin(bearing)*1.9+7,seed+3)));if(r>=1)return 0;
 // Bend the sampling position so that ridges wander instead of radiating like spokes.
 const warp=m.radius*.16,wx=x+(reliefNoise(x*.045,y*.045,seed+5)-.5)*warp*2,wy=y+(reliefNoise(x*.045+31,y*.045+17,seed+9)-.5)*warp*2;
 // The skirt rises gently from the plain and steepens towards the core.
 const skirt=Math.pow(1-r,1.25),edge=Math.min(1,(1-r)*3);
 let body=0;
 // The summit and its shoulders stand along one ridge line; the highest cone wins at each point, which leaves saddles between them.
 const axisX=Math.cos(m.phase),axisY=Math.sin(m.phase);
 // along the ridge, across it, height, reach
 for(const [along,across,height,reach] of [[.03,.05,1,.92],[-.5,-.1,.74,.7],[.52,.14,.62,.66],[.1,-.55,.5,.5]]){const px=m.x+(axisX*along-axisY*across)*m.radius,py=m.y+(axisY*along+axisX*across)*m.radius,d=Math.hypot(wx-px,wy-py)/(m.radius*reach);if(d<1)body=Math.max(body,height*(1-d*d)*(1-d*d)*(.55+.45*(1-d)))}
 const spurs=ridged(wx/m.radius*2.6+seed*.01,wy/m.radius*2.6,seed),crags=ridged(wx/m.radius*7.3,wy/m.radius*7.3,seed+71);
 // Spurs dominate the middle slopes, fine crags roughen everything above the foothills, and gullies cut between the spurs.
 const relief=skirt*.3+body*.52+spurs*skirt*.56*(1-body*.3)+crags*.1*Math.min(1,skirt*2.6)-(1-spurs)*skirt*(1-skirt)*.24;
 // A broad massif rather than a needle: the same footprint carries about three fifths of the old height.
 return Math.max(0,m.height*MOUNTAIN_RELIEF_SCALE*relief*edge);
}
/** Five marked mining aprons surround the same mountain, outside its protected perimeter. A campaign seed turns the ring and reorders the ores. */
export function mountainDeposits(map:MapId,seed=0){return mountains(map).flatMap(m=>{
 const base=['stone','coal','iron','gold','gems'],radius=m.radius+MOUNTAIN_CLEARANCE+13;
 const ring=(turn:number,kinds:string[])=>kinds.map((kind,i)=>{const angle=m.phase+turn+i*Math.PI*2/5;return {kind,x:Math.round(m.x+Math.cos(angle)*radius),y:Math.round(m.y+Math.sin(angle)*radius),radius:10}});
 const valid=(sites:{x:number;y:number}[])=>sites.every(p=>isLand(map,p.x,p.y)&&islandAt(map,p.x,p.y)===m.island);
 if(seed){let n=(Math.imul(seed|0,0x9e3779b1)^Math.imul(m.island+7,0x85ebca6b)^Array.from(map).reduce((v,c)=>Math.imul(v,31)+c.charCodeAt(0),17))>>>0;const random=()=>{n=(n+0x6d2b79f5)>>>0;let t=Math.imul(n^(n>>>15),1|n);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296};
  const kinds=[...base];for(let i=kinds.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[kinds[i],kinds[j]]=[kinds[j],kinds[i]]}
  for(let attempt=0;attempt<8;attempt++){const sites=ring(random()*Math.PI*2,kinds);if(valid(sites))return sites}
  const fallback=ring(0,kinds);if(valid(fallback))return fallback}
 const sites=ring(0,base);if(!valid(sites))throw new Error('Mountain mining apron must stay on its island');return sites;
})}
