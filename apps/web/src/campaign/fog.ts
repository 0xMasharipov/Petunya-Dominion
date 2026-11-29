import type {PlayerView} from '../../../../packages/simulation/src/types.ts';
import {MAP_WIDTH,MAP_HEIGHT} from '../../../../packages/content/src/maps.ts';
export const FOG_WIDTH=MAP_WIDTH/8,FOG_HEIGHT=MAP_HEIGHT/8;
export class FogMemory {
 readonly explored=new Uint8Array(FOG_WIDTH*FOG_HEIGHT);readonly mask=new Uint8Array(FOG_WIDTH*FOG_HEIGHT);private savedAt=0;
 constructor(private key:string){try{const value=localStorage.getItem('petunya-fog-'+key);if(value?.length===this.explored.length)for(let i=0;i<value.length;i++)this.explored[i]=value[i]==='1'?1:0}catch{}}
 update(view:PlayerView){
  for(let i=0;i<this.mask.length;i++)this.mask[i]=this.explored[i]?86:0;
  for(const source of view.vision??view.units.filter(u=>u.nationId===view.nation.id).map(u=>({...u,r:65}))){
   for(let y=Math.max(0,Math.floor((source.y-source.r)/8));y<=Math.min(FOG_HEIGHT-1,Math.ceil((source.y+source.r)/8));y++)for(let x=Math.max(0,Math.floor((source.x-source.r)/8));x<=Math.min(FOG_WIDTH-1,Math.ceil((source.x+source.r)/8));x++){
    if((x*8+4-source.x)**2+(y*8+4-source.y)**2<=source.r**2){const i=y*FOG_WIDTH+x;this.mask[i]=255;this.explored[i]=1}
   }
  }
  if(Date.now()-this.savedAt>10000)this.save();
 }
 save(){this.savedAt=Date.now();try{localStorage.setItem('petunya-fog-'+this.key,Array.from(this.explored,v=>v?'1':'0').join(''))}catch{}}
 at(x:number,y:number){return this.mask[Math.min(FOG_HEIGHT-1,Math.max(0,Math.floor(y/8)))*FOG_WIDTH+Math.min(FOG_WIDTH-1,Math.max(0,Math.floor(x/8)))];}
}
const memories=new Map<string,FogMemory>();
export function fogFor(view:PlayerView){const key=view.id+':'+view.seatId;let fog=memories.get(key);if(!fog){if(memories.size>=8)memories.delete(memories.keys().next().value!);fog=new FogMemory(key);memories.set(key,fog)}fog.update(view);return fog}
