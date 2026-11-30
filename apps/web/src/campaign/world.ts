import {WorldLoading} from './WorldLoading';
import {nextPaint,type LoadProgress} from './loading';
import {FARM_ANIMALS} from './farmAnimals.ts';
import {retainSurfaceTextures} from './materials.ts';
import {MilitaryRenderer,artilleryModel} from './military';
import {touchMetrics,touchCamera,zoomDistance,type TouchPoint,type TouchMetrics} from './touchCamera';
import {cameraOffset,cameraPan,orbitStep} from './camera';
import {modularBuilding,modularFence} from './modular';
import * as THREE from 'three';
import {BUILDINGS,UNITS} from '../../../../packages/content/src/index.ts';
import {deposits,islandAt,MAP_WIDTH,MAP_HEIGHT,type MapId,type Point} from '../../../../packages/content/src/maps.ts';
import {buildingTransform,foundingSiteError,previewPlacementError} from '../../../../packages/simulation/src/planning.ts';
import {isRoad,roadLine} from '../../../../packages/simulation/src/roads.ts';
import type {BuildingState,PlayerView} from '../../../../packages/simulation/src/types.ts';
import {ModelLibrary,merchantShip,releaseModel} from './models';
import {heraldryFor} from '../../../../packages/content/src/heraldry.ts';
import {territoryModel} from './territory';
import {animatedFlag,flagWind} from './heraldry';
import {civicCenter,residenceModel,mainStructureModel,buildingDress,constructionSite} from './architecture';
import {TerrainScenery} from './scenery';
import {Landscape,FogLayer,oceanMesh,oceanHeight,SEA_LEVEL,roadTexture,roadSurfaceGeometry} from './environment';
import {fogFor} from './fog';
import {PeopleBatch,villagerRoutes,villagerPose,type VillagerRoute} from './people';
export interface WorldCallbacks {
 click(point:Point,entityId:string|null,shift:boolean):void;
 order(point:Point,entityId:string|null,shift:boolean):void;
 select(ids:string[]):void;
 placement(issue:string):void;
 camera?(degrees:number):void;
 zoom?(percent:number):void;
 loading?(progress:LoadProgress):void;
 road(tiles:Point[],kind:'dirt_road'|'paved_road'):void;
}
export class CampaignWorld {
 private loading=new WorldLoading(p=>{if(!this.prepared||p.stage==='ready')this.cb.loading?.(p)});private releaseTextures=retainSurfaceTextures(this.loading.manager);private assetJobs:Promise<unknown>[]=[];private prepared=false;private visibilityListener=()=>{if(!this.prepared||this.disposed)return;this.previousFrame=0;this.renderer.setAnimationLoop(document.hidden?null:time=>this.frame(time))};
 private scene=new THREE.Scene();private camera=new THREE.PerspectiveCamera(45,1,.5,3000);private renderer:THREE.WebGLRenderer;private sun:THREE.DirectionalLight;
 private target=new THREE.Vector3(260,0,200);private zoom=100;private cameraAngle=0;private cameraTargetAngle=0;private meshes=new Map<string,THREE.Group>();private unitMeshes=new Map<string,THREE.Group>();
 private animalMixers=new Map<string,{root:THREE.Group;mixer:THREE.AnimationMixer}[]>();
 private view:PlayerView|null=null;private movementTargets=new Map<string,Point>();private ray=new THREE.Raycaster();private plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);private point=new THREE.Vector3();private pointer=new THREE.Vector2();
 private observer:ResizeObserver;private keys=new Map<string,string>();private selected=new Set<string>();
 private touches=new Map<number,TouchPoint>();private touchCameraActive=false;private pinch:{metrics:TouchMetrics;distance:number;angle:number;target:THREE.Vector3}|null=null;
 private drag:{x:number;y:number;button:number;target:THREE.Vector3;angle:number;start:Point|null;moved:boolean}|null=null;
 private listeners:{type:string;fn:EventListener}[]=[];private ghost:THREE.Mesh;private roadGhost:THREE.InstancedMesh;private stroke:Point[]=[];
 private time=0;private previousFrame=0;private buildKind:string|null=null;private placementSettlementId='';private high:boolean;private orientation=0;
 private claimMeshes=new Map<string,THREE.Group>();private treeTopology='';
 private landscape:Landscape;private scenery:TerrainScenery;private resourceMarks=new THREE.Group();private warehouseAreas=new THREE.Group();private warehouseTopology='';private ocean:THREE.Mesh;private fog:FogLayer;private models=new ModelLibrary(this.loading.manager);private roadMaps=[roadTexture(false),roadTexture(true)];
 private villagers:PeopleBatch;private soldiers=new MilitaryRenderer(640);private routes:VillagerRoute[]=[];private peopleTopology='';private disposed=false;
 constructor(private host:HTMLElement,private map:MapId,private cb:WorldCallbacks,quality='high') {
  this.high=quality==='high';this.villagers=new PeopleBatch(this.high?72:32,false);
  this.renderer=new THREE.WebGLRenderer({antialias:this.high,alpha:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,this.high?1.5:1));this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.shadowMap.enabled=this.high;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.host.append(this.renderer.domElement);this.renderer.domElement.setAttribute('aria-label','Campaign map');this.renderer.domElement.setAttribute('role','img');
  this.scene.background=new THREE.Color('#234951');this.scene.add(new THREE.HemisphereLight('#fff2d0','#233e49',2.2));const sun=new THREE.DirectionalLight('#fff2d5',2.4);sun.position.set(-200,400,100);sun.castShadow=this.high;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.near=1;sun.shadow.camera.far=350;sun.shadow.bias=-.0005;sun.shadow.normalBias=.04;this.sun=sun;this.scene.add(sun,sun.target);
  this.landscape=new Landscape(map);this.fog=new FogLayer(this.landscape);this.scenery=new TerrainScenery(this.landscape,this.high);this.scene.add(this.scenery.group,this.resourceMarks,this.warehouseAreas);this.ocean=oceanMesh(this.landscape.shore);this.scene.add(this.landscape.renderedTerrain,this.ocean,this.fog.mesh,this.villagers.group,this.soldiers.group);
  for(const d of deposits(map)){const color=d.kind==='gold'?'#e9bd5b':d.kind==='gems'?'#ac8ad0':d.kind==='coal'?'#78848b':d.kind==='iron'?'#b28365':d.kind==='oil'?'#9c809d':d.kind==='copper'?'#c48b57':d.kind==='forest'?'#72a272':d.kind==='fertile'?'#d5be72':'#b1b6a3',points:THREE.Vector3[]=[];for(let i=0;i<=64;i++){const angle=i/64*Math.PI*2,x=d.x+Math.cos(angle)*d.radius,y=d.y+Math.sin(angle)*d.radius;points.push(new THREE.Vector3(x,this.landscape.height(x,y)+.18,y))}const marker=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity:.7,depthWrite:false}));marker.userData.resource=d.kind;marker.visible=false;this.resourceMarks.add(marker)}
  this.ghost=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:'#e6cb83',transparent:true,opacity:.5}));this.ghost.visible=false;this.scene.add(this.ghost);
  this.roadGhost=new THREE.InstancedMesh(new THREE.BoxGeometry(.94,.16,.94),new THREE.MeshBasicMaterial({transparent:true,opacity:.72}),192);this.roadGhost.count=0;this.roadGhost.frustumCulled=false;this.scene.add(this.roadGhost);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();
  this.listen('contextmenu',e=>e.preventDefault());
  this.renderer.domElement.style.touchAction='none';
  this.listen('pointerdown',e=>{const p=e as PointerEvent;if(p.pointerType==='touch'||p.button===1)p.preventDefault();this.renderer.domElement.setPointerCapture(p.pointerId);
   if(p.pointerType==='touch'){this.touches.set(p.pointerId,{x:p.clientX,y:p.clientY});if(this.touches.size>=2){this.startPinch();return}if(this.touchCameraActive)return}
   this.drag={x:p.clientX,y:p.clientY,button:p.button,moved:false,target:this.target.clone(),angle:this.cameraAngle,start:this.pick(p)};if(this.buildKind&&this.drag.start)this.preview(this.drag.start);
  });
  this.listen('pointermove',e=>{const p=e as PointerEvent;
   if(p.pointerType==='touch'){if(!this.touches.has(p.pointerId))return;p.preventDefault();this.touches.set(p.pointerId,{x:p.clientX,y:p.clientY});const metrics=touchMetrics([...this.touches.values()]);if(metrics&&this.pinch){const gesture=touchCamera(this.pinch.metrics,metrics,this.pinch.distance,this.pinch.angle,host.clientHeight);this.zoom=gesture.distance;this.cameraAngle=this.cameraTargetAngle=gesture.angle;this.target.x=this.pinch.target.x+gesture.pan.x;this.target.z=this.pinch.target.z+gesture.pan.z;this.reportCamera();this.cb.zoom?.(Math.round(10000/this.zoom));return}if(this.touchCameraActive)return}
   if(this.drag&&Math.hypot(p.clientX-this.drag.x,p.clientY-this.drag.y)>(p.pointerType==='touch'?8:6))this.drag.moved=true;
   if(this.drag&&this.drag.button===0&&!p.shiftKey&&!this.buildKind&&(p.pointerType!=='touch'||Math.hypot(p.clientX-this.drag.x,p.clientY-this.drag.y)>8)){const pan=cameraPan(p.clientX-this.drag.x,p.clientY-this.drag.y,this.zoom,host.clientHeight,this.cameraAngle);this.target.x=this.drag.target.x+pan.x;this.target.z=this.drag.target.z+pan.z}
   if(this.drag?.button===1){this.cameraTargetAngle=this.drag.angle+(p.clientX-this.drag.x)*.007;this.cameraAngle=this.cameraTargetAngle;this.reportCamera()}
   const pos=this.pick(p);if(pos&&this.buildKind)this.preview(pos);
  });
  const cancel=(e:Event)=>{const p=e as PointerEvent;this.touches.delete(p.pointerId);this.pinch=null;this.touchCameraActive=this.touches.size>0;this.drag=null;this.stroke=[];this.roadGhost.count=0;this.ghost.visible=false};
  this.listen('pointercancel',cancel);this.listen('lostpointercapture',e=>{if(this.touches.has((e as PointerEvent).pointerId))cancel(e)});
  this.listen('pointerup',e=>{const p=e as PointerEvent;if(p.pointerType==='touch'){this.touches.delete(p.pointerId);if(this.touchCameraActive){if(this.touches.size>=2)this.startPinch();else this.pinch=null;if(!this.touches.size)this.touchCameraActive=false;this.drag=null;return}}this.pointerUp(p)});
  this.listen('wheel',e=>{e.preventDefault();this.zoomCamera(Math.exp((e as WheelEvent).deltaY*.001))});
  document.addEventListener('visibilitychange',this.visibilityListener);
 }
 async prepare(){
  this.loading.emit('assets');let count=-1;while(count!==this.assetJobs.length){count=this.assetJobs.length;await Promise.allSettled([...this.assetJobs]);await this.loading.wait()}
  if(this.disposed)return;this.loading.emit('prepare');await nextPaint();if(this.disposed)return;this.positionCamera(0);await this.renderer.compileAsync(this.scene,this.camera);if(this.disposed)return;
  this.prepared=true;this.assetJobs=[];this.frame(performance.now());await nextPaint();if(this.disposed)return;this.loading.emit('ready');this.visibilityListener();
 }
 private trackAsset(job:Promise<unknown>){if(!this.prepared)this.assetJobs.push(job)}
 private listen(type:string,fn:EventListener){this.renderer.domElement.addEventListener(type,fn,{passive:false});this.listeners.push({type,fn})}
 private resize(){const w=this.host.clientWidth,h=this.host.clientHeight;this.camera.aspect=w/Math.max(1,h);this.camera.updateProjectionMatrix();this.renderer.setSize(w,h)}
 private pick(e:PointerEvent){const rect=this.host.getBoundingClientRect();this.pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);this.ray.setFromCamera(this.pointer,this.camera);const hit=this.ray.intersectObject(this.landscape.terrain,false)[0];if(hit)this.point.copy(hit.point);else{this.plane.constant=.55;if(!this.ray.ray.intersectPlane(this.plane,this.point))return null}return {x:Math.floor(Math.max(0,Math.min(MAP_WIDTH-1,this.point.x))),y:Math.floor(Math.max(0,Math.min(MAP_HEIGHT-1,this.point.z)))}}
 private issue(pos:Point){if(!this.view||!this.buildKind)return '';const founder=this.view.units.find(u=>u.nationId===this.view!.nation.id&&u.founder),settlement=this.view.settlements.find(t=>t.id===this.placementSettlementId)??this.view.settlements[0];return (founder&&!this.view.settlements.length?foundingSiteError(this.map,founder,pos,this.view.settlements,this.orientation):previewPlacementError(this.view,settlement?.id??'',this.buildKind,pos,this.orientation,this.map))??''}
 private roadTool(){return this.buildKind==='dirt_road'||this.buildKind==='paved_road'}
 private preview(pos:Point){
  if(this.roadTool()){
   this.ghost.visible=false;this.stroke=roadLine(this.drag?.button===0&&this.drag.start?this.drag.start:pos,pos);this.roadGhost.count=this.stroke.length;
   const matrix=new THREE.Matrix4(),color=new THREE.Color();let firstIssue='';
   this.stroke.forEach((p,i)=>{const existing=this.view?.buildings.some(b=>b.nationId===this.view!.nation.id&&isRoad(b.kind)&&b.x===p.x&&b.y===p.y),issue=existing?'':this.issue(p);firstIssue||=issue;matrix.makeTranslation(p.x+.5,this.landscape.surfaceHeight(p.x+.5,p.y+.5)+.2,p.y+.5);this.roadGhost.setMatrixAt(i,matrix);color.set(issue?'#e0806e':'#a6d68c');this.roadGhost.setColorAt(i,color)});
   this.roadGhost.instanceMatrix.needsUpdate=true;if(this.roadGhost.instanceColor)this.roadGhost.instanceColor.needsUpdate=true;this.cb.placement(firstIssue);return;
  }
  const issue=this.issue(pos);this.ghost.position.set(pos.x+this.ghost.scale.x/2,this.landscape.height(pos.x,pos.y)+.5,pos.y+this.ghost.scale.z/2);this.ghost.visible=true;(this.ghost.material as THREE.MeshBasicMaterial).color.set(issue?'#e0806e':'#a6d68c');this.cb.placement(issue);
 }
 private reportCamera(){this.cb.camera?.(Math.round((this.cameraTargetAngle*180/Math.PI%360+360)%360))}
 private startPinch(){const metrics=touchMetrics([...this.touches.values()]);if(!metrics)return;this.pinch={metrics,distance:this.zoom,angle:this.cameraAngle,target:this.target.clone()};this.touchCameraActive=true;this.drag=null;this.stroke=[];this.roadGhost.count=0;this.ghost.visible=false;this.cb.placement('')}
 zoomCamera(factor:number){this.zoom=zoomDistance(this.zoom,factor);this.cb.zoom?.(Math.round(10000/this.zoom))}
 private pointerUp(p:PointerEvent){
  const start=this.drag,pos=this.pick(p);if(!start)return;
  if(this.roadTool()&&start.button===0&&pos){this.preview(pos);const tiles=this.stroke;this.drag=null;this.cb.road(tiles,this.buildKind as 'dirt_road'|'paved_road');return}
  this.drag=null;const dist=Math.hypot(p.clientX-start.x,p.clientY-start.y);
  if(start.moved||dist>(p.pointerType==='touch'?8:6)){if(p.shiftKey&&start.button===0){const ids:string[]=[],rect=this.host.getBoundingClientRect();for(const u of this.view?.units??[])if(u.nationId===this.view?.nation.id&&!u.embarkedOn){const point=new THREE.Vector3(u.x,this.landscape.height(u.x,u.y)+1,u.y).project(this.camera),x=(point.x+1)*rect.width/2+rect.left,y=(1-point.y)*rect.height/2+rect.top;if(x>=Math.min(start.x,p.clientX)&&x<=Math.max(start.x,p.clientX)&&y>=Math.min(start.y,p.clientY)&&y<=Math.max(start.y,p.clientY))ids.push(u.id)}this.cb.select(ids)}return}
  if(start.button===1||!pos)return;const hits=this.ray.intersectObjects([...this.meshes.values(),...this.unitMeshes.values()].filter(g=>g.visible),true);let id:string|null=null;
  for(const hit of hits){let obj:THREE.Object3D|null=hit.object;while(obj){if(obj.userData.entityId){id=obj.userData.entityId;break}obj=obj.parent}if(id)break}
  const touchOrder=p.pointerType==='touch'&&!this.buildKind&&this.selected.size>0&&!this.view?.units.some(u=>u.id===id&&u.nationId===this.view?.nation.id);
  if(start.button===2||touchOrder)this.cb.order(pos,id,p.shiftKey);else this.cb.click(pos,id,p.shiftKey);
 }
 rotateCamera(direction:-1|1){this.cameraTargetAngle+=direction*Math.PI/4;this.cb.camera?.(Math.round((this.cameraTargetAngle*180/Math.PI%360+360)%360))}
 resetCamera(){this.cameraTargetAngle=0;this.cb.camera?.(0)}
 center(p:Point){this.target.set(p.x,0,p.y)}
 focusResource(kind:string){
  const view=this.view,settlement=view?.settlements.find(s=>s.id===this.placementSettlementId)??view?.settlements[0];if(!view||!settlement)return;
  const allocation=BUILDINGS[kind]?.recipe?.allocation,candidates=allocation==='fish'?view.buildings.filter(b=>b.settlementId===settlement.id&&b.kind==='trading_harbor'):allocation?deposits(this.map).filter(d=>d.kind===allocation&&islandAt(this.map,d.x,d.y)===islandAt(this.map,settlement.x,settlement.y)):[settlement];
  candidates.sort((a,b)=>Math.hypot(a.x-settlement.x,a.y-settlement.y)-Math.hypot(b.x-settlement.x,b.y-settlement.y));
  for(const candidate of candidates)for(let radius=0;radius<=40;radius+=2)for(let angle=0;angle<Math.PI*2;angle+=Math.PI/8){const p={x:Math.floor(candidate.x+Math.cos(angle)*radius),y:Math.floor(candidate.y+Math.sin(angle)*radius)};const issue=previewPlacementError(view,settlement.id,kind,p,this.orientation,this.map);if(!issue||issue==='error.stock'||issue==='error.gold'){this.center(p);this.preview(p);return}}
  if(allocation&&candidates[0]){this.center(candidates[0]);this.preview(candidates[0]);this.cb.placement('error.territory')}else this.cb.placement(allocation?'error.deposit':'error.terrain');
 }
 setTool(kind:string|null,orientation:number,settlementId=''){this.buildKind=kind;this.warehouseAreas.visible=!!kind;for(const marker of this.resourceMarks.children)marker.visible=!!kind&&marker.userData.resource===BUILDINGS[kind]?.recipe?.allocation;this.orientation=orientation;this.placementSettlementId=settlementId;this.ghost.visible=false;this.roadGhost.count=0;this.cb.placement('');if(kind){const size=BUILDINGS[kind].size;this.ghost.scale.set(size[orientation?1:0],1,size[orientation?0:1])}}
 select(ids:string[]){this.selected=new Set(ids)}
 movement(units:({id:string}&Point)[]){for(const u of units)this.movementTargets.set(u.id,u)}
 private stopAnimals(id:string){for(const {root,mixer}of this.animalMixers.get(id)??[]){mixer.stopAllAction();mixer.uncacheRoot(mixer.getRoot());root.traverse(o=>{if(o instanceof THREE.SkinnedMesh)o.skeleton.dispose()})}this.animalMixers.delete(id)}
 private installBuilding(b:BuildingState,key:string,content:THREE.Group){
  if(this.disposed||this.keys.get(b.id)!==key){releaseModel(content);return}
  const previous=this.meshes.get(b.id);if(previous){this.stopAnimals(b.id);this.scene.remove(previous);releaseModel(previous)}
  const transform=buildingTransform(b),group=new THREE.Group(),nation=this.view?.publicNations.find(n=>n.id===b.nationId),flag=heraldryFor(nation??{color:'#547b55'});let visual=content.userData.styled?content:buildingDress(content,b,flag);if(b.construction&&!isRoad(b.kind))visual=constructionSite(b,visual);if(!content.userData.modular&&(BUILDINGS[b.kind].recipe?.crop||['sheep_farm','cattle_farm'].includes(b.kind))){const fence=modularFence(transform.width*.95,transform.depth*.95);visual.add(fence)}group.add(visual);group.position.set(transform.centerX,this.landscape.surfaceHeight(transform.centerX,transform.centerZ)+.08,transform.centerZ);group.rotation.y=isRoad(b.kind)?0:transform.rotationY;
  if(b.kind==='railway'){
   visual.updateMatrixWorld(true);const p=new THREE.Vector3(),base=this.landscape.surfaceHeight(transform.centerX,transform.centerZ);visual.traverse(node=>{if(!(node instanceof THREE.Mesh))return;const positions=node.geometry.attributes.position,inverse=node.matrixWorld.clone().invert();for(let i=0;i<positions.count;i++){p.fromBufferAttribute(positions,i).applyMatrix4(node.matrixWorld);p.y+=this.landscape.surfaceHeight(transform.centerX+p.x,transform.centerZ+p.z)-base;p.applyMatrix4(inverse);positions.setXYZ(i,p.x,p.y,p.z)}positions.needsUpdate=true;node.geometry.computeVertexNormals()});
  }
  if(b.health<=0)group.scale.y=.15;group.userData.entityId=b.id;group.userData.animatedParts={windmill:group.getObjectByName('windmill'),waterwheel:group.getObjectByName('waterwheel'),pumpjack:group.getObjectByName('pumpjack')};this.meshes.set(b.id,group);this.scene.add(group);
  if(!b.construction&&FARM_ANIMALS[b.kind]){
   const definition=FARM_ANIMALS[b.kind],kind=definition.kind,count=this.high?definition.high:definition.low;
   for(let i=0;i<count;i++)this.trackAsset(this.models.animal(kind).then(animal=>{
    if(!animal)return;if(this.disposed||this.meshes.get(b.id)!==group){animal.mixer.stopAllAction();animal.mixer.uncacheRoot(animal.mixer.getRoot());animal.model.traverse(o=>{if(o instanceof THREE.SkinnedMesh)o.skeleton.dispose()});return}
    animal.model.position.set((i-(count-1)/2)*transform.width*.22,.1,transform.depth*.22);animal.model.rotation.y=(i-.5)*.8;group.add(animal.model);animal.mixer.setTime(i*1.7);const list=this.animalMixers.get(b.id)??[];list.push({root:animal.model,mixer:animal.mixer});this.animalMixers.set(b.id,list);
   }).catch(()=>{}));
  }
  if(!b.construction&&['warehouse','trading_harbor','marketplace','tavern','general_store'].includes(b.kind)){
   const prop=b.kind==='tavern'?'barrel_large':'crates_stacked';
   this.trackAsset(this.models.load('prop_'+prop).then(template=>{if(this.disposed||this.meshes.get(b.id)!==group)return;const cargo=this.models.normalize(template.clone(true),b.kind==='trading_harbor'?1.2:.65,.65);cargo.position.set(transform.width*.29,.08,transform.depth*.33);group.add(cargo)}).catch(()=>{}));
  }
 }
 update(view:PlayerView){
  this.view=view;
  const warehouses=view.buildings.filter(b=>b.nationId===view.nation.id&&b.kind==='warehouse'&&!b.construction&&b.enabled&&b.health>0),warehouseKey=warehouses.map(b=>`${b.id}:${b.x}:${b.y}`).join('|');
  if(warehouseKey!==this.warehouseTopology){this.warehouseTopology=warehouseKey;releaseModel(this.warehouseAreas);this.warehouseAreas.clear();for(const b of warehouses){const points:THREE.Vector3[]=[];for(let i=0;i<=96;i++){const a=i/96*Math.PI*2,x=b.x+Math.cos(a)*32,y=b.y+Math.sin(a)*32;points.push(new THREE.Vector3(x,this.landscape.height(x,y)+.35,y))}this.warehouseAreas.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:'#edcb85',transparent:true,opacity:.7,depthWrite:false})))}}
  this.warehouseAreas.visible=!!this.buildKind;
