import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {SCALE,UNITS} from '../packages/content/src/index.ts';
import {isLand,seaPoint} from '../packages/content/src/maps.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {advanceTick} from '../packages/simulation/src/systems.ts';
import {updateWorld,worldView,damagePirate,pirateGuns,pirateGunSites,pirateStations,PIRATE_BOUNTY,PIRATE_STRENGTH,PIRATE_GUNS,PIRATE_GUN_RANGE} from '../packages/simulation/src/living-world.ts';
import type {CampaignState,CompanyState} from '../packages/simulation/src/types.ts';
import {ShotEffects,PirateDefences,fitImportedPirateShip,PIRATE_SHIP_LENGTH} from '../apps/web/src/campaign/navalCombat.ts';
import {worldCopy} from '../apps/web/src/campaign/worldCopy.ts';
import registry from '../apps/web/src/campaign/assets/imported-meshy.json' with {type:'json'};
function fixture(){const s=developedCampaign('pirate-island','Pirate island','crown_seas',42,'verdant');s.status='running';for(const seat of Object.values(s.seats)){seat.human=true;seat.connected=true}const w=s.world!;w.nextIncident=1e9;w.nextObjective=1e9;w.pirates.nextRaid=1e9;return s}
function seconds(s:CampaignState,count:number){for(let i=0;i<count;i++){s.time++;s.tick=s.time*20;updateWorld(s)}}
function vessel(s:CampaignState,id:string,kind:string,at:{x:number;y:number}):CompanyState{const base=Object.values(s.units).find(u=>u.nationId==='nation-1')!;return s.units[id]={...structuredClone(base),id,kind,...at,health:UNITS[kind].hp,founder:false,orders:[],path:[],cargo:{},name:id}}
test('the fortified island has eight seaward gun sites, full strength and a standing bounty',()=>{
 const s=fixture(),p=s.world!.pirates,sites=pirateGunSites(p);
 assert.equal(p.health,PIRATE_STRENGTH);assert.equal(p.maxHealth,PIRATE_STRENGTH);assert.equal(p.bounty,PIRATE_BOUNTY);assert.equal(PIRATE_BOUNTY,10000);assert.equal(PIRATE_GUNS,8);assert.equal(sites.length,8);
 for(const site of sites){assert.ok(isLand(s.config.map,site.x,site.y),'guns stand on the island');assert.ok(Math.abs(Math.hypot(site.x-p.x,site.y-p.y)-16)<1e-9)}
 assert.equal(new Set(sites.map(site=>Math.round(Math.atan2(site.y-p.y,site.x-p.x)*100))).size,8);
 assert.equal(pirateGuns(p).length,8);p.health=PIRATE_STRENGTH/2;assert.equal(pirateGuns(p).length,4);p.health=1;assert.equal(pirateGuns(p).length,1);p.defeated=true;assert.equal(pirateGuns(p).length,0);
 // Hideouts saved before the fortification keep their old strength, prize and silence.
 const old=fixture().world!.pirates;delete old.maxHealth;delete old.bounty;old.health=600;assert.equal(pirateGuns(old).length,0);
});
test('island guns fire on ships in range, spare founders, and fall silent as the island is destroyed',()=>{
 const s=fixture(),p=s.world!.pirates;p.revealed=true;const gun=pirateGunSites(p)[0],bearing=Math.atan2(gun.y-p.y,gun.x-p.x);
 const near=vessel(s,'near','frigate',seaPoint(s.config.map,{x:p.x+Math.cos(bearing)*36,y:p.y+Math.sin(bearing)*36})),far=vessel(s,'far','frigate',seaPoint(s.config.map,{x:p.x+140,y:p.y+90}));
 assert.ok(Math.hypot(near.x-gun.x,near.y-gun.y)<PIRATE_GUN_RANGE);seconds(s,10);
 assert.ok(near.health<UNITS.frigate.hp,'a ship under the guns is hit');assert.equal(far.health,UNITS.frigate.hp,'a ship out of range is not');
 const shots=s.world!.shots!.filter(shot=>shot.by==='fort');assert.ok(shots.length>0);for(const shot of shots){assert.ok(pirateGunSites(p).some(site=>site.x===shot.x&&site.y===shot.y),'rounds leave from an emplacement');assert.equal(shot.tx,near.x);assert.ok(s.time-shot.time<4)}
 assert.ok(s.events.some(e=>e.key==='event.pirate_fort_fire'));
 const view=worldView(s,'nation-1');assert.equal(view.pirates.guns.length,8);assert.equal(view.pirates.maxHealth,PIRATE_STRENGTH);assert.equal(view.pirates.bounty,PIRATE_BOUNTY);assert.ok(view.shots.length>0);
 near.founder=true;const protectedHealth=near.health;seconds(s,10);assert.equal(near.health,protectedHealth);near.founder=false;
 const gold=s.nations['nation-1'].gold;damagePirate(s,p.id,PIRATE_STRENGTH,'nation-1');assert.ok(p.defeated);assert.equal(s.nations['nation-1'].gold,gold+PIRATE_BOUNTY*SCALE);
 const defeated=s.events.find(e=>e.key==='event.pirate_defeated')!;assert.equal(defeated.params?.bounty,'10,000');
 const after=near.health;seconds(s,10);assert.equal(near.health,after,'a destroyed island no longer shoots');assert.equal(worldView(s,'nation-1').pirates.guns.length,0);
 for(const key of ['event.pirate_fort_fire','event.pirates_arrived','event.pirate_defeated'])for(const text of worldCopy[key])assert.ok(text.length>20);assert.match(worldCopy['event.pirates_arrived'][0],/\{bounty\}/);
});
test('a fleet ordered to attack trades fire with the island and reports every round',()=>{
 let s=fixture();const p=s.world!.pirates;p.revealed=true;
 for(let i=0;i<3;i++){const ship=vessel(s,'fleet-'+i,'frigate',seaPoint(s.config.map,{x:p.x+34*Math.cos(i*1.1+.3),y:p.y+34*Math.sin(i*1.1+.3)}));ship.orders=[{type:'attack',x:p.x,y:p.y,targetId:p.id}]}
 for(let i=0;i<20*12;i++)s=advanceTick(s);
 const w=s.world!;assert.ok(w.pirates.health<PIRATE_STRENGTH);assert.ok(['fleet-0','fleet-1','fleet-2'].some(id=>(s.units[id]?.health??0)<UNITS.frigate.hp));
 assert.ok(w.shots!.some(shot=>shot.by==='ship'));assert.ok(w.shots!.some(shot=>shot.by==='fort'));assert.ok(w.shots!.every(shot=>s.time-shot.time<5));assert.ok(w.shots!.length<=96);
});
test('pirate ships patrol a round of sea stations and turn on shipping that comes near',()=>{
 const s=fixture(),p=s.world!.pirates;s.time=900;s.tick=18000;p.nextRaid=900;updateWorld(s);
 const stations=pirateStations(s);assert.ok(stations.length>=6,'approaches, resource islands and harbour mouths');
 for(const station of stations)assert.ok(!isLand(s.config.map,station.x,station.y));
 for(const [i,a]of stations.entries())for(const b of stations.slice(i+1))assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>40,'stations are spread out');
 const pirate=Object.values(p.ships)[0];assert.ok(pirate);
 // With no shipping about, the raider leaves its island and works along its round.
 for(const u of Object.values(s.units))if(UNITS[u.kind]?.ship)u.founder=true;
 const visited=new Set<number>();let farthest=0;
 for(let i=0;i<420;i++){s.time++;s.tick=s.time*20;p.nextRaid=1e9;updateWorld(s);farthest=Math.max(farthest,Math.hypot(pirate.x-p.x,pirate.y-p.y));stations.forEach((station,index)=>{if(Math.hypot(station.x-pirate.x,station.y-pirate.y)<26)visited.add(index)})}
 assert.ok(visited.size>=3,'several stations are visited in turn');assert.ok(farthest>60);
 // A merchant that strays near is chased and fired on.
 const merchant=vessel(s,'merchant','merchant_clipper',seaPoint(s.config.map,{x:pirate.x+40,y:pirate.y}));merchant.health=70;const before=Math.hypot(merchant.x-pirate.x,merchant.y-pirate.y);
 seconds(s,12);assert.ok(!s.units.merchant||s.units.merchant.health<70||Math.hypot(merchant.x-pirate.x,merchant.y-pirate.y)<before);assert.ok(s.events.some(e=>e.key==='event.pirate_attack'));assert.ok(s.world!.shots!.some(shot=>shot.by==='pirate')||!s.units.merchant);
});
test('cannon fire, emplacements and the pirate ship are drawn from simulation data',()=>{
 const effects=new ShotEffects(),shot={id:'1-0',x:10,y:10,tx:40,ty:10,time:0,by:'fort' as const};
 effects.sync([shot],p=>p.x<20?2:null);const started=effects.active;assert.ok(started>=2,'muzzle and impact');effects.sync([shot],()=>null);assert.equal(effects.active,started,'a round is drawn once');
 effects.update(.3);const ball=effects.group.children.find(o=>(o as THREE.Mesh).geometry instanceof THREE.SphereGeometry)!;assert.ok(ball.position.x>12&&ball.position.x<40);assert.ok(ball.position.y>2,'the ball arcs above its muzzle');
 effects.update(5);assert.equal(effects.active,0);assert.equal(effects.group.children.length,0);
 const defences=new PirateDefences(),camp={x:100,y:100,health:800,maxHealth:1600,defeated:false,revealed:true,guns:pirateGunSites({x:100,y:100}).slice(0,4)};
 defences.sync(camp,()=>1);assert.ok(defences.group.visible);assert.equal(defences.firing,4);assert.equal(defences.group.children.filter(o=>o.name==='pirate-gun').length,8);
 const bar=defences.group.getObjectByName('pirate-health')!;assert.ok(bar.visible,'a damaged island shows its strength');defences.sync({...camp,health:1600,guns:pirateGunSites(camp)},()=>1);assert.equal(bar.visible,false);assert.equal(defences.firing,8);
 defences.sync({...camp,maxHealth:600},()=>1);assert.equal(defences.group.visible,false,'older hideouts have no emplacements');
 const model=new THREE.Group();model.add(new THREE.Mesh(new THREE.BoxGeometry(9,6,3),new THREE.MeshStandardMaterial()));const ship=fitImportedPirateShip(model),size=new THREE.Box3().setFromObject(ship).getSize(new THREE.Vector3());
 assert.ok(Math.abs(size.z-PIRATE_SHIP_LENGTH)<1e-6);assert.ok(size.x<size.z);assert.ok(new THREE.Box3().setFromObject(ship).min.y<0,'the hull sits in the water');
 // The bowsprit end of the supplied model (-X) leads when the ship sails towards +Z.
 ship.updateMatrixWorld(true);assert.ok(new THREE.Vector3(-1,0,0).transformDirection(model.matrixWorld).z>.999);
 assert.ok(registry.props['pirate-ship']);for(const kind of ['palace','marketplace','general_store'] as const)assert.match(registry.buildings[kind],/imported-meshy\/v1\/.+\.glb$/);
});
