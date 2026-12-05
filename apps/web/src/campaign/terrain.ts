import {mountainRelief,mountainAt,plateauGrade,plateauAt,MOUNTAIN_FOOTHILLS,MOUNTAIN_RELIEF_SCALE} from '../../../../packages/content/src/mountains.ts';
import {MAPS,mapWidth,mapHeight,islandAt,pirateIsland,PIRATE_ISLAND_ID,isLand,layoutHarborPoint,settlementAnchor,type MapId} from '../../../../packages/content/src/maps.ts';
export const TERRAIN_REVISION='dominion-seasons-r2';
export const TERRAIN_STEP=4;
/** Columns and rows of the coarse terrain grid of a chart. */
export function terrainGrid(map:MapId){return {columns:mapWidth(map)/TERRAIN_STEP+1,rows:mapHeight(map)/TERRAIN_STEP+1}}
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
// A wide chart wears the colours of the classic chart it was drawn from.
const classicCharts=Object.keys(MAPS).filter(id=>!MAPS[id as MapId].wide);
const palettes=Object.fromEntries(Object.keys(MAPS).map(id=>[id,basePalettes[id as keyof typeof basePalettes]??Object.values(basePalettes)[classicCharts.indexOf(id.replace(/_wide$/,''))%3]])) as Record<MapId,typeof basePalettes.emerald_reach>;
const mix=(a:readonly number[],b:readonly number[],t:number):RGB=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
/** Ground level of the pirate shoal: all of it lies under the sea surface (-0.55), and the supplied fortress model stands on it as the only visible land. Rules still treat the whole shoal as land. */
export const PIRATE_SHOAL_BED=-1.05,PIRATE_SHOAL_CORE=-.75;
/** The shoal's core, in tiles from its centre, is the only part meshed as ground. It is hidden beneath the fortress rock. */
export const PIRATE_SHOAL_RADIUS=5;
/** Land as it is drawn: everything the rules call land except the submerged part of the pirate shoal. */
export function dryLand(map:MapId,x:number,y:number){const island=islandAt(map,x,y);if(island!==PIRATE_ISLAND_ID)return island>=0;const camp=pirateIsland(map);return Math.hypot(x-camp.x,y-camp.y)<PIRATE_SHOAL_RADIUS}
/** Deterministic visual relief. Land, deposits and shipping lanes remain authoritative in maps.ts. */
export class TerrainProfile {
 readonly columns:number;readonly rows:number;readonly shore:Float32Array;readonly elevations:Float32Array;private readonly base:Float32Array;readonly moisture:Float32Array;
 readonly centers:{x:number;y:number}[];readonly seed:number;private shelves=new Map<string,number>();
 constructor(readonly map:MapId){
  const grid=terrainGrid(map);this.columns=grid.columns;this.rows=grid.rows;this.shore=new Float32Array(grid.columns*grid.rows);this.elevations=new Float32Array(this.shore.length);this.base=new Float32Array(this.shore.length);this.moisture=new Float32Array(this.shore.length);
  this.seed=Array.from(map).reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0),1937)>>>0;
  this.centers=MAPS[map].spawns.map(p=>settlementAnchor(map,layoutHarborPoint(map,p)));
  const land=new Uint8Array(this.shore.length),w=this.columns,h=this.rows;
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
   this.base[i]=Math.min(23,height);
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(land[i])this.elevations[i]=this.graded(x*TERRAIN_STEP,y*TERRAIN_STEP,this.base[i])}
 }
 private sample(data:Float32Array,x:number,y:number){const w=this.columns,fx=Math.max(0,Math.min(w-1,x/TERRAIN_STEP)),fy=Math.max(0,Math.min(this.rows-1,y/TERRAIN_STEP)),ix=Math.min(w-2,Math.floor(fx)),iy=Math.min(this.rows-2,Math.floor(fy)),tx=fx-ix,ty=fy-iy,a=iy*w+ix;return (data[a]*(1-tx)+data[a+1]*tx)*(1-ty)+(data[a+w]*(1-tx)+data[a+w+1]*tx)*ty}
 /** Rolling ground plus mountain relief, levelled where a plateau shelf and its ramp are cut into the mountain. */
 private graded(x:number,y:number,ground:number){
  const natural=ground+mountainRelief(this.map,x,y),grade=plateauGrade(this.map,x,y);if(!grade)return natural;
  let shelf=this.shelves.get(grade.plateau.id);if(shelf===undefined){shelf=this.sample(this.base,grade.plateau.x,grade.plateau.y)+grade.plateau.rise;this.shelves.set(grade.plateau.id,shelf)}
  // The ramp falls from the shelf to the rolling ground at its foot.
  return natural+(ground+(shelf-ground)*grade.level-natural)*grade.weight;
 }
 distance(x:number,y:number){return this.sample(this.shore,x,y)}
 /** Beach colour of this chart, shared by sea coasts and lake shores. */
 get sand():RGB{return palettes[this.map].sand as unknown as RGB}
 /** Rolling ground is interpolated from the coarse grid; mountain relief is evaluated exactly, so finer mountain meshes gain real detail. */
 height(x:number,y:number){
  // The pirate island is a shoal: the sea covers it, so the fortress's jetties and boats lie on open water.
  if(islandAt(this.map,x,y)===PIRATE_ISLAND_ID){const camp=pirateIsland(this.map);return PIRATE_SHOAL_BED+(PIRATE_SHOAL_CORE-PIRATE_SHOAL_BED)*(1-smooth(4,10,Math.hypot(x-camp.x,y-camp.y)))}
  return isLand(this.map,x,y)?Math.max(.08,this.graded(x,y,this.sample(this.base,x,y))):0;
 }
 /** How much of the ground here is beach sand rather than soil, from 0 to 1. */
 sandiness(x:number,y:number){if(mountainAt(this.map,{x,y},MOUNTAIN_FOOTHILLS))return 0;return 1-smooth(2,17+this.wetness(x,y)*8,this.distance(x,y))}
 slope(x:number,y:number){return Math.hypot(this.sample(this.elevations,x+2,y)-this.sample(this.elevations,x-2,y),this.sample(this.elevations,x,y+2)-this.sample(this.elevations,x,y-2))/4}
 wetness(x:number,y:number){return this.sample(this.moisture,x,y)}
 colour(x:number,y:number):RGB{
  const d=this.distance(x,y),p=palettes[this.map];
  if(!isLand(this.map,x,y)){const t=smooth(0,65,Math.max(0,-d));return mix([.22,.55,.53],[.055,.23,.31],clamp(-d/60)*.9+t*.1)}
  const h=this.height(x,y),wet=this.wetness(x,y),grass=mix(p.grass,p.forest,smooth(.42,.78,wet)*.65),rock=smooth(.2,.5,this.slope(x,y))*.65+smooth(12,21,h)*.38;
  // Foothills stay grassy; the bare rock and snow of the upper slopes are shaded per pixel from height and steepness.
  const grade=plateauGrade(this.map,x,y),peak=mountainAt(this.map,{x,y},MOUNTAIN_FOOTHILLS),slopes=peak?mix(grass,[.3,.36,.24],smooth(.3,.75,mountainRelief(this.map,x,y)/(peak.height*MOUNTAIN_RELIEF_SCALE))):mix(grass,p.rock,Math.min(.82,rock)),inland=grade?mix(slopes,plateauAt(this.map,{x,y})?mix(grass,[.5,.47,.34],.35):[.52,.47,.36],grade.weight):slopes,color=mix(p.sand,inland,smooth(2,17+wet*8,d)),variation=.94+terrainNoise(x*.09,y*.09,this.seed+170)*.12;
  return color.map(c=>Math.min(1,c*variation)) as unknown as RGB;
 }
}
const cache=new Map<MapId,TerrainProfile>();
export function terrainFor(map:MapId){let terrain=cache.get(map);if(!terrain){terrain=new TerrainProfile(map);cache.set(map,terrain)}return terrain}
