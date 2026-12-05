import {SuppliedRockBatch} from './suppliedRocks.ts';
import {releaseModel} from './resources.ts';
import {spatialBins} from './spatialRendering.ts';
import {constructionMaterial,surfaceUVs} from './materials.ts';
import {mountains,mountainAt,mountainRelief,plateauGrade,MOUNTAIN_FOOTHILLS} from '../../../../packages/content/src/mountains.ts';
import * as THREE from 'three';
import {isLand,islandAt,PIRATE_ISLAND_ID,deposits,mapWidth,mapHeight,CLASSIC_MAP_WIDTH,CLASSIC_MAP_HEIGHT,type Point} from '../../../../packages/content/src/maps.ts';
import {buildingSize} from '../../../../packages/content/src/index.ts';
import type {BuildingState} from '../../../../packages/simulation/src/types.ts';
import type {Landscape} from './environment.ts';
import {NatureInstances,type NatureKind} from './nature.ts';
import {terrainNoise} from './terrain.ts';
import {lakeOutline} from '../../../../packages/content/src/lakes.ts';
/** Tree heights in tiles. A cottage stands about two tiles tall and a civic hall about four, so a grown tree overtops a house without dwarfing the town. */
export const TREE_HEIGHT={min:2,range:1.4};
interface Prop extends Point{scale:number;turn:number}
/** Supplied Quaternius meshes, instanced by species/material; scenery never changes navigation. */
export class TerrainScenery {
 readonly group=new THREE.Group();private batches:{batch:NatureInstances|SuppliedRockBatch;props:Prop[]}[]=[];private seams:{mesh:THREE.InstancedMesh;props:Prop[]}[]=[];private pose=new THREE.Object3D();private suppliedSeams:{batch:SuppliedRockBatch;props:Prop[]}[]=[];private buildings:BuildingState[]=[];private groundPatches:THREE.Mesh[]=[];
 constructor(private landscape:Landscape,_high=true){
  const bins=new Map<NatureKind,Prop[]>();let seed=482119;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  let trees=0,rocks=0,cover=0;
  const add=(kind:NatureKind,prop:Prop)=>{const list=bins.get(kind)??[];list.push(prop);bins.set(kind,list)};
  // Each species has several source silhouettes; a few autumn crowns break up large woods.
  const silhouettes:Record<string,NatureKind[]>={oak:['oak','oak_2','oak_3'],birch:['birch','birch_2'],pine:['pine','pine_2','pine_3'],palm:['palm','palm_2'],willow:['willow','willow_2']};
  const tree=(species:string):NatureKind=>{const turned=random();if(species==='oak'&&turned<.07)return 'oak_autumn';if(species==='birch'&&turned<.1)return 'birch_autumn';const options=silhouettes[species];return options[Math.floor(random()*options.length)]};
  const town=(x:number,y:number,reach:number)=>landscape.profile.centers.some(p=>Math.hypot(p.x-x,p.y-y)<reach);
  // A wider chart carries proportionally more woodland, rock and ground cover, and plateaus are kept clear for building.
  const MAP_WIDTH=mapWidth(landscape.map),MAP_HEIGHT=mapHeight(landscape.map),area=MAP_WIDTH*MAP_HEIGHT/(CLASSIC_MAP_WIDTH*CLASSIC_MAP_HEIGHT);
  for(let i=0;i<(150000)*area;i++){
   const x=random()*MAP_WIDTH,y=random()*MAP_HEIGHT;if(!isLand(landscape.map,x,y)||islandAt(landscape.map,x,y)===PIRATE_ISLAND_ID||landscape.lakeside(x,y)<2.5||plateauGrade(landscape.map,x,y))continue;
   const distance=landscape.distance(x,y),slope=landscape.profile.slope(x,y),wet=landscape.profile.wetness(x,y),chance=random();let kind:NatureKind,scale:number;
   // Woodland gathers into groves with open glades between them rather than an even scatter.
   const grove=terrainNoise(x*.028,y*.028,landscape.profile.seed+611)*.65+terrainNoise(x*.09,y*.09,landscape.profile.seed+613)*.35,wooded=.05+.62*Math.min(1,Math.max(0,(grove-.44)/.2));
   if(!mountainAt(landscape.map,{x,y},3)&&distance>12&&wet>.33&&trees<(11000)*area&&chance<wooded&&!town(x,y,26)){
    const species=random();kind=tree(distance<22&&y>MAP_HEIGHT*.5?'palm':wet>.62?'willow':species<.3?'pine':species<.6?'birch':'oak');scale=TREE_HEIGHT.min+random()*TREE_HEIGHT.range;trees++;
   }else if(rocks<(1600)*area&&(distance<10||slope>.26)&&chance>.37){kind=wet>.58?(random()<.5?'moss_rock':'moss_rock_2'):(['rock','rock_2','rock_3'] as const)[Math.floor(random()*3)];scale=.35+random()*.9;rocks++}
   else if(cover<(7500)*area&&distance>8&&chance>.4){
    const pick=random();kind=pick<.07?'berry_bush':pick<.15?'bush':pick<.21?'bush_2':pick<.33?'flowers':pick<.45?'plant':pick<.55?'plant_2':pick<.58&&wet>.4?'log':pick<.61&&wet>.4?'stump_moss':pick<.8?'grass_short':'grass';
    scale=kind==='berry_bush'||kind==='bush'||kind==='bush_2'?.5+random()*.45:kind==='log'?.5+random()*.3:kind==='stump_moss'?.45+random()*.25:kind==='flowers'?.3+random()*.2:.16+random()*.26;cover++}else continue;
   add(kind,{x,y,scale,turn:random()*Math.PI*2});
  }
  // Marked resources read at a glance: woodland deposits are real woods, fertile land is a flowering meadow.
  for(const d of deposits(landscape.map,landscape.seed)){
   if(d.kind==='forest')for(let i=0;i<(120);i++){const a=random()*Math.PI*2,r=Math.sqrt(random())*d.radius*.95,x=d.x+Math.cos(a)*r,y=d.y+Math.sin(a)*r;if(!isLand(landscape.map,x,y)||landscape.distance(x,y)<5||town(x,y,13)||mountainAt(landscape.map,{x,y},3)||landscape.lakeside(x,y)<2.5)continue;const species=random();add(tree(species<.4?'pine':species<.7?'oak':'birch'),{x,y,scale:TREE_HEIGHT.min+random()*TREE_HEIGHT.range,turn:random()*Math.PI*2})}
   if(d.kind==='fertile')for(let i=0;i<(36);i++){const a=random()*Math.PI*2,r=Math.sqrt(random())*d.radius*.9,x=d.x+Math.cos(a)*r,y=d.y+Math.sin(a)*r;if(!isLand(landscape.map,x,y)||landscape.distance(x,y)<4)continue;add(random()<.6?'flowers':'grass_short',{x,y,scale:.26+random()*.22,turn:random()*Math.PI*2})}
  }
  // Soft deposits are low, terrain-following patches rather than piles of ore boulders.
  for(const deposit of deposits(landscape.map,landscape.seed).filter(d=>['clay','sand','oil'].includes(d.kind))){
   const color=deposit.kind==='clay'?'#8b715b':deposit.kind==='sand'?'#b5a98b':'#353a32',radius=Math.min(deposit.radius*.34,3.8),geometry=new THREE.CircleGeometry(radius,28).toNonIndexed();geometry.rotateX(-Math.PI/2);
   const positions=geometry.attributes.position,ground=landscape.surfaceHeight(deposit.x,deposit.y);
   for(let i=0;i<positions.count;i++){const x=positions.getX(i),z=positions.getZ(i),angle=Math.atan2(z,x),edge=.84+.1*Math.sin(angle*3+deposit.x)+.06*Math.sin(angle*7+deposit.y);positions.setXYZ(i,x*edge,landscape.surfaceHeight(deposit.x+x*edge,deposit.y+z*edge)-ground+.035,z*edge)}geometry.computeVertexNormals();surfaceUVs(geometry);
   const material=constructionMaterial(color,deposit.kind==='oil'?'rock':'sand');material.polygonOffset=true;material.polygonOffsetFactor=-1;material.polygonOffsetUnits=-1;
   if(deposit.kind==='oil'){material.roughness=.3;material.metalness=.12}
   // Feather the irregular deposit into the terrain instead of leaving a painted disc.
   material.transparent=true;material.depthWrite=false;material.opacity=.88;
   const compile=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey();
   material.onBeforeCompile=(shader,renderer)=>{compile(shader,renderer);shader.vertexShader='varying vec2 vDepositPatch;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvDepositPatch=position.xz/${radius.toFixed(4)};`);shader.fragmentShader='varying vec2 vDepositPatch;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`diffuseColor.a*=1.-smoothstep(.5,.9,length(vDepositPatch)+.05*sin(vDepositPatch.x*27.)*sin(vDepositPatch.y*23.));\n#include <alphatest_fragment>`)};
   material.customProgramCacheKey=()=>key+'|deposit-patch-'+radius.toFixed(4);
   const patch=new THREE.Mesh(geometry,material);patch.position.set(deposit.x,ground,deposit.y);patch.receiveShadow=true;patch.userData.deposit=deposit.kind;patch.name='resource-ground-'+deposit.kind;this.groundPatches.push(patch);this.group.add(patch);
  }
  // Lakes are framed like parkland: willows and birches stand back from the beach in loose clumps, reeds grow at the waterline and a few boulders sit in the shallows.
  for(const lake of landscape.lakes){
   const around=(from:number,to:number)=>{const a=random()*Math.PI*2,r=lakeOutline(lake,a)+from+random()*(to-from);return {x:lake.x+Math.cos(a)*r,y:lake.y+Math.sin(a)*r}};
   for(let clump=0;clump<(9);clump++){const centre=around(4,9),species=random();for(let i=0;i<(5);i++){const p={x:centre.x+(random()-.5)*6,y:centre.y+(random()-.5)*6};if(landscape.lakeside(p.x,p.y)<2.5||town(p.x,p.y,13))continue;add(tree(species<.45?'willow':species<.75?'birch':'oak'),{...p,scale:TREE_HEIGHT.min+random()*TREE_HEIGHT.range,turn:random()*Math.PI*2})}}
   for(let i=0;i<(70);i++){const p=around(.2,2.6);add(random()<.7?'grass':'plant',{...p,scale:.22+random()*.3,turn:random()*Math.PI*2})}
   for(let i=0;i<(10);i++){const p=around(-2.2,1.2);add(random()<.5?'moss_rock':'rock_2',{...p,scale:.3+random()*.55,turn:random()*Math.PI*2})}
   for(let i=0;i<(8);i++){const p=around(2.6,6);add(random()<.5?'bush':'flowers',{...p,scale:.3+random()*.3,turn:random()*Math.PI*2})}
  }
  // A belt of pines climbs the foothills of every massif and thins out where the rock begins.
  for(const m of mountains(landscape.map))for(let i=0;i<(720);i++){const a=random()*Math.PI*2,r=m.radius*.32+random()*(m.radius*.68+MOUNTAIN_FOOTHILLS+3),x=m.x+Math.cos(a)*r,y=m.y+Math.sin(a)*r,climb=mountainRelief(landscape.map,x,y)/m.height;if(!isLand(landscape.map,x,y)||climb>.3+random()*.08||town(x,y,20)||plateauGrade(landscape.map,x,y))continue;add((['pine','pine_2','pine_3'] as const)[Math.floor(random()*3)],{x,y,scale:1.5+random()*1.3-climb*1.6,turn:random()*Math.PI*2})}
  for(const m of mountains(landscape.map))for(let i=0;i<(70);i++){const a=random()*Math.PI*2,r=m.radius*(.45+random()*.85),p={x:m.x+Math.cos(a)*r,y:m.y+Math.sin(a)*r,scale:1.3+random()*2.8,turn:random()*Math.PI*2};if(plateauGrade(landscape.map,p.x,p.y))continue;const list=bins.get('rock')??[];list.push(p);bins.set('rock',list)}
  for(const [kind,all]of bins){let shared:{geometry:THREE.BufferGeometry;material:THREE.Material}[]|undefined;for(const props of spatialBins(all)){const batch=new NatureInstances(kind,props.length,/^(oak|birch|pine|willow|palm)/.test(kind),shared);shared??=batch.meshes.map(mesh=>({geometry:mesh.geometry,material:mesh.material as THREE.Material}));this.batches.push({batch,props});this.group.add(batch.group)}}this.group.userData.natureKinds=[...bins.keys()];
  for(const [kind,color]of Object.entries({stone:'#a9aaa3',coal:'#3e4546',iron:'#a17656',gold:'#d2af55',gems:'#a083b0',copper:'#b4815b'})){
   const props:Prop[]=[];for(const d of deposits(landscape.map,landscape.seed).filter(p=>p.kind===kind))for(let i=0;i<6;i++){const a=i*Math.PI/3+random(),r=1+random()*4;props.push({x:d.x+Math.cos(a)*r,y:d.y+Math.sin(a)*r,scale:.45+random()*.75,turn:random()*7})}
   if(!props.length)continue;for(const sector of spatialBins(props)){const indexed=new THREE.IcosahedronGeometry(1,0),geometry=indexed.index?indexed.toNonIndexed():indexed;surfaceUVs(geometry);const mesh=new THREE.InstancedMesh(geometry,constructionMaterial(color,'rock'),sector.length);mesh.receiveShadow=true;mesh.castShadow=true;mesh.frustumCulled=true;mesh.userData.deposit=kind;this.seams.push({mesh,props:sector});this.group.add(mesh);}
  }this.update([]);
 }
 /** Swap only cosmetic geometry; deposits, navigation and building clearance stay authoritative. */
 async populateSupplied(load:(id:string)=>Promise<THREE.Group|null>,active:()=>boolean){
  const [moss,ore,tall]=await Promise.all(['mossy-rock','ironstone-outcrop','tall-rock'].map(load));
  if(!active()||!moss||!ore||!tall)return;
  for(const entry of this.batches){const kind=entry.batch.group.userData.assetKind as string;if(!kind?.includes('rock'))continue;
   const source=kind.startsWith('moss')?moss:kind==='rock_3'?tall:moss;
   const replacement=new SuppliedRockBatch(source,entry.props.length,undefined,true);replacement.group.userData.assetKind=kind;
   this.group.remove(entry.batch.group);releaseModel(entry.batch.group);entry.batch=replacement;this.group.add(replacement.group);
  }
  for(const {mesh,props}of this.seams){const kind=mesh.userData.deposit as string,source=kind==='stone'?tall:ore,batch=new SuppliedRockBatch(source,props.length,kind,true);
   this.group.remove(mesh);mesh.geometry.dispose();for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material])material.dispose();this.group.add(batch.group);this.suppliedSeams.push({batch,props});
  }this.seams=[];this.update(this.buildings);
 }
 update(buildings:BuildingState[]){
  this.buildings=buildings;
  const occupied=new Set<string>();for(const b of buildings){const size=buildingSize(b),w=size[b.orientation?1:0],d=size[b.orientation?0:1];for(let y=b.y-2;y<=b.y+d+2;y++)for(let x=b.x-2;x<=b.x+w+2;x++)occupied.add(`${x},${y}`)}
  for(const patch of this.groundPatches)patch.visible=!occupied.has(`${Math.floor(patch.position.x)},${Math.floor(patch.position.z)}`);
  for(const {batch,props}of this.batches){for(const [i,p]of props.entries()){const radius=p.scale*.2,blocked=[[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius]].some(([dx,dy])=>occupied.has(`${Math.floor(p.x+dx)},${Math.floor(p.y+dy)}`));batch.place(i,p.x,this.landscape.surfaceHeight(p.x,p.y),p.y,p.scale,p.turn,blocked)}batch.finish(props.length)}
  for(const {batch,props}of this.suppliedSeams){for(const [i,p]of props.entries())batch.place(i,p.x,this.landscape.surfaceHeight(p.x,p.y),p.y,p.scale*1.6,p.turn,occupied.has(`${Math.floor(p.x)},${Math.floor(p.y)}`));batch.finish(props.length)}
  for(const {mesh,props}of this.seams){for(const [i,p]of props.entries()){const hidden=occupied.has(`${Math.floor(p.x)},${Math.floor(p.y)}`);this.pose.position.set(p.x,this.landscape.surfaceHeight(p.x,p.y)+p.scale*.4,p.y);this.pose.rotation.set(.2,p.turn,.1);this.pose.scale.set(p.scale,hidden?0:p.scale*1.6,p.scale);this.pose.updateMatrix();mesh.setMatrixAt(i,this.pose.matrix)}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()}
 }
}
