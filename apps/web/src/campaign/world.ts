import {fitHarborPier,harborPierAsset,type PierPlacement} from './harborScene';
import {FestivalLife} from './FestivalLife.ts';
import {advanceVessel,type VesselPose} from './vesselMotion.ts';
import {HarborLife} from './HarborLife.ts';
import {CitizenCrowd} from './CitizenCrowd.ts';
import {buildingGround,groundKind,civicCourtyard} from './paving.ts';
import {graphicsPreset,reduceModelPolygons,type GraphicsOptions,type Quality} from './graphics.ts';
import {fitGeneratedUnit} from './meshyRendering.ts';
import {articulatedWindmill,WELL_VISUAL_SCALE} from './movingBuildings.ts';
import {fitImportedFishingBoat,fitImportedWaterfront} from './importedModels.ts';
import {WorldLoading} from './WorldLoading';
import {nextPaint,type LoadProgress} from './loading';
import {FARM_ANIMALS} from './farmAnimals.ts';
import {retainSurfaceTextures,seasonAt,applySeason,snowCapped} from './materials.ts';
import {Snowfall} from './weather.ts';
import {Wildlife} from './wildlife.ts';
import {LakeWaters} from './lakeWater.ts';
import {ShotEffects,PirateDefences,fitImportedPirateShip} from './navalCombat.ts';
import {PirateCrew} from './pirateCrew.ts';
import type {Lake} from '../../../../packages/content/src/lakes.ts';
import {MilitaryRenderer,artilleryModel} from './military';
import {touchMetrics,touchCamera,zoomDistance,type TouchPoint,type TouchMetrics} from './touchCamera';
import {cameraOffset,cameraPan,orbitStep} from './camera';
import {modularBuilding,modularFence} from './modular';
import * as THREE from 'three';
import {buildingSize,BUILDINGS,GOVERNMENT_AGENCY_ENVELOPES,UNITS} from '../../../../packages/content/src/index.ts';
import {deposits,isLand,islandAt,mapWidth,mapHeight,type MapId,type Point} from '../../../../packages/content/src/maps.ts';
import {buildingTransform,foundingSiteError,previewPlacementError} from '../../../../packages/simulation/src/planning.ts';
import {isRoad,roadLine} from '../../../../packages/simulation/src/roads.ts';
import type {BuildingState,PlayerView,CompanyState} from '../../../../packages/simulation/src/types.ts';
import {ModelLibrary,merchantShip,releaseModel} from './models';
import {heraldryFor} from '../../../../packages/content/src/heraldry.ts';
import {territoryModel} from './territory';
import {animatedFlag,flagWind,installFlagBody} from './heraldry';
import {fitRoadLantern,animateBazaar} from './dominionScenes.ts';
import {civicCenter,residenceModel,mainStructureModel,buildingDress,constructionSite} from './architecture';
import {TerrainScenery} from './scenery';
import {waterfront,jettyPath,loadHarborKit,PIER_DECK,type HarborKit} from './waterfront';
import {Landscape,FogLayer,oceanMesh,oceanHeight,SEA_LEVEL,roadTexture,roadSurfaceGeometry} from './environment';
import {fogFor} from './fog';
import {attachBuildingEffects,updateBuildingEffects} from './buildingEffects.ts';
/** While an agency is being enlarged its last finished level stays standing; the next model appears only when the work is complete. */
const agencyStage=(b:BuildingState)=>b.kind==='government_agency'&&b.construction&&b.level>1?b.level-1:b.level;
function fitAgency(fitted:THREE.Group,stage:number){const content=new THREE.Group();content.add(fitted);content.userData.agencyLevel=stage;content.userData.standingDuringUpgrade=stage>0;return content}
import {PeopleBatch,villagerRoutes,villagerPose,type VillagerRoute} from './people';
export interface WorldCallbacks {
 click(point:Point,entityId:string|null,shift:boolean):void;
 order(point:Point,entityId:string|null,shift:boolean):void;
 select(ids:string[]):void;
 placement(issue:string):void;
 camera?(degrees:number):void;
 zoom?(percent:number):void;
 loading?(progress:LoadProgress):void;
 road(tiles:Point[],kind:'dirt_road'|'paved_road'|'cobblestone_road'|'concrete_road'):void;
}
export class CampaignWorld {
 private loading=new WorldLoading(p=>{if(!this.prepared||p.stage==='ready')this.cb.loading?.(p)});private releaseTextures=retainSurfaceTextures(this.loading.manager);private assetJobs:Promise<unknown>[]=[];private prepared=false;private visibilityListener=()=>{if(!this.prepared||this.disposed)return;this.previousFrame=0;this.renderer.setAnimationLoop(document.hidden?null:time=>this.frame(time))};
 private scene=new THREE.Scene();private camera=new THREE.PerspectiveCamera(45,1,.5,3000);private renderer:THREE.WebGLRenderer;private sun:THREE.DirectionalLight;private sky!:THREE.HemisphereLight;private snowfall!:Snowfall;
 private target=new THREE.Vector3(260,0,200);private zoom=100;private cameraAngle=0;private cameraTargetAngle=0;private meshes=new Map<string,THREE.Group>();private unitMeshes=new Map<string,THREE.Group>();
 private animalMixers=new Map<string,{root:THREE.Group;mixer:THREE.AnimationMixer}[]>();
 private importedBoats=new Map<string,{boat:THREE.Group;waterline:number}>();
 private view:PlayerView|null=null;private movementTargets=new Map<string,Point>();private ray=new THREE.Raycaster();private plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);private point=new THREE.Vector3();private pointer=new THREE.Vector2();
 private observer:ResizeObserver;private keys=new Map<string,string>();private selected=new Set<string>();
 private touches=new Map<number,TouchPoint>();private touchCameraActive=false;private pinch:{metrics:TouchMetrics;distance:number;angle:number;target:THREE.Vector3}|null=null;
 private drag:{x:number;y:number;button:number;target:THREE.Vector3;angle:number;start:Point|null;moved:boolean}|null=null;
 private listeners:{type:string;fn:EventListener}[]=[];private ghost:THREE.Mesh;private ghostModel:THREE.Group|null=null;private ghostQuay:THREE.Group|null=null;private ghostQuayKey='';private ghostKind:string|null=null;private harborKit:HarborKit|null=null;private wildlife!:Wildlife;private wildlifeRevision=-1;private sourceView:PlayerView|null=null;private ghostMaterial=new THREE.MeshStandardMaterial({color:'#a6d68c',transparent:true,opacity:.6,depthWrite:false,roughness:1});private roadGhost:THREE.InstancedMesh;private stroke:Point[]=[];
 private time=0;private previousFrame=0;private buildKind:string|null=null;private placementSettlementId='';private high:boolean;private orientation=0;
 private pirateBase=new THREE.Group();private pirateBaseKey='';private shotEffects=new ShotEffects();private pirateDefences=new PirateDefences();private pirateCrew=new PirateCrew();
 private claimMeshes=new Map<string,THREE.Group>();private treeTopology='';
 private landscape:Landscape;private lakeWaters!:LakeWaters;private scenery:TerrainScenery;private resourceMarks=new THREE.Group();private warehouseAreas=new THREE.Group();private warehouseTopology='';private ocean:THREE.Mesh;private fog:FogLayer;private models:ModelLibrary;private roadMaps=[roadTexture('dirt',this.loading.manager),roadTexture('stone',this.loading.manager),roadTexture('concrete',this.loading.manager),roadTexture('cobblestone',this.loading.manager)];
 private festivalLife=new FestivalLife();private harborLife=new HarborLife();private citizens=new CitizenCrowd(96);private villagers:PeopleBatch;private soldiers=new MilitaryRenderer(640);private routes:VillagerRoute[]=[];private peopleTopology='';private walkRoads=new Set<string>();private walkSquares:{x:number;y:number;w:number;d:number;height:number}[]=[];private disposed=false;
 constructor(private host:HTMLElement,private map:MapId,private cb:WorldCallbacks,quality='high',private seed=0,options:GraphicsOptions=graphicsPreset(quality),private lakes:Lake[]=[]) {
  this.high=quality==='high';this.models=new ModelLibrary(this.loading.manager,quality as Quality,options.textureDetail);this.villagers=new PeopleBatch(96,false);const shadows=options.shadows;
  this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,options.resolution));this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.shadowMap.enabled=shadows;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.host.append(this.renderer.domElement);this.renderer.domElement.setAttribute('aria-label','Campaign map');this.renderer.domElement.setAttribute('role','img');
  this.scene.background=new THREE.Color('#234951');this.sky=new THREE.HemisphereLight('#fff2d0','#233e49',2.2);this.scene.add(this.sky);this.snowfall=new Snowfall(3600);this.scene.add(this.snowfall.points);const sun=new THREE.DirectionalLight('#fff2d5',2.4);sun.position.set(-200,400,100);sun.castShadow=shadows;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.near=1;sun.shadow.camera.far=350;sun.shadow.bias=-.0005;sun.shadow.normalBias=.04;this.sun=sun;this.scene.add(sun,sun.target);
  this.landscape=new Landscape(map,seed,lakes);this.lakeWaters=new LakeWaters(this.landscape,this.high);this.scene.add(this.lakeWaters.group);
  // Harbour paving and cargo come from a shared kit; quays placed before it arrives are rebuilt once it has.
  this.trackAsset(loadHarborKit(name=>this.models.load(name)).then(kit=>{if(!kit||this.disposed)return;this.harborKit=kit;for(const b of this.view?.buildings??[])if(BUILDINGS[b.kind]?.coastal)this.keys.delete(b.id);if(this.sourceView)this.update(this.sourceView)}).catch(()=>{/* Plain stone and timber quays remain. */}));
  this.wildlife=new Wildlife(this.landscape,seed,this.high);this.scene.add(this.wildlife.group);// Herds are ambience: they arrive when their models do and never hold up the loading screen.
  void Promise.allSettled(this.wildlife.populate(kind=>this.models.animal(kind)));this.fog=new FogLayer(this.landscape);this.scenery=new TerrainScenery(this.landscape,this.high);this.trackAsset(reduceModelPolygons(this.scenery.group,quality as Quality,true,()=>!this.disposed).then(()=>this.disposed?undefined:this.scenery.populateSupplied(id=>this.models.extraPart(id),()=>!this.disposed)).catch(()=>{/* Textured procedural rocks remain if a supplied file cannot load. */}));this.scene.add(this.scenery.group,this.resourceMarks,this.warehouseAreas,this.pirateBase,this.pirateCrew.group,this.pirateDefences.group,this.shotEffects.group);this.pirateDefences.group.userData.entityId='pirate-cove';this.pirateDefences.group.visible=false;this.ocean=oceanMesh(this.landscape.shore,true,mapWidth(this.landscape.map),mapHeight(this.landscape.map));this.scene.add(this.festivalLife.group,this.harborLife.group,this.landscape.renderedTerrain,this.ocean,this.fog.mesh,this.villagers.group,this.citizens.group,this.soldiers.group);
  for(const d of deposits(map,seed)){const color=d.kind==='gold'?'#e9bd5b':d.kind==='gems'?'#ac8ad0':d.kind==='coal'?'#78848b':d.kind==='iron'?'#b28365':d.kind==='oil'?'#9c809d':d.kind==='copper'?'#c48b57':d.kind==='forest'?'#72a272':d.kind==='fertile'?'#d5be72':'#b1b6a3',points:THREE.Vector3[]=[];for(let i=0;i<=64;i++){const angle=i/64*Math.PI*2,x=d.x+Math.cos(angle)*d.radius,y=d.y+Math.sin(angle)*d.radius;points.push(new THREE.Vector3(x,this.landscape.height(x,y)+.18,y))}const marker=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity:.7,depthWrite:false}));marker.userData.resource=d.kind;marker.visible=false;this.resourceMarks.add(marker)}
  // The placement marker is a footprint plate with a frame showing the building's bulk; a tinted model of the building stands inside it.
  this.ghost=new THREE.Mesh(new THREE.BoxGeometry(1,.12,1),new THREE.MeshBasicMaterial({color:'#e6cb83',transparent:true,opacity:.42,depthWrite:false}));this.ghost.visible=false;
  const frame=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)),new THREE.LineBasicMaterial({color:'#e6cb83',transparent:true,opacity:.9}));frame.scale.y=2.6;frame.position.y=1.3;frame.name='placement-frame';this.ghost.add(frame);this.scene.add(this.ghost);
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
  const cancel=(e:Event)=>{const p=e as PointerEvent;this.touches.delete(p.pointerId);this.pinch=null;this.touchCameraActive=this.touches.size>0;this.drag=null;this.stroke=[];this.roadGhost.count=0;this.hideGhost()};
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
 private decorateFlagBodies(root:THREE.Object3D){
  if(!this.models.hasMeshyPart('flagpole-body'))return;
  const flags:THREE.Group[]=[];root.traverse(node=>{if(node instanceof THREE.Group&&node.userData.dynamicFlag&&!node.userData.meshyBodyRequested){node.userData.meshyBodyRequested=true;flags.push(node)}});
  for(const flag of flags)this.trackAsset(this.models.meshyPart('flagpole-body').then(model=>{if(!model)return;let ancestor:THREE.Object3D|null=flag;while(ancestor&&ancestor!==this.scene)ancestor=ancestor.parent;if(this.disposed||ancestor!==this.scene){releaseModel(model);return}installFlagBody(flag,model)}).catch(()=>{/* Keep existing hardware if the optional prop fails to load. */}));
 }
 private listen(type:string,fn:EventListener){this.renderer.domElement.addEventListener(type,fn,{passive:false});this.listeners.push({type,fn})}
 private resize(){const w=this.host.clientWidth,h=this.host.clientHeight;this.camera.aspect=w/Math.max(1,h);this.camera.updateProjectionMatrix();this.renderer.setSize(w,h)}
 private pick(e:PointerEvent){const rect=this.host.getBoundingClientRect();this.pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);this.ray.setFromCamera(this.pointer,this.camera);const hit=this.ray.intersectObject(this.landscape.terrain,false)[0];if(hit)this.point.copy(hit.point);else{this.plane.constant=.55;if(!this.ray.ray.intersectPlane(this.plane,this.point))return null}return {x:Math.floor(Math.max(0,Math.min(mapWidth(this.landscape.map)-1,this.point.x))),y:Math.floor(Math.max(0,Math.min(mapHeight(this.landscape.map)-1,this.point.z)))}}
 private issue(pos:Point){if(!this.view||!this.buildKind)return '';const founder=this.view.units.find(u=>u.nationId===this.view!.nation.id&&u.founder),settlement=this.view.settlements.find(t=>t.id===this.placementSettlementId)??this.view.settlements[0];return (founder&&!this.view.settlements.length?foundingSiteError(this.map,founder,pos,this.view.settlements,this.orientation):previewPlacementError(this.view,settlement?.id??'',this.buildKind,pos,this.orientation,this.map,this.seed,this.lakes))??''}
 private roadTool(){return this.buildKind==='dirt_road'||this.buildKind==='paved_road'||this.buildKind==='cobblestone_road'||this.buildKind==='concrete_road'}
 private preview(pos:Point){
  if(this.roadTool()){
   this.hideGhost();this.stroke=roadLine(this.drag?.button===0&&this.drag.start?this.drag.start:pos,pos);this.roadGhost.count=this.stroke.length;
   const matrix=new THREE.Matrix4(),color=new THREE.Color();let firstIssue='';
   this.stroke.forEach((p,i)=>{const existing=this.view?.buildings.some(b=>b.nationId===this.view!.nation.id&&isRoad(b.kind)&&b.x===p.x&&b.y===p.y),issue=existing?'':this.issue(p);firstIssue||=issue;matrix.makeTranslation(p.x+.5,this.landscape.surfaceHeight(p.x+.5,p.y+.5)+.2,p.y+.5);this.roadGhost.setMatrixAt(i,matrix);color.set(issue?'#e0806e':'#a6d68c');this.roadGhost.setColorAt(i,color)});
   this.roadGhost.instanceMatrix.needsUpdate=true;if(this.roadGhost.instanceColor)this.roadGhost.instanceColor.needsUpdate=true;this.cb.placement(firstIssue);return;
  }
  const issue=this.issue(pos),kind=this.buildKind!,transform=buildingTransform({kind,x:pos.x,y:pos.y,orientation:this.orientation}),tone=issue?'#e0806e':'#a6d68c';
  // The plate rests on the highest ground under the footprint so that it never sinks into a slope.
  let ground=this.landscape.surfaceHeight(transform.centerX,transform.centerZ);for(const [dx,dz]of [[0,0],[transform.width,0],[0,transform.depth],[transform.width,transform.depth]])ground=Math.max(ground,this.landscape.surfaceHeight(pos.x+dx,pos.y+dz));
  this.ghost.position.set(transform.centerX,ground+.16,transform.centerZ);this.ghost.visible=true;(this.ghost.material as THREE.MeshBasicMaterial).color.set(tone);((this.ghost.children[0] as THREE.LineSegments).material as THREE.LineBasicMaterial).color.set(tone);this.ghostMaterial.color.set(issue?'#f0a493':'#cdeeb6');
  if(this.ghostModel){this.ghostModel.visible=true;this.ghostModel.position.set(transform.centerX,this.landscape.surfaceHeight(transform.centerX,transform.centerZ)+.08,transform.centerZ);this.ghostModel.rotation.y=transform.rotationY}
  // A waterfront building shows where its quay and jetties will reach before it is placed.
  const quayKey=issue||!BUILDINGS[kind].coastal?'':`${kind}:${pos.x}:${pos.y}:${this.orientation}`;
  if(quayKey!==this.ghostQuayKey){this.ghostQuayKey=quayKey;if(this.ghostQuay){this.scene.remove(this.ghostQuay);releaseModel(this.ghostQuay);this.ghostQuay=null}
   if(quayKey){const quay=waterfront(this.map,{kind,x:pos.x,y:pos.y,orientation:this.orientation},this.harborKit,this.jettyClear({id:'',kind,x:pos.x,y:pos.y,orientation:this.orientation}),ground+.08);if(quay){quay.traverse(node=>{if(node instanceof THREE.Mesh){(node.material as THREE.Material).dispose();node.material=this.ghostMaterial;node.castShadow=false;node.userData.sharedResource=false}});quay.position.set(transform.centerX,0,transform.centerZ);this.ghostQuay=quay;this.scene.add(quay)}}}
  if(this.ghostQuay)this.ghostQuay.visible=true;
  this.cb.placement(issue);
 }
 private reportCamera(){this.cb.camera?.(Math.round((this.cameraTargetAngle*180/Math.PI%360+360)%360))}
 private startPinch(){const metrics=touchMetrics([...this.touches.values()]);if(!metrics)return;this.pinch={metrics,distance:this.zoom,angle:this.cameraAngle,target:this.target.clone()};this.touchCameraActive=true;this.drag=null;this.stroke=[];this.roadGhost.count=0;this.hideGhost();this.cb.placement('')}
 zoomCamera(factor:number){this.zoom=zoomDistance(this.zoom,factor);this.cb.zoom?.(Math.round(10000/this.zoom))}
 private pointerUp(p:PointerEvent){
  const start=this.drag,pos=this.pick(p);if(!start)return;
  if(this.roadTool()&&start.button===0&&pos){this.preview(pos);const tiles=this.stroke;this.drag=null;this.cb.road(tiles,this.buildKind as 'dirt_road'|'paved_road'|'cobblestone_road'|'concrete_road');return}
  this.drag=null;const dist=Math.hypot(p.clientX-start.x,p.clientY-start.y);
  if(start.moved||dist>(p.pointerType==='touch'?8:6)){if(p.shiftKey&&start.button===0){const ids:string[]=[],rect=this.host.getBoundingClientRect();for(const u of this.view?.units??[])if(u.nationId===this.view?.nation.id&&!u.embarkedOn){const point=new THREE.Vector3(u.x,this.landscape.height(u.x,u.y)+1,u.y).project(this.camera),x=(point.x+1)*rect.width/2+rect.left,y=(1-point.y)*rect.height/2+rect.top;if(x>=Math.min(start.x,p.clientX)&&x<=Math.max(start.x,p.clientX)&&y>=Math.min(start.y,p.clientY)&&y<=Math.max(start.y,p.clientY))ids.push(u.id)}this.cb.select(ids)}return}
  if(start.button===1||!pos)return;const hits=this.ray.intersectObjects([...this.meshes.values(),...this.unitMeshes.values(),this.pirateBase,this.pirateDefences.group].filter(g=>g.visible),true);let id:string|null=null;
  for(const hit of hits){let obj:THREE.Object3D|null=hit.object;while(obj){if(obj.userData.entityId){id=obj.userData.entityId;break}obj=obj.parent}if(id)break}
  const touchOrder=p.pointerType==='touch'&&!this.buildKind&&this.selected.size>0&&!this.view?.units.some(u=>u.id===id&&u.nationId===this.view?.nation.id);
  if(start.button===2||touchOrder)this.cb.order(pos,id,p.shiftKey);else this.cb.click(pos,id,p.shiftKey);
 }
 rotateCamera(direction:-1|1){this.cameraTargetAngle+=direction*Math.PI/4;this.cb.camera?.(Math.round((this.cameraTargetAngle*180/Math.PI%360+360)%360))}
 resetCamera(){this.cameraTargetAngle=0;this.cb.camera?.(0)}
 center(p:Point){this.target.set(p.x,0,p.y)}
 /** Authoring and capture tools frame an exact view; play never calls this. */
 /** Review and capture camera. `tilt` below 1 lowers the camera towards the horizon for cinematic stills; play always uses 1. */
 private inspectTilt=1;private inspectHeight=0;
 inspect(view:{x:number;y:number;zoom?:number;angle?:number;tilt?:number;focusHeight?:number}){this.target.set(view.x,0,view.y);if(view.zoom)this.zoom=view.zoom;if(view.angle!==undefined)this.cameraAngle=this.cameraTargetAngle=view.angle;this.inspectTilt=THREE.MathUtils.clamp(view.tilt??1,.25,1);this.inspectHeight=THREE.MathUtils.clamp(view.focusHeight??0,0,20)}
 focusResource(kind:string){
  const view=this.view,settlement=view?.settlements.find(s=>s.id===this.placementSettlementId)??view?.settlements[0];if(!view||!settlement)return;
  const allocation=BUILDINGS[kind]?.recipe?.allocation,candidates=allocation==='fish'?view.buildings.filter(b=>b.settlementId===settlement.id&&b.kind==='trading_harbor'):allocation?deposits(this.map,this.seed).filter(d=>d.kind===allocation&&islandAt(this.map,d.x,d.y)===islandAt(this.map,settlement.x,settlement.y)):[settlement];
  candidates.sort((a,b)=>Math.hypot(a.x-settlement.x,a.y-settlement.y)-Math.hypot(b.x-settlement.x,b.y-settlement.y));
  for(const candidate of candidates)for(let radius=0;radius<=40;radius+=2)for(let angle=0;angle<Math.PI*2;angle+=Math.PI/8){const p={x:Math.floor(candidate.x+Math.cos(angle)*radius),y:Math.floor(candidate.y+Math.sin(angle)*radius)};const issue=previewPlacementError(view,settlement.id,kind,p,this.orientation,this.map,this.seed);if(!issue||issue==='error.stock'||issue==='error.gold'){this.center(p);this.preview(p);return}}
  if(allocation&&candidates[0]){this.center(candidates[0]);this.preview(candidates[0]);this.cb.placement('error.territory')}else this.cb.placement(allocation?'error.deposit':'error.terrain');
 }
 setTool(kind:string|null,orientation:number,settlementId=''){const changed=kind!==this.buildKind||settlementId!==this.placementSettlementId;this.buildKind=kind;this.warehouseAreas.visible=!!kind;for(const marker of this.resourceMarks.children)marker.visible=!!kind&&marker.userData.resource===BUILDINGS[kind]?.recipe?.allocation;this.orientation=orientation;this.placementSettlementId=settlementId;this.hideGhost();this.roadGhost.count=0;this.cb.placement('');if(kind!==this.ghostKind){this.ghostKind=kind;this.stageGhost(kind)}if(kind){const size=BUILDINGS[kind].size;this.ghost.scale.set(size[orientation?1:0],1,size[orientation?0:1]);if(changed&&['town_hall','general_store','marketplace'].includes(kind))this.focusResource(kind)}}
 /** A jetty is only built where no other building or earlier jetty stands in its way; the quay itself is always drawn. */
 private jettyClear(b:{id:string;kind:string;x:number;y:number;orientation:number}){
  const path=jettyPath(this.map,b);if(!path.length)return true;
  const mine=new Set(path.map(p=>p.x+','+p.y));
  for(const other of this.sourceView?.buildings??[]){
   if(other.id===b.id||isRoad(other.kind))continue;const size=buildingSize(other),w=size[other.orientation?1:0],d=size[other.orientation?0:1];
   if(path.some(p=>p.x>=other.x&&p.x<other.x+w&&p.y>=other.y&&p.y<other.y+d))return false;
   // Of two jetties that would cross, the building that was founded first keeps its own.
   if(BUILDINGS[other.kind].coastal&&(!b.id||other.id<b.id)&&jettyPath(this.map,other).some(p=>mine.has(p.x+','+p.y)))return false;
  }
  return true;
 }
 private hideGhost(){this.ghost.visible=false;if(this.ghostModel)this.ghostModel.visible=false;if(this.ghostQuay)this.ghostQuay.visible=false}
 /** Builds the tinted stand-in shown while a building is being placed, from the same parts as the finished building. */
 private stageGhost(kind:string|null){
  if(this.ghostModel){this.scene.remove(this.ghostModel);this.ghostModel.traverse(node=>{if(node instanceof THREE.Mesh&&node.userData.ghostOwnsGeometry)node.geometry.dispose()});this.ghostModel=null}
  if(this.ghostQuay){this.scene.remove(this.ghostQuay);releaseModel(this.ghostQuay);this.ghostQuay=null}this.ghostQuayKey='';
  if(!kind||isRoad(kind)||!BUILDINGS[kind])return;
  const size=BUILDINGS[kind].size,flag=heraldryFor(this.view?.publicNations.find(n=>n.id===this.view!.nation.id)??{color:'#547b55'});
  const model=modularBuilding(kind,1,0,flag)??mainStructureModel(kind,1,flag)??(kind==='residence'?this.models.normalize(residenceModel(1,0,flag),size[0],size[1]):this.models.normalize(this.models.fallback(kind),size[0],size[1]));
  if(kind==='well')model.scale.multiplyScalar(WELL_VISUAL_SCALE);const group=new THREE.Group();group.add(model);group.name='placement-model';group.visible=false;
  group.traverse(node=>{if(!(node instanceof THREE.Mesh))return;node.userData.ghostOwnsGeometry=!node.userData.sharedResource;if(!node.userData.sharedResource)for(const material of Array.isArray(node.material)?node.material:[node.material])material.dispose();node.material=this.ghostMaterial;node.castShadow=node.receiveShadow=false;node.userData.sharedResource=true;node.userData.entityId=undefined});
  this.ghostModel=group;this.scene.add(group);
 }
 select(ids:string[]){this.selected=new Set(ids)}
 movement(units:({id:string}&Point)[]){for(const u of units)this.movementTargets.set(u.id,u)}
 private stopAnimals(id:string){for(const {root,mixer}of this.animalMixers.get(id)??[]){mixer.stopAllAction();mixer.uncacheRoot(mixer.getRoot());root.traverse(o=>{if(o instanceof THREE.SkinnedMesh)o.skeleton.dispose()})}this.animalMixers.delete(id)}
 private stopUnit(group:THREE.Group){
  const animation=group.userData.meshyAnimation as {mixer:THREE.AnimationMixer;root:THREE.Group}|undefined;if(animation){animation.mixer.stopAllAction();animation.mixer.uncacheRoot(animation.root)}
  const skeletons=new Set<THREE.Skeleton>();group.traverse(node=>{if(node instanceof THREE.SkinnedMesh)skeletons.add(node.skeleton)});for(const skeleton of skeletons)skeleton.dispose();
 }
 /** Every pirate vessel, built or captured, sails under the supplied black-and-red ship. */
 private loadPirateShip(unit:CompanyState,group:THREE.Group,key:string){
  this.trackAsset(this.models.importedProp('pirate-ship').then(model=>{
   if(!model)return;if(this.disposed||this.unitMeshes.get(unit.id)!==group||group.userData.modelKey!==key){releaseModel(model);return}
   const fallback=group.getObjectByName('unit-fallback'),wake=group.userData.wake as THREE.Object3D|undefined;if(wake)group.add(wake);if(fallback)fallback.visible=false;
   const ship=fitImportedPirateShip(model);group.add(ship);group.userData.meshyModel=ship;
  }).catch(()=>{/* The procedural cutter remains if the supplied ship cannot load. */}));
 }
 private loadMeshyUnit(unit:CompanyState,group:THREE.Group,key:string,flag:Parameters<typeof animatedFlag>[0]){
  if(!this.models.hasMeshyUnit(unit.kind))return;
  this.trackAsset(this.models.meshyUnit(unit.kind).then(asset=>{
   if(!asset)return;if(this.disposed||this.unitMeshes.get(unit.id)!==group||group.userData.modelKey!==key){this.stopUnit(asset.model);releaseModel(asset.model);return}
   const content=fitGeneratedUnit(asset.model,unit.kind),ship=!!UNITS[unit.kind]?.ship,artillery=['field_guns','siege_battery','armored_howitzer'].includes(unit.kind),fallback=group.getObjectByName('unit-fallback');
   if((ship||unit.kind==='caravan'||artillery)&&fallback){const wake=group.userData.wake as THREE.Object3D|undefined;if(wake)group.add(wake);fallback.visible=false;const standard=animatedFlag(flag,ship?2.5:.7);standard.position.set(ship?0:-1,ship?1:0,ship?-2:0);group.add(standard)}
   group.add(content);group.userData.meshyModel=content;this.decorateFlagBodies(group);
   if(asset.animations.length){const mixer=new THREE.AnimationMixer(asset.model),action=mixer.clipAction(asset.animations[0]);action.play();mixer.update(0);group.userData.meshyAnimation={root:asset.model,mixer,action}}
  }).catch(()=>{/* Existing instanced soldiers and procedural vessels remain available. */}));
 }
 private installBuilding(b:BuildingState,key:string,content:THREE.Group){
  if(this.disposed||this.keys.get(b.id)!==key){releaseModel(content);return}
  const previous=this.meshes.get(b.id);if(previous){this.stopAnimals(b.id);this.importedBoats.delete(b.id);this.scene.remove(previous);releaseModel(previous)}
  const transform=buildingTransform(b),group=new THREE.Group(),nation=this.view?.publicNations.find(n=>n.id===b.nationId),flag=heraldryFor(nation??{color:'#547b55'});let visual=content.userData.styled?content:buildingDress(content,b,flag);if(b.kind==='well'&&!content.userData.meshy)visual.scale.multiplyScalar(WELL_VISUAL_SCALE);if(b.construction&&!isRoad(b.kind)&&!content.userData.standingDuringUpgrade)visual=constructionSite(b,visual);if(!content.userData.modular&&(BUILDINGS[b.kind].recipe?.crop||['sheep_farm','cattle_farm'].includes(b.kind))){const fence=modularFence(transform.width*.95,transform.depth*.95);visual.add(fence)}if(b.kind==='town_hall'&&!content.userData.meshy)visual.scale.multiplyScalar(1.1);group.add(visual);if(b.kind==='trading_harbor')group.add(buildingGround('shore',buildingSize(b)[0],buildingSize(b)[1],b.x*31+b.y*17));if(!isRoad(b.kind)&&!BUILDINGS[b.kind].coastal&&!['town_square','hedge','statue','fountain'].includes(b.kind))group.add(buildingGround(b.kind==='bazaar_square'?'cobble':groundKind(b.kind,BUILDINGS[b.kind].category,!!BUILDINGS[b.kind].recipe?.crop),...buildingSize(b),b.x*31+b.y*17));if(b.paving)group.add(civicCourtyard(...buildingSize(b),b.paving));group.position.set(transform.centerX,this.landscape.surfaceHeight(transform.centerX,transform.centerZ)+.08,transform.centerZ);group.rotation.y=isRoad(b.kind)?0:transform.rotationY;
  // Quays and jetties are laid out in map axes and at sea-level heights, so they undo the building's own turn and lift.
  const quay=waterfront(this.map,b,this.harborKit,this.jettyClear(b),group.position.y);if(quay){quay.rotation.y=-group.rotation.y;quay.position.y=-group.position.y;group.add(quay);if(group.position.y<PIER_DECK){visual.position.y+=PIER_DECK-group.position.y}}
  const pier=quay?.userData.suppliedPier as PierPlacement|undefined;if(quay&&pier&&b.kind==='trading_harbor'&&!b.construction&&b.health>0)this.trackAsset(this.models.extraPart(harborPierAsset(b.level)).then(model=>{if(!model)return;if(this.disposed||this.meshes.get(b.id)!==group){releaseModel(model);return}const fitted=fitHarborPier(model,pier);fitted.userData.sourceModel=harborPierAsset(b.level);quay.add(fitted);const fallback=quay.getObjectByName('harbor-head-fallback');if(fallback)fallback.visible=false}).catch(()=>{/* The existing plank head remains if the supplied pier cannot load. */}));
  // Both fingers are the supplied long pier, laid from the shore to the head.
  const fingerPlaces=quay?.userData.suppliedFingers as PierPlacement[]|undefined;if(quay&&fingerPlaces?.length&&b.kind==='trading_harbor'&&!b.construction&&b.health>0)this.trackAsset(Promise.all(fingerPlaces.map(()=>this.models.extraPart('lanternlit-harbor-pier'))).then(models=>{if(models.some(m=>!m)||this.disposed||this.meshes.get(b.id)!==group){for(const m of models)if(m)releaseModel(m);return}models.forEach((model,i)=>{const fitted=fitHarborPier(model!,fingerPlaces[i]);fitted.name='supplied-harbor-finger';fitted.userData.sourceModel='lanternlit-harbor-pier';quay.add(fitted)});const fallback=quay.getObjectByName('harbor-finger-fallback');if(fallback)fallback.visible=false}).catch(()=>{/* The plank fingers remain if the supplied pier cannot load. */}));
  const marker=quay?.getObjectByName('moored-boat');if(quay&&marker&&!b.construction&&b.health>0)this.trackAsset(this.models.importedProp('fishing-boat').then(model=>{
   if(!model)return;if(this.disposed||this.meshes.get(b.id)!==group){releaseModel(model);return}const boat=fitImportedFishingBoat(model);boat.position.copy(marker.position);boat.position.y=SEA_LEVEL-.13;boat.rotation.copy(marker.rotation);marker.visible=false;quay.add(boat);this.importedBoats.set(b.id,{boat,waterline:boat.position.y});
  }).catch(()=>{/* The small procedural boat remains available if the supplied asset cannot load. */}));
  if(b.kind==='railway'){
   visual.updateMatrixWorld(true);const p=new THREE.Vector3(),base=this.landscape.surfaceHeight(transform.centerX,transform.centerZ);visual.traverse(node=>{if(!(node instanceof THREE.Mesh))return;const positions=node.geometry.attributes.position,inverse=node.matrixWorld.clone().invert();for(let i=0;i<positions.count;i++){p.fromBufferAttribute(positions,i).applyMatrix4(node.matrixWorld);p.y+=this.landscape.surfaceHeight(transform.centerX+p.x,transform.centerZ+p.z)-base;p.applyMatrix4(inverse);positions.setXYZ(i,p.x,p.y,p.z)}positions.needsUpdate=true;node.geometry.computeVertexNormals()});
  }
  // Roofs, decks and yards of every building gather snow in winter, whatever kit the model came from.
  group.traverse(node=>{if(node instanceof THREE.Mesh)for(const material of Array.isArray(node.material)?node.material:[node.material])if(material instanceof THREE.MeshStandardMaterial&&!material.userData.snowCapped&&!material.transparent){snowCapped(material,.85);material.needsUpdate=true}});
  if(!b.construction&&b.health>0)attachBuildingEffects(group,visual,b.kind);
  if(b.health<=0)group.scale.y=.15;group.userData.entityId=b.id;group.userData.workingHarbor=b.kind==='trading_harbor'&&!b.construction&&b.health>0&&b.enabled;group.userData.animatedParts={windmill:group.getObjectByName('windmill'),waterwheel:group.getObjectByName('waterwheel'),pumpjack:group.getObjectByName('pumpjack'),bazaar:group.getObjectByName('bazaar-square')};this.meshes.set(b.id,group);this.scene.add(group);this.decorateFlagBodies(group);if(b.kind==='trading_harbor')this.harborLife.setHarbors([...this.meshes.values()]);
  if(b.roadLights&&isRoad(b.kind)&&!b.construction)this.trackAsset(this.models.roadLantern().then(model=>{if(!model)return;if(this.disposed||this.meshes.get(b.id)!==group){releaseModel(model);return}const lantern=fitRoadLantern(model);lantern.position.set(.3,.055,.12);group.add(lantern)}).catch(()=>{}));
  if(!b.construction&&FARM_ANIMALS[b.kind]){
   const definition=FARM_ANIMALS[b.kind],kind=definition.kind,count=definition.high;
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
  this.sourceView=view;const pirates=view.world?.pirates;
  // Pirate actors are separate from player nations and never occupy a lobby seat.
  view={...view,units:[...view.units,...(pirates?.ships??[])]};this.view=view;
  if(pirates)this.pirateDefences.sync(pirates,(x,y)=>this.landscape.height(x,y));else this.pirateDefences.group.visible=false;
  // Rounds fired at sea start and end on the water; those on land follow the ground.
  this.shotEffects.sync(view.world?.shots??[],p=>isLand(this.map,p.x,p.y)?this.landscape.height(p.x,p.y):null);
  const pirateKey=pirates?.revealed?String(pirates.defeated):'';
  this.pirateBase.visible=!!pirates?.revealed;this.pirateCrew.group.visible=!!pirates?.revealed&&!pirates.defeated;
  if(pirates?.revealed&&this.pirateBaseKey!==pirateKey){
   this.pirateBaseKey=pirateKey;releaseModel(this.pirateBase);this.pirateBase.clear();this.pirateBase.userData.entityId='pirate-cove';
   const wood=new THREE.MeshStandardMaterial({color:'#614b36',roughness:1}),roof=new THREE.MeshStandardMaterial({color:'#394c40',roughness:1});
   const box=(w:number,h:number,d:number,x:number,y:number,z:number,material:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y+h/2,z);mesh.castShadow=true;this.pirateBase.add(mesh)};
   box(10,5,7,0,0,0,wood);box(11,1,8,0,5,0,roof);box(3,11,3,-9,0,-5,wood);box(5,1,5,-9,11,-5,roof);
   for(let i=0;i<28;i++){const a=i/28*Math.PI*2;box(.7,3,.7,Math.cos(a)*14,0,Math.sin(a)*14,wood)}
   box(4,.6,12,0,0,18,wood);const flag=animatedFlag(heraldryFor({color:'#773d3e'}),5);flag.position.set(-9,12,-5);this.pirateBase.add(flag);
   // The island model stands a little into the sea, so the water washes its modelled beach and floats its boats.
   this.pirateBase.position.set(pirates.x,SEA_LEVEL-.12,pirates.y);this.pirateBase.scale.y=pirates.defeated?.18:1;
   if(this.models.hasMeshyWorld('pirate-cove'))this.trackAsset(this.models.meshyWorld('pirate-cove').then(model=>{if(!model)return;if(this.disposed||this.pirateBaseKey!==pirateKey){releaseModel(model);return}releaseModel(this.pirateBase);this.pirateBase.clear();this.pirateBase.add(this.models.normalize(model,28,28));if(!pirates.defeated)void this.pirateCrew.station(this.models,this.pirateBase,SEA_LEVEL).catch(()=>{})}).catch(()=>{}));
  }
  const warehouses=view.buildings.filter(b=>b.nationId===view.nation.id&&b.kind==='warehouse'&&!b.construction&&b.enabled&&b.health>0),warehouseKey=warehouses.map(b=>`${b.id}:${b.x}:${b.y}`).join('|');
  if(warehouseKey!==this.warehouseTopology){this.warehouseTopology=warehouseKey;releaseModel(this.warehouseAreas);this.warehouseAreas.clear();for(const b of warehouses){const points:THREE.Vector3[]=[];for(let i=0;i<=96;i++){const a=i/96*Math.PI*2,x=b.x+Math.cos(a)*32,y=b.y+Math.sin(a)*32;points.push(new THREE.Vector3(x,this.landscape.height(x,y)+.35,y))}this.warehouseAreas.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:'#edcb85',transparent:true,opacity:.7,depthWrite:false})))}}
  this.warehouseAreas.visible=!!this.buildKind;
