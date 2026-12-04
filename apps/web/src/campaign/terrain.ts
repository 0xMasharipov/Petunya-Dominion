import {mountainRelief,mountainAt,MOUNTAIN_FOOTHILLS,MOUNTAIN_RELIEF_SCALE} from '../../../../packages/content/src/mountains.ts';
import {MAPS,MAP_WIDTH,MAP_HEIGHT,isLand,layoutHarborPoint,settlementAnchor,type MapId} from '../../../../packages/content/src/maps.ts';
export const TERRAIN_REVISION='dominion-seasons-r2';
export const TERRAIN_STEP=4,TERRAIN_WIDTH=MAP_WIDTH/TERRAIN_STEP+1,TERRAIN_HEIGHT=MAP_HEIGHT/TERRAIN_STEP+1;
export type RGB=readonly [number,number,number];
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
export const smooth=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
function hash(x:number,y:number,seed:number){let n=Math.imul(x,374761393)^Math.imul(y,668265263)^seed;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
export function terrainNoise(x:number,y:number,seed=1937){const ix=Math.floor(x),iy=Math.floor(y),fx=smooth(0,1,x-ix),fy=smooth(0,1,y-iy),a=hash(ix,iy,seed),b=hash(ix+1,iy,seed),c=hash(ix,iy+1,seed),d=hash(ix+1,iy+1,seed);return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy}
function fbm(x:number,y:number,seed:number){return terrainNoise(x,y,seed)*.57+terrainNoise(x*2.03,y*2.03,seed+37)*.28+terrainNoise(x*4.07,y*4.07,seed+83)*.15}
const basePalettes={
 verdant_strait:{sand:[.77,.69,.47],grass:[.43,.56,.30],forest:[.28,.42,.25],rock:[.51,.51,.43]},
 iron_crescent:{sand:[.69,.64,.48],grass:[.43,.49,.31],forest:[.29,.38,.29],rock:[.47,.48,.46]},
 emerald_reach:{sand:[.85,.76,.53],grass:[.40,.57,.33],forest:[.23,.41,.29],rock:[.54,.54,.47]}
};
/** Beach colour of a chart, for anything that has to continue the shore by hand. */
export function sandColour(map:MapId):RGB{return palettes[map].sand as unknown as RGB}
const palettes=Object.fromEntries(Object.keys(MAPS).map((id,i)=>[id,basePalettes[id as keyof typeof basePalettes]??Object.values(basePalettes)[i%3]])) as Record<MapId,typeof basePalettes.emerald_reach>;
const mix=(a:readonly number[],b:readonly number[],t:number):RGB=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
/** Deterministic visual relief. Land, deposits and shipping lanes remain authoritative in maps.ts. */
export class TerrainProfile {
 readonly shore=new Float32Array(TERRAIN_WIDTH*TERRAIN_HEIGHT);readonly elevations=new Float32Array(this.shore.length);private readonly base=new Float32Array(this.shore.length);readonly moisture=new Float32Array(this.shore.length);
 readonly centers:{x:number;y:number}[];readonly seed:number;
 constructor(readonly map:MapId){
  this.seed=Array.from(map).reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0),1937)>>>0;
  this.centers=MAPS[map].spawns.map(p=>settlementAnchor(map,layoutHarborPoint(map,p)));
  const land=new Uint8Array(this.shore.length),w=TERRAIN_WIDTH,h=TERRAIN_HEIGHT;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)land[y*w+x]=isLand(map,x*TERRAIN_STEP,y*TERRAIN_STEP)?1:0;
  this.shore.fill(10000);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if((x>0&&land[i-1]!==land[i])||(x<w-1&&land[i+1]!==land[i])||(y>0&&land[i-w]!==land[i])||(y<h-1&&land[i+w]!==land[i]))this.shore[i]=.5}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(x)this.shore[i]=Math.min(this.shore[i],this.shore[i-1]+1);if(y)this.shore[i]=Math.min(this.shore[i],this.shore[i-w]+1);if(x&&y)this.shore[i]=Math.min(this.shore[i],this.shore[i-w-1]+Math.SQRT2);if(y&&x<w-1)this.shore[i]=Math.min(this.shore[i],this.shore[i-w+1]+Math.SQRT2)}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(x<w-1)this.shore[i]=Math.min(this.shore[i],this.shore[i+1]+1);if(y<h-1)this.shore[i]=Math.min(this.shore[i],this.shore[i+w]+1);if(x<w-1&&y<h-1)this.shore[i]=Math.min(this.shore[i],this.shore[i+w+1]+Math.SQRT2);if(x&&y<h-1)this.shore[i]=Math.min(this.shore[i],this.shore[i+w-1]+Math.SQRT2)}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,px=x*TERRAIN_STEP,py=y*TERRAIN_STEP,d=Math.min(100,this.shore[i]*TERRAIN_STEP);this.shore[i]=d*(land[i]?1:-1);
   this.moisture[i]=fbm(px*.009,py*.009,this.seed+400);
   if(!land[i])continue;
   const broad=fbm(px*.007,py*.007,this.seed),ridge=Math.pow(fbm(px*.014+13,py*.014+17,this.seed+97),2)*2.2,inland=smooth(3,35,d);
   const height=.12+inland*(1.5+broad*7+ridge*(map==='iron_crescent'?13:map==='emerald_reach'?10:7)*smooth(14,65,d));
   this.base[i]=Math.min(23,height);this.elevations[i]=this.base[i]+mountainRelief(map,px,py);
  }
 }
 private sample(data:Float32Array,x:number,y:number){const fx=Math.max(0,Math.min(TERRAIN_WIDTH-1,x/TERRAIN_STEP)),fy=Math.max(0,Math.min(TERRAIN_HEIGHT-1,y/TERRAIN_STEP)),ix=Math.min(TERRAIN_WIDTH-2,Math.floor(fx)),iy=Math.min(TERRAIN_HEIGHT-2,Math.floor(fy)),tx=fx-ix,ty=fy-iy,a=iy*TERRAIN_WIDTH+ix;return (data[a]*(1-tx)+data[a+1]*tx)*(1-ty)+(data[a+TERRAIN_WIDTH]*(1-tx)+data[a+TERRAIN_WIDTH+1]*tx)*ty}
 distance(x:number,y:number){return this.sample(this.shore,x,y)}
 /** Beach colour of this chart, shared by sea coasts and lake shores. */
 get sand():RGB{return palettes[this.map].sand as unknown as RGB}
 /** Rolling ground is interpolated from the coarse grid; mountain relief is evaluated exactly, so finer mountain meshes gain real detail. */
 height(x:number,y:number){return isLand(this.map,x,y)?Math.max(.08,this.sample(this.base,x,y)+mountainRelief(this.map,x,y)):0}
 /** How much of the ground here is beach sand rather than soil, from 0 to 1. */
 sandiness(x:number,y:number){if(mountainAt(this.map,{x,y},MOUNTAIN_FOOTHILLS))return 0;return 1-smooth(2,17+this.wetness(x,y)*8,this.distance(x,y))}
 slope(x:number,y:number){return Math.hypot(this.sample(this.elevations,x+2,y)-this.sample(this.elevations,x-2,y),this.sample(this.elevations,x,y+2)-this.sample(this.elevations,x,y-2))/4}
 wetness(x:number,y:number){return this.sample(this.moisture,x,y)}
 colour(x:number,y:number):RGB{
  const d=this.distance(x,y),p=palettes[this.map];
  if(!isLand(this.map,x,y)){const t=smooth(0,65,Math.max(0,-d));return mix([.22,.55,.53],[.055,.23,.31],clamp(-d/60)*.9+t*.1)}
  const h=this.height(x,y),wet=this.wetness(x,y),grass=mix(p.grass,p.forest,smooth(.42,.78,wet)*.65),rock=smooth(.2,.5,this.slope(x,y))*.65+smooth(12,21,h)*.38;
  // Foothills stay grassy; the bare rock and snow of the upper slopes are shaded per pixel from height and steepness.
  const peak=mountainAt(this.map,{x,y},MOUNTAIN_FOOTHILLS),inland=peak?mix(grass,[.3,.36,.24],smooth(.3,.75,mountainRelief(this.map,x,y)/(peak.height*MOUNTAIN_RELIEF_SCALE))):mix(grass,p.rock,Math.min(.82,rock)),color=mix(p.sand,inland,smooth(2,17+wet*8,d)),variation=.94+terrainNoise(x*.09,y*.09,this.seed+170)*.12;
  return color.map(c=>Math.min(1,c*variation)) as unknown as RGB;
 }
}
const cache=new Map<MapId,TerrainProfile>();
export function terrainFor(map:MapId){let terrain=cache.get(map);if(!terrain){terrain=new TerrainProfile(map);cache.set(map,terrain)}return terrain}