this.landscape.setBuildings(view.buildings);this.fog.update(fogFor(view));
  const claims=view.territories??view.settlements;for(const claim of claims){const color=view.publicNations.find(n=>n.id===claim.nationId)?.color??view.nation.color,key=JSON.stringify({...claim,color}),old=this.claimMeshes.get(claim.id);if(old?.userData.claimKey===key)continue;if(old){this.scene.remove(old);releaseModel(old)}const border=territoryModel(claim,color,this.map,this.landscape);border.userData.claimKey=key;this.scene.add(border);this.claimMeshes.set(claim.id,border)}
  for(const [id,g] of this.claimMeshes)if(!claims.some(s=>s.id===id)){this.scene.remove(g);releaseModel(g);this.claimMeshes.delete(id)}
  const current=new Set<string>();
  for(const b of view.buildings){
   current.add(b.id);const nation=view.publicNations.find(n=>n.id===b.nationId),color=nation?.color??'#aaa',flag=heraldryFor(nation??{color}),flagKey=JSON.stringify(flag),key=`${b.kind}:${b.x}:${b.y}:${b.orientation}:${b.level}:${b.residenceClass}:${flagKey}:${isRoad(b.kind)?this.landscape.revision:''}:${b.construction?'construction-'+((1-b.construction.remaining/b.construction.total)<.3?0:(1-b.construction.remaining/b.construction.total)<.72?1:2):b.health<=0?'ruin':'ready'}`;
   if(this.keys.get(b.id)===key)continue;this.keys.set(b.id,key);const d=BUILDINGS[b.kind];
   if(b.kind==='dirt_road'||b.kind==='paved_road'){
    const group=new THREE.Group(),transform=buildingTransform(b),roadGeometry=roadSurfaceGeometry(this.landscape,transform.centerX,transform.centerZ,transform.width,transform.depth);const mesh=new THREE.Mesh(roadGeometry,new THREE.MeshStandardMaterial({map:this.roadMaps[b.kind==='dirt_road'?0:1],roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));mesh.rotation.x=-Math.PI/2;mesh.position.y=.035;mesh.receiveShadow=true;group.add(mesh);group.userData.styled=true;this.installBuilding(b,key,group);continue;
   }
   const modular=modularBuilding(b.kind,b.level,b.residenceClass,flag);if(modular){this.installBuilding(b,key,modular);continue}
   const main=mainStructureModel(b.kind,b.level,flag);if(main){main.userData.styled=true;this.installBuilding(b,key,main);continue}
   if(['town_hall','palace','flagpole','residence'].includes(b.kind)){const content=b.kind==='flagpole'?animatedFlag(flag,4.5,true):b.kind==='residence'?this.models.normalize(residenceModel(b.level,b.residenceClass,flag),d.size[0],d.size[1]):civicCenter(flag,b.level,b.kind==='palace');content.userData.styled=true;this.installBuilding(b,key,content);continue}
   this.installBuilding(b,key,this.models.normalize(this.models.fallback(b.kind),d.size[0],d.size[1]));
   void this.models.building(b.kind,b.residenceClass).then(model=>{if(model)this.installBuilding(b,key,this.models.normalize(model,d.size[0],d.size[1]))}).catch(()=>{/* The procedural model remains available offline. */});
  }
  const topology=view.buildings.map(b=>`${b.id}:${b.x}:${b.y}:${b.orientation}`).join('|');
  if(topology!==this.treeTopology){this.treeTopology=topology;this.scenery.update(view.buildings)}
  for(const [id,g]of this.meshes)if(!current.has(id)){this.stopAnimals(id);this.scene.remove(g);releaseModel(g);this.meshes.delete(id);this.keys.delete(id)}
  const peopleTopology=topology+view.buildings.map(b=>`${b.id}:${b.kind==='residence'?Math.ceil(b.residents/6):0}:${!!b.construction}:${b.health>0}`).join('|');
  if(this.peopleTopology!==peopleTopology){this.peopleTopology=peopleTopology;this.routes=villagerRoutes(view,this.villagers.capacity)}
  const unitIds=new Set(view.units.map(u=>u.id));
  for(const u of view.units){
   this.movementTargets.set(u.id,u);const nation=view.publicNations.find(n=>n.id===u.nationId),color=nation?.color??'#aaa',flag=heraldryFor(nation??{color}),key=`${u.kind}:${JSON.stringify(flag)}`;
   const old=this.unitMeshes.get(u.id);if(old?.userData.modelKey===key){old.visible=!u.embarkedOn;continue}if(old){this.scene.remove(old);releaseModel(old)}
   const group=new THREE.Group();
   if(UNITS[u.kind]?.ship)group.add(merchantShip(color,u.kind,flag));
   else if(u.kind==='caravan'){
    const cart=new THREE.Mesh(new THREE.BoxGeometry(2.8,1.5,3.2),new THREE.MeshStandardMaterial({color:'#af8b5c',roughness:1}));cart.position.y=1.2;group.add(cart);
    for(const x of [-1.5,1.5])for(const z of [-1,1]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,.22,8),new THREE.MeshStandardMaterial({color:'#35302b',roughness:1}));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.45,z);group.add(wheel)}
   }else{
    // The visible soldiers are globally instanced. This transparent proxy keeps companies selectable.
    const hit=new THREE.Mesh(new THREE.BoxGeometry(2.3,1.2,1.6),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.y=.6;group.add(hit);
    const standard=animatedFlag(flag,1.4);standard.position.set(-1,0,0);group.add(standard);
    if(['field_guns','siege_battery','armored_howitzer'].includes(u.kind))group.add(artilleryModel(u.kind,color));
   }
   const ring=new THREE.Mesh(new THREE.RingGeometry(UNITS[u.kind]?.ship?3.5:u.kind==='caravan'?2.2:1.1,UNITS[u.kind]?.ship?4:u.kind==='caravan'?2.5:1.3,24),new THREE.MeshBasicMaterial({color:'#e9cb7c',side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.12;ring.name='selection';group.add(ring);group.position.set(u.x,UNITS[u.kind]?.ship?SEA_LEVEL:this.landscape.height(u.x,u.y),u.y);const clouds:THREE.Object3D[]=[];group.traverse(node=>{if(node.name==='funnel-smoke')clouds.push(...node.children)});group.userData={entityId:u.id,modelKey:key,selectionRing:ring,wake:group.getObjectByName('wake'),smokeClouds:clouds};group.visible=!u.embarkedOn;this.unitMeshes.set(u.id,group);this.scene.add(group);
  }
  for(const [id,g]of this.unitMeshes)if(!unitIds.has(id)){this.scene.remove(g);releaseModel(g);this.unitMeshes.delete(id);this.movementTargets.delete(id)}
 }
 private positionCamera(elapsed:number){
  this.target.x=THREE.MathUtils.clamp(this.target.x,0,MAP_WIDTH);this.target.z=THREE.MathUtils.clamp(this.target.z,0,MAP_HEIGHT);this.target.y=this.landscape.height(this.target.x,this.target.z);this.cameraAngle=orbitStep(this.cameraAngle,this.cameraTargetAngle,Math.min(.5,elapsed));const offset=cameraOffset(this.zoom,this.cameraAngle);this.camera.position.set(this.target.x+offset.x,this.target.y+offset.y,this.target.z+offset.z);this.camera.lookAt(this.target);this.fog.camera(this.camera);flagWind.value=this.time;this.sun.position.set(this.target.x-80,140,this.target.z+50);this.sun.target.position.set(this.target.x,0,this.target.z);const shadowRange=Math.min(160,Math.max(40,this.zoom*.65));if(this.sun.shadow.camera.right!==shadowRange){Object.assign(this.sun.shadow.camera,{left:-shadowRange,right:shadowRange,top:shadowRange,bottom:-shadowRange});this.sun.shadow.camera.updateProjectionMatrix()}
 }
 private frame(timestamp:number){
  if(this.disposed||document.hidden)return;
  const elapsed=this.previousFrame?Math.max(0,(timestamp-this.previousFrame)/1000):0,dt=Math.min(.05,elapsed);this.previousFrame=timestamp;const running=this.view?.status==='running';if(running)this.time+=dt*(this.view?.speed??1);
  (this.ocean.material as THREE.ShaderMaterial).uniforms.time.value=timestamp/1000;(this.fog.mesh.material as THREE.ShaderMaterial).uniforms.time.value=timestamp/1000;
  this.positionCamera(elapsed);
  const blend=1-Math.exp(-12*dt);this.soldiers.begin();
  for(const u of this.view?.units??[]){const group=this.unitMeshes.get(u.id);if(!group||!group.visible)continue;const target=this.movementTargets.get(u.id)??u,dx=target.x-group.position.x,dz=target.y-group.position.z,moving=running&&(Math.hypot(dx,dz)>.05||u.path.length>0);
   if(Math.hypot(dx,dz)>.05)group.rotation.y=Math.atan2(dx,dz);group.position.x+=dx*blend;group.position.z+=dz*blend;group.position.y=UNITS[u.kind]?.ship?oceanHeight(group.position.x,group.position.z,timestamp/1000):this.landscape.height(group.position.x,group.position.z);if(UNITS[u.kind]?.ship){group.rotation.z=Math.sin(timestamp/1000*.9+u.y)*.012;group.rotation.x=Math.cos(timestamp/1000*1.1+u.x)*.009}
   const ring=group.userData.selectionRing as THREE.Object3D|undefined;if(ring)ring.visible=this.selected.has(u.id);const wake=group.userData.wake as THREE.Object3D|undefined;if(wake)wake.visible=!!moving;for(const cloud of group.userData.smokeClouds as THREE.Object3D[]){const phase=(timestamp/4500+(cloud.userData.phase??0))%1;cloud.position.set(-phase*.35,phase*1.9,-phase*.8);cloud.scale.setScalar(.5+phase)}
   if(UNITS[u.kind]?.ship||u.kind==='caravan')continue;
   const color=this.view?.publicNations.find(n=>n.id===u.nationId)?.color??'#aaa';this.soldiers.company(u.kind,group.position.x,group.position.z,group.rotation.y,this.time,moving,color,(x,z)=>this.landscape.surfaceHeight(x,z));
  }
  this.soldiers.finish();this.villagers.begin(this.routes.length);
  this.routes.forEach((route,i)=>{const p=villagerPose(route,this.time);this.villagers.person(i,p.x,this.landscape.height(p.x,p.y),p.y,p.yaw,this.time,p.moving&&!!running,route.variant,'#aaa')});this.villagers.finish();
  for(const b of this.view?.buildings??[]){if(b.operating!=='working')continue;const parts=this.meshes.get(b.id)?.userData.animatedParts;const blades=parts?.windmill as THREE.Object3D|undefined;if(blades)blades.rotation.z=this.time*.65;const wheel=parts?.waterwheel as THREE.Object3D|undefined;if(wheel)wheel.rotation.z=this.time*.5;const pump=parts?.pumpjack as THREE.Object3D|undefined;if(pump)pump.rotation.z=Math.sin(this.time*.8)*.2}
  if(running)for(const animals of this.animalMixers.values())for(const {mixer}of animals)mixer.update(dt*(this.view?.speed??1));
  this.renderer.render(this.scene,this.camera);
 }
 dispose(){document.removeEventListener('visibilitychange',this.visibilityListener);this.releaseTextures();
  this.disposed=true;this.renderer.setAnimationLoop(null);this.observer.disconnect();for(const {type,fn}of this.listeners)this.renderer.domElement.removeEventListener(type,fn);
  for(const id of this.animalMixers.keys())this.stopAnimals(id);releaseModel(this.scene);this.models.dispose();this.landscape.terrain.geometry.dispose();this.landscape.shore.dispose();this.roadMaps.forEach(t=>t.dispose());this.renderer.dispose();this.renderer.domElement.remove();
 }
}
