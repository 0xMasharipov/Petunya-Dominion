import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {BUILDINGS,NEW_BUILDING_IDS,SCALE,UNITS} from '../packages/content/src/index.ts';
import {BUILDING_DESIGNS} from '../apps/web/src/campaign/buildingDesigns.ts';
import {modularBuilding} from '../apps/web/src/campaign/modular.ts';
import {defaultHeraldry} from '../packages/content/src/heraldry.ts';
import {releaseModel} from '../apps/web/src/campaign/resources.ts';
import {merchantShip,SHIP_APPEARANCES} from '../apps/web/src/campaign/ships.ts';
import {MILITARY_STYLES} from '../apps/web/src/campaign/militaryStyles.ts';
import {PeopleBatch} from '../apps/web/src/campaign/people.ts';
import {MilitaryRenderer,artilleryModel} from '../apps/web/src/campaign/military.ts';
import {cameraOffset,cameraPan} from '../apps/web/src/campaign/camera.ts';
import {Landscape,FogLayer,oceanHeight,SEA_LEVEL} from '../apps/web/src/campaign/environment.ts';
import {FogMemory} from '../apps/web/src/campaign/fog.ts';
import {NatureInstances,sourceNature} from '../apps/web/src/campaign/nature.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {makeBuilding} from '../packages/simulation/src/state.ts';
import {economy} from '../packages/simulation/src/systems.ts';
import {visionSources,visible,playerView} from '../packages/simulation/src/visibility.ts';
const flag=defaultHeraldry('#537858');
test('all 100 building kinds have deliberate designs and source-mesh structures fit all levels',()=>{
 assert.equal(Object.keys(BUILDINGS).length,100);assert.deepEqual(Object.keys(BUILDING_DESIGNS).sort(),Object.keys(BUILDINGS).sort());const signatures=new Set<string>();
 for(const d of Object.values(BUILDINGS))for(const level of [1,2,3]){
  const model=modularBuilding(d.id,level,0,flag);if(['dirt_road','paved_road','cobblestone_road','concrete_road','flagpole'].includes(d.id)){assert.equal(model,null);continue}assert.ok(model,d.id);assert.match(model.userData.source,/Rgsdev/);assert.ok(model.userData.pieces.length>0);
  const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());assert.ok(size.x<=d.size[0]*.98,d.id+' width');assert.ok(size.z<=d.size[1]*.98,d.id+' depth');assert.ok(size.y>0&&Number.isFinite(size.y),d.id);
  model.traverse(node=>{if(node instanceof THREE.Mesh)assert.ok(Array.from(node.geometry.attributes.position.array).every(Number.isFinite),d.id)});if(level===1)signatures.add(model.userData.family+':'+model.userData.feature);releaseModel(model);
 }assert.ok(signatures.size>=70,'recognizable roles instead of one generic building');
});
test('new production buildings consume actual inputs, while the granary adds storage and acts as a freight hub',()=>{
 const state=developedCampaign('infrastructure','Infrastructure','crown_seas',42,'verdant');state.status='running';const t=state.settlements['settlement-1'];
 for(const b of Object.values(state.buildings))if(b.settlementId===t.id&&b.kind!=='residence'&&b.kind!=='dirt_road')b.enabled=false;
 const granary=makeBuilding(state,t.id,'granary',t.x+15,t.y+9);granary.level=2;state.buildings[granary.id]=granary;
 for(const [kind,x]of [['carpentry_workshop',-3],['charcoal_kiln',3]] as const){const b=makeBuilding(state,t.id,kind,t.x+x,t.y+3);b.inputBuffer={logs:10*SCALE,planks:5*SCALE};b.cycle=29;state.buildings[b.id]=b;}
 economy(state);assert.equal(t.inventory.capacity,7000*SCALE);
 const carpentry=Object.values(state.buildings).find(b=>b.kind==='carpentry_workshop')!,charcoal=Object.values(state.buildings).find(b=>b.kind==='charcoal_kiln')!;
 assert.equal(carpentry.operating,'working');assert.equal(charcoal.operating,'working');assert.equal(carpentry.outputBuffer.tools,SCALE);assert.equal(charcoal.outputBuffer.coal,2*SCALE);assert.equal(carpentry.inputBuffer.logs,7*SCALE);assert.equal(charcoal.inputBuffer.logs,6*SCALE);
});
test('observatories generate research, bathhouses satisfy water service and beacons extend authorized vision',()=>{
 const state=developedCampaign('services','Services','crown_seas',42,'verdant');state.status='running';const t=state.settlements['settlement-1'],n=state.nations['nation-1'];
 for(const b of Object.values(state.buildings))if(b.settlementId===t.id&&!['residence','town_hall','marketplace','general_store'].includes(b.kind))b.enabled=false;
 const bath=makeBuilding(state,t.id,'public_bathhouse',t.x-6,t.y+1),observatory=makeBuilding(state,t.id,'observatory',t.x-15,t.y-8),beacon=makeBuilding(state,t.id,'lighthouse',t.x+50,t.y);for(const b of [bath,observatory,beacon])state.buildings[b.id]=b;
 const before=n.research;economy(state);assert.equal(n.research-before,300);for(const b of Object.values(state.buildings).filter(b=>b.nationId===n.id&&b.kind==='residence'))assert.equal(b.satisfaction,100);
 const sources=visionSources(state,n.id);assert.ok(sources.some(p=>p.x===beacon.x&&p.r===120));assert.ok(visible(state,n.id,{x:beacon.x+100,y:beacon.y}));assert.ok(!visible(state,n.id,{x:beacon.x+121,y:beacon.y}));
 beacon.enabled=false;state.tick++;assert.ok(!visible(state,n.id,{x:beacon.x+100,y:beacon.y}));assert.equal(NEW_BUILDING_IDS.length,8);
});
test('named military roles carry distinct gear and cavalry batches include real horse meshes',()=>{
 for(const unit of Object.values(UNITS).filter(u=>!u.ship&&u.id!=='caravan')){const style=MILITARY_STYLES[unit.id];assert.ok(style,unit.id);const batch=new PeopleBatch(8,true,unit.id);assert.equal(batch.group.userData.role,unit.id);assert.ok(batch.group.userData.equipment.includes(style.weapon));releaseModel(batch.group)}
 assert.equal(MILITARY_STYLES.engineers.weapon,'tools');assert.equal(MILITARY_STYLES.line_infantry.hat,'shako');assert.equal(MILITARY_STYLES.mounted_guard.weapon,'sabre');assert.equal(MILITARY_STYLES.forester_rifles.hat,'hood');
 const army=new MilitaryRenderer(32);army.begin();army.company('dragoons',0,0,0,1,true,'#548cba',()=>0);army.company('engineers',3,0,0,1,true,'#548cba',()=>0);army.finish();const horses=army.group.children.find(g=>g.userData.assetKind==='horse')!;assert.ok(horses);assert.match(horses.userData.source,/Horse.fbx/);assert.ok((horses.children[0] as THREE.InstancedMesh).count>0);releaseModel(army.group);
 for(const kind of ['field_guns','siege_battery','armored_howitzer']){const model=artilleryModel(kind,'#548cba');assert.equal(model.userData.armored,kind==='armored_howitzer');releaseModel(model)}
});
test('every ship has the rig, armament and cargo silhouette specified by its actual type',()=>{
 for(const unit of Object.values(UNITS).filter(u=>u.ship)){const model=merchantShip('#548cba',unit.id,flag),spec=SHIP_APPEARANCES[unit.id];assert.ok(spec);assert.equal(model.userData.rig,spec.rig);assert.equal(model.userData.gunCount,spec.guns);assert.equal(model.userData.masts,spec.masts);assert.ok(model.getObjectByName('wake'));const size=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());assert.ok(size.z>=spec.length*.95);assert.ok(size.x>spec.width*.8);if(spec.masts)assert.ok(model.getObjectByName('sails'));releaseModel(model)}
 assert.ok(SHIP_APPEARANCES.frigate.guns>SHIP_APPEARANCES.patrol_cutter.guns);assert.equal(SHIP_APPEARANCES.transport_barge.rig,'barge');assert.equal(SHIP_APPEARANCES.ironclad.rig,'armored');
});
test('camera orbit preserves focus distance, and panning turns with the view',()=>{
 const original=cameraOffset(100,0),full=cameraOffset(100,Math.PI*2);assert.equal(original.x,25);assert.equal(original.z,90);assert.ok(Math.abs(full.x-original.x)<1e-10);assert.ok(Math.abs(full.z-original.z)<1e-10);
 for(const angle of [-Math.PI,-Math.PI/2,.7,Math.PI*2]){const p=cameraOffset(100,angle);assert.ok(Math.abs(Math.hypot(p.x,p.z)-Math.hypot(25,90))<1e-10)}
 const normal=cameraPan(100,0,100,900,0),turned=cameraPan(100,0,100,900,Math.PI/2);assert.ok(Math.abs(normal.x+turned.z)<1e-10);assert.ok(Math.abs(normal.z-turned.x)<1e-10);
});
test('cloud presentation preserves authoritative exploration, and follows camera projection',()=>{
 const state=developedCampaign('clouds','Clouds','crown_seas',42,'verdant'),view=playerView(state,'seat-1'),memory=new FogMemory('unit-test-clouds');memory.update(view);const before=memory.mask.slice(),explored=memory.explored.slice(),landscape=new Landscape(state.config.map),fog=new FogLayer(landscape);fog.update(memory);assert.deepEqual(memory.mask,before);assert.deepEqual(memory.explored,explored);assert.equal(fog.mesh.userData.cloudCanopy,true);assert.equal(fog.mesh.frustumCulled,false);
 const camera=new THREE.PerspectiveCamera(45,1,.5,3000);camera.position.set(300,80,300);camera.lookAt(260,0,260);fog.camera(camera);const material=fog.mesh.material as THREE.ShaderMaterial;assert.deepEqual(material.uniforms.cameraWorld.value.elements,camera.matrixWorld.elements);camera.position.set(200,80,300);camera.lookAt(260,0,260);fog.camera(camera);assert.deepEqual(material.uniforms.cameraWorld.value.elements,camera.matrixWorld.elements);assert.match(material.fragmentShader,/unexplored/);releaseModel(fog.mesh);releaseModel(landscape.terrain);landscape.shore.dispose();
});
test('source nature meshes retain their species, and sea motion remains bounded and continuous',()=>{
 for(const kind of ['oak','birch','pine','palm','willow','rock','berry_bush'] as const){const batch=new NatureInstances(kind,1);batch.place(0,0,0,0,4,0);batch.finish(1);assert.match(sourceNature(kind).source,/Ultimate Nature/);assert.ok(batch.meshes[0].count===1);releaseModel(batch.group)}
 for(let time=0;time<30;time+=.23){const h=oceanHeight(250,330,time);assert.ok(Math.abs(h-SEA_LEVEL)<.27);assert.ok(Math.abs(oceanHeight(250,330,time+1e-5)-h)<1e-5)}
});