this.landscape.setBuildings(view.buildings);this.fog.update(fogFor(view));
  const claims=view.territories??view.settlements;for(const claim of claims){const color=view.publicNations.find(n=>n.id===claim.nationId)?.color??view.nation.color,key=JSON.stringify({...claim,color}),old=this.claimMeshes.get(claim.id);if(old?.userData.claimKey===key)continue;if(old){this.scene.remove(old);releaseModel(old)}const border=territoryModel(claim,color,this.map,this.landscape);border.userData.claimKey=key;this.scene.add(border);this.claimMeshes.set(claim.id,border)}
  for(const [id,g] of this.claimMeshes)if(!claims.some(s=>s.id===id)){this.scene.remove(g);releaseModel(g);this.claimMeshes.delete(id)}
  const current=new Set<string>();
  for(const b of view.buildings){
   current.add(b.id);const nation=view.publicNations.find(n=>n.id===b.nationId),color=nation?.color??'#aaa',flag=heraldryFor(nation??{color}),flagKey=JSON.stringify(flag),key=`${b.footprint?.join('x')??'legacy'}:${b.kind}:${b.x}:${b.y}:${b.orientation}:${b.level}:${b.residenceClass}:${b.paving??''}:${b.roadLights?'lit':''}:${flagKey}:${isRoad(b.kind)?this.landscape.revision:''}:${b.construction?'construction-'+((1-b.construction.remaining/b.construction.total)<.3?0:(1-b.construction.remaining/b.construction.total)<.72?1:2):b.health<=0?'ruin':'ready'}`;
   if(this.keys.get(b.id)===key)continue;this.keys.set(b.id,key);const d=BUILDINGS[b.kind];
   if(b.kind==='dirt_road'||b.kind==='paved_road'||b.kind==='cobblestone_road'||b.kind==='concrete_road'){
    const group=new THREE.Group(),transform=buildingTransform(b),roadGeometry=roadSurfaceGeometry(this.landscape,transform.centerX,transform.centerZ,transform.width,transform.depth);const mesh=new THREE.Mesh(roadGeometry,new THREE.MeshStandardMaterial({map:this.roadMaps[b.kind==='dirt_road'?0:b.kind==='concrete_road'?2:b.kind==='cobblestone_road'?3:1],roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));mesh.rotation.x=-Math.PI/2;mesh.position.y=.035;mesh.receiveShadow=true;group.add(mesh);group.userData.styled=true;this.installBuilding(b,key,group);continue;
   }
   const modular=modularBuilding(b.kind,b.level,b.residenceClass,flag);if(modular){
    this.installBuilding(b,key,modular);
    if(b.kind==='flour_mill'&&this.models.hasMeshyPart('windmill-body'))this.trackAsset(this.models.meshyPart('windmill-body').then(model=>{if(model)this.installBuilding(b,key,articulatedWindmill(model,d.size[0],d.size[1]))}).catch(()=>{}));
    // Waterwheels and pumps retain their existing articulated parts.
    else if((this.models.hasDominionBuilding(b.kind,b.level,b.residenceClass)||(b.kind==='trading_harbor'&&b.level>1)||b.level===1||['statue','fountain','town_square','flowering_bush','arcade_plaza'].includes(b.kind))&&(this.models.hasDominionBuilding(b.kind,b.level,b.residenceClass)||b.kind!=='residence'||b.residenceClass===0)&&this.models.hasMeshyBuilding(b.kind)&&!['flour_mill','paper_mill','oil_well'].includes(b.kind))this.trackAsset(this.models.meshyBuilding(b.kind,agencyStage(b),b.residenceClass,(b.x*31+b.y*17)>>>0).then(model=>{
     if(!model)return;const content=b.kind==='government_agency'?fitAgency(this.models.normalize(model,...GOVERNMENT_AGENCY_ENVELOPES[agencyStage(b)-1]),agencyStage(b)):(model.userData.importedMeshy||model.userData.shoreFacing)&&d.coastal?fitImportedWaterfront(model,this.map,b):new THREE.Group();if(!content.children.length)content.add(this.models.normalize(model,buildingSize(b)[0]*(model.userData.fitScale??1),buildingSize(b)[1]*(model.userData.fitScale??1)));content.userData.styled=true;content.userData.meshy=true;content.userData.modular=true;
     if(['town_hall','bank','palace','parliament','barracks','military_academy'].includes(b.kind)){const standard=animatedFlag(flag,2.2);standard.position.set(d.size[0]*.38,0,d.size[1]*.3);content.add(standard)}
     this.installBuilding(b,key,content);
    }).catch(()=>{/* The complete procedural building stays available if a downloaded model cannot load. */}));
    continue;
   }
   const main=mainStructureModel(b.kind,b.level,flag);if(main){main.userData.styled=true;this.installBuilding(b,key,main);continue}
   if(['town_hall','palace','flagpole','residence'].includes(b.kind)){const content=b.kind==='flagpole'?animatedFlag(flag,4.5,true):b.kind==='residence'?this.models.normalize(residenceModel(b.level,b.residenceClass,flag),d.size[0],d.size[1]):civicCenter(flag,b.level,b.kind==='palace');content.userData.styled=true;this.installBuilding(b,key,content);continue}
   this.installBuilding(b,key,this.models.normalize(this.models.fallback(b.kind),d.size[0],d.size[1]));
   void this.models.building(b.kind,b.residenceClass).then(model=>{if(model)this.installBuilding(b,key,this.models.normalize(model,buildingSize(b)[0]*(model.userData.fitScale??1),buildingSize(b)[1]*(model.userData.fitScale??1)))}).catch(()=>{/* The procedural model remains available offline. */});
  }
  const topology=view.buildings.map(b=>`${b.id}:${b.x}:${b.y}:${b.orientation}:${b.footprint}`).join('|');
  if(topology!==this.treeTopology){this.treeTopology=topology;this.scenery.update(view.buildings)}
  for(const [id,g]of this.meshes)if(!current.has(id)){this.stopAnimals(id);this.importedBoats.delete(id);this.scene.remove(g);releaseModel(g);this.meshes.delete(id);this.keys.delete(id)}
  for(const harbor of view.buildings.filter(b=>b.kind==='trading_harbor')){const root=this.meshes.get(harbor.id);if(root)root.userData.workingHarbor=!harbor.construction&&harbor.health>0&&harbor.enabled}
  this.harborLife.setHarbors([...this.meshes.values()]);
  const peopleTopology=topology+view.buildings.map(b=>`${b.id}:${b.kind==='residence'?Math.ceil(b.residents/3):0}:${!!b.construction}:${b.health>0}:${b.enabled}`).join('|');
  if(this.peopleTopology!==peopleTopology){this.peopleTopology=peopleTopology;this.walkRoads=new Set(view.buildings.filter(b=>['dirt_road','paved_road','cobblestone_road','concrete_road'].includes(b.kind)&&!b.construction&&b.health>0).map(b=>`${b.x},${b.y}`));this.walkSquares=view.buildings.filter(b=>b.kind==='bazaar_square'&&!b.construction&&b.health>0).map(b=>{const t=buildingTransform(b);return {x:b.x,y:b.y,w:t.width,d:t.depth,height:this.landscape.surfaceHeight(t.centerX,t.centerZ)+.141}});this.routes=villagerRoutes(view,this.villagers.capacity);if(this.routes.length)this.trackAsset(this.citizens.populate(this.models))}
  this.festivalLife.sync(view,(x,z)=>this.actorHeight(x,z),this.routes);this.trackAsset(this.festivalLife.populate(this.models));
  const unitIds=new Set(view.units.map(u=>u.id));
  for(const u of view.units){
   this.movementTargets.set(u.id,u);const nation=view.publicNations.find(n=>n.id===u.nationId),color=u.nationId==='pirates'?'#773d3e':nation?.color??'#aaa',flag=heraldryFor(nation??{color}),key=`${u.kind}:${JSON.stringify(flag)}`;
   const old=this.unitMeshes.get(u.id);if(old?.userData.modelKey===key){old.visible=!u.embarkedOn;continue}if(old){this.stopUnit(old);this.scene.remove(old);releaseModel(old)}
   const group=new THREE.Group(),fallback=new THREE.Group();fallback.name='unit-fallback';group.add(fallback);
   if(UNITS[u.kind]?.ship)fallback.add(merchantShip(color,u.kind,flag));
   else if(u.kind==='caravan'){
    const cart=new THREE.Mesh(new THREE.BoxGeometry(2.8,1.5,3.2),new THREE.MeshStandardMaterial({color:'#af8b5c',roughness:1}));cart.position.y=1.2;fallback.add(cart);
    for(const x of [-1.5,1.5])for(const z of [-1,1]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,.22,8),new THREE.MeshStandardMaterial({color:'#35302b',roughness:1}));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.45,z);fallback.add(wheel)}fallback.scale.setScalar(.25);
   }else{
    // The visible soldiers are globally instanced. This transparent proxy keeps companies selectable.
    const hit=new THREE.Mesh(new THREE.BoxGeometry(2.3,1.2,1.6),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.y=.6;fallback.add(hit);
    const standard=animatedFlag(flag,.7);standard.position.set(-1,0,0);fallback.add(standard);
    if(['field_guns','siege_battery','armored_howitzer'].includes(u.kind))fallback.add(artilleryModel(u.kind,color));
   }
   const ring=new THREE.Mesh(new THREE.RingGeometry(UNITS[u.kind]?.ship?3.5:u.kind==='caravan'?2.2:1.1,UNITS[u.kind]?.ship?4:u.kind==='caravan'?2.5:1.3,24),new THREE.MeshBasicMaterial({color:'#e9cb7c',side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.12;ring.name='selection';group.add(ring);group.position.set(u.x,UNITS[u.kind]?.ship?SEA_LEVEL:this.landscape.height(u.x,u.y),u.y);const clouds:THREE.Object3D[]=[];group.traverse(node=>{if(node.name==='funnel-smoke')clouds.push(...node.children)});group.userData={entityId:u.id,modelKey:key,selectionRing:ring,wake:group.getObjectByName('wake'),smokeClouds:clouds};group.visible=!u.embarkedOn;this.unitMeshes.set(u.id,group);this.scene.add(group);this.decorateFlagBodies(group);if(u.nationId==='pirates'&&this.models.hasImportedProp('pirate-ship'))this.loadPirateShip(u,group,key);else this.loadMeshyUnit(u,group,key,flag);
  }
  for(const [id,g]of this.unitMeshes)if(!unitIds.has(id)){this.stopUnit(g);this.scene.remove(g);releaseModel(g);this.unitMeshes.delete(id);this.movementTargets.delete(id)}
 }
 /** Feet follow the same terrain triangles and raised road surface that the player sees. */
 private actorHeight(x:number,z:number){const square=this.walkSquares.find(p=>x>p.x&&x<p.x+p.w&&z>p.y&&z<p.y+p.d);if(square)return square.height;return this.landscape.surfaceHeight(x,z)+(this.walkRoads.has(`${Math.floor(x)},${Math.floor(z)}`)?.115:0)}
 private positionCamera(elapsed:number){
  this.target.x=THREE.MathUtils.clamp(this.target.x,0,mapWidth(this.landscape.map));this.target.z=THREE.MathUtils.clamp(this.target.z,0,mapHeight(this.landscape.map));this.target.y=this.landscape.height(this.target.x,this.target.z)+this.inspectHeight;this.cameraAngle=orbitStep(this.cameraAngle,this.cameraTargetAngle,Math.min(.5,elapsed));const offset=cameraOffset(this.zoom,this.cameraAngle);this.camera.position.set(this.target.x+offset.x,this.target.y+offset.y*this.inspectTilt,this.target.z+offset.z);this.camera.lookAt(this.target);this.fog.camera(this.camera);flagWind.value=this.time;this.sun.position.set(this.target.x-80,140,this.target.z+50);this.sun.target.position.set(this.target.x,0,this.target.z);const shadowRange=Math.min(160,Math.max(40,this.zoom*.65));if(this.sun.shadow.camera.right!==shadowRange){Object.assign(this.sun.shadow.camera,{left:-shadowRange,right:shadowRange,top:shadowRange,bottom:-shadowRange});this.sun.shadow.camera.updateProjectionMatrix()}
 }
 private frame(timestamp:number){
  if(this.disposed||document.hidden)return;
  const elapsed=this.previousFrame?Math.max(0,(timestamp-this.previousFrame)/1000):0,dt=Math.min(.05,elapsed);this.previousFrame=timestamp;const running=this.view?.status==='running';if(running)this.time+=dt*(this.view?.speed??1);
  (this.ocean.material as THREE.ShaderMaterial).uniforms.time.value=timestamp/1000;this.lakeWaters.update(timestamp/1000);(this.fog.mesh.material as THREE.ShaderMaterial).uniforms.time.value=timestamp/1000;
  this.positionCamera(elapsed);this.wildlife.cull(this.camera);
  // The season follows campaign time: ground and roofs whiten, the light cools and flakes fall while it snows.
  const season=seasonAt(this.view?.time??0);applySeason(season);this.sun.color.setRGB(1,.95-season.snow*.01,.835+season.snow*.13,THREE.SRGBColorSpace);this.sun.intensity=2.4-season.snow*.35;this.sky.intensity=2.2+season.snow*.25;
  this.snowfall.update(timestamp/1000,this.target,this.zoom,season.snowfall,this.renderer.domElement.height);
  const blend=1-Math.exp(-12*dt);this.soldiers.begin();
  for(const u of this.view?.units??[]){const group=this.unitMeshes.get(u.id);if(!group||!group.visible)continue;const target=this.movementTargets.get(u.id)??u,dx=target.x-group.position.x,dz=target.y-group.position.z,moving=running&&(Math.hypot(dx,dz)>.05||u.path.length>0);
   if(UNITS[u.kind]?.ship){const pose:VesselPose=group.userData.vesselPose??={x:group.position.x,y:group.position.z,yaw:group.rotation.y,vx:0,vy:0};advanceVessel(pose,target,elapsed,!!running);group.position.x=pose.x;group.position.z=pose.y;group.rotation.y=pose.yaw}
   else{if(Math.hypot(dx,dz)>.05)group.rotation.y=Math.atan2(dx,dz);group.position.x+=dx*blend;group.position.z+=dz*blend}
   group.position.y=UNITS[u.kind]?.ship?oceanHeight(group.position.x,group.position.z,timestamp/1000):this.actorHeight(group.position.x,group.position.z);if(UNITS[u.kind]?.ship){group.rotation.z=Math.sin(timestamp/1000*.9+u.y)*.012;group.rotation.x=Math.cos(timestamp/1000*1.1+u.x)*.009}
   const animation=group.userData.meshyAnimation as {mixer:THREE.AnimationMixer;action:THREE.AnimationAction}|undefined;if(animation){animation.action.paused=!moving;if(running)animation.mixer.update(dt*(this.view?.speed??1))}
   const ring=group.userData.selectionRing as THREE.Object3D|undefined;if(ring)ring.visible=this.selected.has(u.id);const wake=group.userData.wake as THREE.Object3D|undefined;if(wake)wake.visible=!!moving;for(const cloud of group.userData.smokeClouds as THREE.Object3D[]){const phase=(timestamp/4500+(cloud.userData.phase??0))%1;cloud.position.set(-phase*.35,phase*1.9,-phase*.8);cloud.scale.setScalar(.5+phase)}
   if(UNITS[u.kind]?.ship||u.kind==='caravan')continue;
   const color=this.view?.publicNations.find(n=>n.id===u.nationId)?.color??'#aaa';this.soldiers.company(u.kind,group.position.x,group.position.z,group.rotation.y,this.time,moving,color,(x,z)=>this.actorHeight(x,z));
  }
  this.harborLife.update(this.time);this.festivalLife.update(this.time,(x,z)=>this.actorHeight(x,z),dt*(this.view?.speed??1),!!running);
  this.soldiers.finish();const generated=this.citizens.update(this.routes,this.time,dt*(this.view?.speed??1),!!running,(x,z)=>this.actorHeight(x,z));if(this.pirateCrew.group.visible)this.pirateCrew.update(this.time,dt*(this.view?.speed??1),!!running);this.villagers.begin(Math.max(0,this.routes.length-generated));
  this.routes.slice(generated).forEach((route,i)=>{const p=villagerPose(route,this.time);this.villagers.person(i,p.x,this.actorHeight(p.x,p.y),p.y,p.yaw,this.time,p.moving&&!!running,route.variant,'#aaa')});this.villagers.finish();
  updateBuildingEffects(timestamp/1000,this.renderer.domElement.height);
  for(const b of this.view?.buildings??[]){const smoke=this.meshes.get(b.id)?.userData.smoke as THREE.Object3D|undefined;if(smoke)smoke.visible=b.operating==='working';if(b.operating!=='working')continue;const parts=this.meshes.get(b.id)?.userData.animatedParts;const blades=parts?.windmill as THREE.Object3D|undefined;if(blades)blades.rotation.z=this.time*.65;const wheel=parts?.waterwheel as THREE.Object3D|undefined;if(wheel)wheel.rotation.z=this.time*.5;const pump=parts?.pumpjack as THREE.Object3D|undefined;if(pump)pump.rotation.z=Math.sin(this.time*.8)*.2;if(parts?.bazaar)animateBazaar(parts.bazaar as THREE.Object3D,this.time)}
  if(running)for(const animals of this.animalMixers.values())for(const {mixer}of animals)mixer.update(dt*(this.view?.speed??1));
  if(this.wildlifeRevision!==this.landscape.revision){this.wildlifeRevision=this.landscape.revision;this.wildlife.setBuildings(this.view?.buildings??[])}
  if(running)this.wildlife.update(dt*(this.view?.speed??1),this.target,this.zoom);
  for(const {boat,waterline}of this.importedBoats.values()){boat.position.y=waterline+Math.sin(timestamp*.0015)*.045;boat.rotation.z=Math.sin(timestamp*.0011)*.018}
  this.shotEffects.update(running?dt*(this.view?.speed??1):0);
  this.renderer.render(this.scene,this.camera);
 }
 dispose(){document.removeEventListener('visibilitychange',this.visibilityListener);this.releaseTextures();
  this.disposed=true;this.renderer.setAnimationLoop(null);this.observer.disconnect();for(const {type,fn}of this.listeners)this.renderer.domElement.removeEventListener(type,fn);
  for(const id of this.animalMixers.keys())this.stopAnimals(id);for(const group of this.unitMeshes.values())this.stopUnit(group);this.stageGhost(null);this.ghostMaterial.dispose();this.festivalLife.dispose();this.citizens.dispose();this.pirateCrew.dispose();this.wildlife.dispose();releaseModel(this.scene);this.models.dispose();this.landscape.terrain.geometry.dispose();this.landscape.shore.dispose();this.roadMaps.forEach(t=>t.dispose());this.renderer.dispose();this.renderer.domElement.remove();
 }
}
