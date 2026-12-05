import {extraModelPath} from './extraAssets.ts';
import registry from './assets/dominion-models.json' with {type:'json'};
export const dominionModelPath=(id:string)=>`/assets/dominion-models/v2/${id}.glb`;
export function dominionBuildingAsset(kind:string,level=1,residenceClass=0,variation=0){
 if(kind==='residence'){
  const tier=Math.min(3,Math.max(level,residenceClass+1)),options=(registry.residences as Record<string,string[]>)[tier],id=options[Math.abs(variation)%options.length];
  return {id,path:dominionModelPath(id),fitScale:tier===1?.94:tier===2?1:1.02};
 }
 const choices=(registry.buildings as Record<string,Record<string,string>>)[kind],id=choices?.[String(level)]??choices?.default;
 return id?{id,path:id==='working-harbor'?extraModelPath(level===3?'brickworks-port':level===1?'storage-shack':'harbor-warehouse'):dominionModelPath(id),fitScale:1}:null;
}
export const hasDominionBuilding=(kind:string,level=1,residenceClass=0)=>kind==='bazaar_square'||kind==='government_agency'||!!dominionBuildingAsset(kind,level,residenceClass);
export const dominionBazaarStalls=registry.bazaarStalls;
export const dominionLampPath=dominionModelPath(registry.roadLamp);
