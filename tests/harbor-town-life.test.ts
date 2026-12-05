// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {SCALE,CONTENT_VERSION} from '../packages/content/src/index.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {createCampaign,makeBuilding} from '../packages/simulation/src/state.ts';
import {updateWorld,unrestFor} from '../packages/simulation/src/living-world.ts';
import {applyCommand} from '../packages/simulation/src/commands.ts';
import {economy} from '../packages/simulation/src/systems.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {villagerRoutes,villagerPose} from '../apps/web/src/campaign/people.ts';
import {workingHarbor} from '../apps/web/src/campaign/harborScene.ts';
import {FestivalLife} from '../apps/web/src/campaign/FestivalLife.ts';
import {releaseModel} from '../apps/web/src/campaign/resources.ts';
function fixture(){const s=developedCampaign('town-life','Living harbor','crown_seas',42,'verdant');s.status='running';s.world!.nextObjective=1e9;s.world!.nextIncident=1e9;s.world!.pirates.nextRaid=1e9;return s}
test('early commissions need a completed port and request goods available in the current economy',()=>{
 const sea=createCampaign('at-sea','At sea','crown_seas',42,'verdant');sea.time=90;updateWorld(sea);assert.equal(sea.world!.objectives.length,0);
 const s=fixture();s.time=90;s.world!.nextObjective=90;updateWorld(s);const order=s.world!.objectives[0];assert.ok(order);assert.ok(['planks','stone','fish','bread','cloth'].includes(order.good));assert.ok(order.amount<=15);assert.equal(s.world!.nextObjective,330);
});
test('civic requests fit actual town conditions and replay deterministically',()=>{
 const s=fixture();s.time=180;s.world!.nextIncident=180;for(const home of Object.values(s.buildings).filter(b=>b.kind==='residence'))home.residents=10;
 for(const t of Object.values(s.settlements))t.inventory.available.bread=0;
 const copy=JSON.parse(JSON.stringify(s));updateWorld(s);updateWorld(copy);assert.deepEqual(s,copy);assert.ok(s.world!.incidents.length>0);assert.ok(s.world!.incidents.every(i=>i.kind==='guild'||i.kind==='festival'||i.kind==='thief'));
});
test('funded festivals charge once, persist their duration and add a temporary satisfaction bonus',()=>{
 const s=fixture(),t=s.settlements['settlement-1'];s.nations['nation-1'].tax='emergency';s.world!.incidents.push({id:'festival-test',nationId:'nation-1',settlementId:t.id,kind:'festival',expires:100,status:'open'});
 const payload={type:'incident_choice' as const,incidentId:'festival-test',choice:'accept' as const},issue=(state:typeof s,sequence:number)=>applyCommand(state,'seat-1',{id:'festival-test-command-'+sequence,sequence,contentVersion:CONTENT_VERSION,payload});
 const before=s.nations['nation-1'].gold,result=issue(s,1);assert.ok(result.result.accepted);assert.equal(result.state.nations['nation-1'].gold,before-120*SCALE);assert.equal(result.state.world!.unrest[t.id].festivalUntil,180);assert.equal(issue(result.state,2).result.accepted,false);
 const restored=JSON.parse(JSON.stringify(result.state)),baseline=JSON.parse(JSON.stringify(result.state));baseline.world.unrest[t.id].festivalUntil=0;economy(restored);economy(baseline);
 for(const home of Object.values(restored.buildings).filter((b:any)=>b.kind==='residence'&&b.settlementId===t.id) as any[])assert.equal(home.satisfaction,Math.min(100,baseline.buildings[home.id].satisfaction+5));
 assert.ok(restored.events.some((e:any)=>e.key==='event.festival_started'));assert.ok(!playerView(restored,'seat-2').world!.unrest.some(u=>u.settlementId===t.id));
});
test('happy towns celebrate without a fee and saved cooldowns prevent restart farming',()=>{
 const s=fixture(),t=s.settlements['settlement-1'];s.time=300;s.nations['nation-1'].happiness=90;for(const h of Object.values(s.buildings).filter(b=>b.settlementId===t.id&&b.kind==='residence'))h.residents=10;
 s.world!.incidents.push({id:'pending-party',nationId:'nation-1',settlementId:t.id,kind:'festival',expires:400,status:'open'});const gold=s.nations['nation-1'].gold;updateWorld(s);assert.equal(s.world!.incidents.find(i=>i.id==='pending-party')!.status,'resolved');assert.equal(unrestFor(s,t).festivalUntil,420);assert.equal(unrestFor(s,t).festivalNextAt,1200);assert.equal(s.nations['nation-1'].gold,gold);
 const restored=JSON.parse(JSON.stringify(s)),events=restored.events.filter((e:any)=>e.key==='event.festival_started').length;restored.time=500;updateWorld(restored);assert.equal(restored.events.filter((e:any)=>e.key==='event.festival_started').length,events);
});
test('errands reach real destinations along adjacent walkable tiles and include pauses',()=>{
 const s=fixture(),t=s.settlements['settlement-1'],bazaar=makeBuilding(s,t.id,'bazaar_square',t.x-12,t.y+15);s.buildings[bazaar.id]=bazaar;
 const routes=villagerRoutes(playerView(s,'seat-1'));assert.ok(routes.some(r=>r.purpose==='shopping'));assert.ok(routes.some(r=>r.purpose==='work'||r.purpose==='social'));
 for(const r of routes)for(let i=1;i<r.points.length;i++)assert.equal(Math.abs(r.points[i].x-r.points[i-1].x)+Math.abs(r.points[i].y-r.points[i-1].y),1);
 const r={id:'pause',points:[{x:0,y:0},{x:1,y:0}],variant:0,pause:6};assert.equal(villagerPose(r,3).moving,false);assert.equal(villagerPose(r,3).x,1);assert.equal(villagerPose(r,9).moving,true);
});
test('festival crowds and decorations follow saved activity and disappear when it expires',async()=>{
 const s=fixture(),t=s.settlements['settlement-1'];unrestFor(s,t).festivalUntil=180;const life=new FestivalLife();life.sync(playerView(s,'seat-1'),()=>0);await life.populate({citizen:async(kind:string)=>{const model=new THREE.Group();model.add(new THREE.Mesh(new THREE.BoxGeometry(.5,1.75,.3),new THREE.MeshStandardMaterial()));return {model,kind,animations:[new THREE.AnimationClip('walking',1,[])]}},festivalPart:async()=>{const model=new THREE.Group();model.add(new THREE.Mesh(new THREE.BoxGeometry(.2,.3,.1),new THREE.MeshStandardMaterial()));return model}} as unknown as import('../apps/web/src/campaign/models.ts').ModelLibrary);life.update(20,()=>0,.016,true);assert.ok(life.group.userData.festivals>0&&life.group.userData.celebrants>=6);
 s.time=181;life.sync(playerView(s,'seat-1'),()=>0);life.update(181,()=>0);assert.equal(life.group.userData.festivals,0);assert.equal(life.group.userData.celebrants,0);life.dispose();
});
test('working harbor is composed from supplied warehouse and crane with grounded, bounded components',async()=>{
 const load=async()=>{const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.BoxGeometry(4,2,3),new THREE.MeshStandardMaterial()));return g};const harbor=await workingHarbor(load,1,load),bounds=new THREE.Box3().setFromObject(harbor),size=bounds.getSize(new THREE.Vector3());assert.ok(size.x<6&&size.z<4&&size.y<3.1);assert.ok(Math.abs(bounds.min.y)<1e-6);assert.ok(harbor.getObjectByName('harbor-warehouse')&&harbor.getObjectByName('harbor-crane')&&harbor.getObjectByName('harbormaster-office'));releaseModel(harbor);
});


