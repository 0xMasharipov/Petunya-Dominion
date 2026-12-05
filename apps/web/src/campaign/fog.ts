import type {PlayerView} from '../../../../packages/simulation/src/types.ts';
import {mapWidth,mapHeight,CLASSIC_MAP_WIDTH,CLASSIC_MAP_HEIGHT,type MapId} from '../../../../packages/content/src/maps.ts';
/** Columns and rows of the fog mask of a chart: one cell for every eight tiles. */
export function fogGrid(map?:MapId){return {columns:(map?mapWidth(map):CLASSIC_MAP_WIDTH)/8,rows:(map?mapHeight(map):CLASSIC_MAP_HEIGHT)/8}}
export class FogMemory {
 readonly columns:number;readonly rows:number;readonly explored:Uint8Array;readonly mask:Uint8Array;private savedAt=0;
 constructor(private key:string,map?:MapId){const grid=fogGrid(map);this.columns=grid.columns;this.rows=grid.rows;this.explored=new Uint8Array(grid.columns*grid.rows);this.mask=new Uint8Array(grid.columns*grid.rows);try{const value=localStorage.getItem('petunya-fog-'+key);if(value?.length===this.explored.length)for(let i=0;i<value.length;i++)this.explored[i]=value[i]==='1'?1:0}catch{}}
 update(view:PlayerView){
  for(let i=0;i<this.mask.length;i++)this.mask[i]=this.explored[i]?86:0;
  for(const source of view.vision??view.units.filter(u=>u.nationId===view.nation.id).map(u=>({...u,r:65}))){
   for(let y=Math.max(0,Math.floor((source.y-source.r)/8));y<=Math.min(this.rows-1,Math.ceil((source.y+source.r)/8));y++)for(let x=Math.max(0,Math.floor((source.x-source.r)/8));x<=Math.min(this.columns-1,Math.ceil((source.x+source.r)/8));x++){
    if((x*8+4-source.x)**2+(y*8+4-source.y)**2<=source.r**2){const i=y*this.columns+x;this.mask[i]=255;this.explored[i]=1}
   }
  }
  if(Date.now()-this.savedAt>10000)this.save();
 }
 save(){this.savedAt=Date.now();try{localStorage.setItem('petunya-fog-'+this.key,Array.from(this.explored,v=>v?'1':'0').join(''))}catch{}}
 at(x:number,y:number){return this.mask[Math.min(this.rows-1,Math.max(0,Math.floor(y/8)))*this.columns+Math.min(this.columns-1,Math.max(0,Math.floor(x/8)))];}
}
const memories=new Map<string,FogMemory>();
export function fogFor(view:PlayerView){const key=view.id+':'+view.seatId;let fog=memories.get(key);if(!fog){if(memories.size>=8)memories.delete(memories.keys().next().value!);fog=new FogMemory(key,view.config.map);memories.set(key,fog)}fog.update(view);return fog}