test('harbor upgrades change the cargo hall and expand the silhouette within the same footprint',async()=>{
 const load=async(id:string)=>{const g=new THREE.Group();g.name=id;g.add(new THREE.Mesh(new THREE.BoxGeometry(4,2,3),new THREE.MeshStandardMaterial()));return g};
 const stages=await Promise.all([1,2,3].map(level=>workingHarbor(load,level,()=>load('office'))));
 assert.deepEqual(stages.map(s=>s.userData.harborStyle),['timber-landing','cargo-yard','brick-port']);assert.ok(stages[0].getObjectByName('storage-shack'));assert.ok(stages[2].getObjectByName('brickworks-port'));
 const first=new THREE.Box3().setFromObject(stages[0].getObjectByName('harbor-warehouse')!).getSize(new THREE.Vector3()),second=new THREE.Box3().setFromObject(stages[1].getObjectByName('harbor-warehouse')!).getSize(new THREE.Vector3());assert.ok(second.x>first.x&&second.z>first.z);
 for(const stage of stages){const bounds=new THREE.Box3().setFromObject(stage),size=bounds.getSize(new THREE.Vector3());assert.ok(size.x<=6&&size.z<=4);assert.ok(Math.abs(bounds.min.y)<1e-6);releaseModel(stage)}
});

test('supplied pier decks meet the jetty surface while their piles stay below it',async()=>{
 const {fitHarborPier}=await import('../apps/web/src/campaign/harborScene.ts'),source=new THREE.Group(),deck=new THREE.Mesh(new THREE.BoxGeometry(8,.2,2),new THREE.MeshStandardMaterial());deck.position.y=1;source.add(deck);
 for(const x of [-3,3]){const pile=new THREE.Mesh(new THREE.BoxGeometry(.1,1,.1),new THREE.MeshStandardMaterial());pile.position.set(x,.4,0);source.add(pile)}
 const fitted=fitHarborPier(source,{x:5,z:8,width:5.2,yaw:Math.PI/2,deck:.4});fitted.updateMatrixWorld(true);const top=new THREE.Vector3(0,1.1,0).applyMatrix4(source.matrixWorld);assert.ok(Math.abs(top.y-.4)<.01);assert.ok(new THREE.Box3().setFromObject(fitted).min.y<.4);assert.equal(fitted.userData.deckHeight,.4);releaseModel(fitted);
});
