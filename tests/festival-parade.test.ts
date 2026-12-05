// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {advanceVessel,type VesselPose} from '../apps/web/src/campaign/vesselMotion.ts';
import {graphicsPreset,restoreGraphics,reduceModelPolygons} from '../apps/web/src/campaign/graphics.ts';
import {FestivalLife} from '../apps/web/src/campaign/FestivalLife.ts';
import {unrestFor} from '../packages/simulation/src/living-world.ts';
import {makeBuilding} from '../packages/simulation/src/state.ts';
import type {VillagerRoute} from '../apps/web/src/campaign/people.ts';
import {festivalParadeRoute} from '../apps/web/src/campaign/festivalRoute.ts';
import {hasActiveFestival} from '../apps/web/src/audio/campaign.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {playerView} from '../packages/simulation/src/visibility.ts';
import {isLand} from '../packages/content/src/maps.ts';
import {buildingTransform} from '../packages/simulation/src/planning.ts';
import {isRoad} from '../packages/simulation/src/roads.ts';

test('a vessel turns across the shortest angle, keeps continuous motion and freezes when paused',()=>{
 const pose:VesselPose={x:0,y:0,yaw:Math.PI-.02,vx:0,vy:0};advanceVessel(pose,{x:-.1,y:-4},1/60);assert.ok(pose.yaw>Math.PI-.02);assert.ok(pose.y<0&&pose.y>-4);assert.ok(Math.abs(pose.yaw-(Math.PI-.02))<.04);
 const paused={...pose};advanceVessel(pose,{x:5,y:10},1/30,false);assert.deepEqual(pose,paused);
 const paths=[30,60,120].map(fps=>{const p:VesselPose={x:0,y:0,yaw:0,vx:0,vy:0};for(let n=0;n<fps*3;n++){const t=n/fps;advanceVessel(p,{x:Math.floor(t*10)/10,y:0},1/fps);assert.ok(p.x>=-.001&&p.x<=t+.001)}return p.x});assert.ok(Math.max(...paths)-Math.min(...paths)<.05);const steady:VesselPose={x:0,y:0,yaw:0,vx:0,vy:0},stuttered={...steady};for(let n=0;n<100;n++)advanceVessel(steady,{x:4,y:2},.01);for(const dt of [.4,.03,.07,.5])advanceVessel(stuttered,{x:4,y:2},dt);assert.ok(Math.hypot(steady.x-stuttered.x,steady.y-stuttered.y)<1e-8);
});

test('graphics presets keep lighting and texture settings; polygon reduction preserves material groups, UVs and skin data',async()=>{
 assert.deepEqual(restoreGraphics('low',{shadows:false,resolution:1,textureDetail:'standard'}),graphicsPreset('high'));assert.deepEqual(restoreGraphics('medium',{shadows:true,resolution:1.25,textureDetail:'high'}),graphicsPreset('high'));assert.equal(restoreGraphics('high',{shadows:false,resolution:1,textureDetail:'high'}).shadows,false);assert.deepEqual(graphicsPreset('low'),graphicsPreset('high'));assert.deepEqual(graphicsPreset('medium'),graphicsPreset('high'));
 const original=new THREE.SphereGeometry(1,32,24),weights=new Float32Array(original.attributes.position.count*4),joints=new Uint16Array(weights.length);for(let i=0;i<weights.length;i+=4)weights[i]=1;original.setAttribute('skinWeight',new THREE.BufferAttribute(weights,4));original.setAttribute('skinIndex',new THREE.BufferAttribute(joints,4));original.clearGroups();const count=original.index!.count,half=Math.floor(count/6)*3;original.addGroup(0,half,0);original.addGroup(half,count-half,1);
 const totals=[];for(const quality of ['high','medium','low'] as const){const geometry=original.clone(),root=new THREE.Group(),materials=[new THREE.MeshStandardMaterial(),new THREE.MeshStandardMaterial()],mesh=new THREE.Mesh(geometry,materials);root.add(mesh);await reduceModelPolygons(root,quality);totals.push(mesh.geometry.index!.count);assert.deepEqual(Array.from(mesh.geometry.attributes.uv.array),Array.from(original.attributes.uv.array));assert.deepEqual(Array.from(mesh.geometry.attributes.skinWeight.array),Array.from(weights));assert.deepEqual(Array.from(mesh.geometry.attributes.skinIndex.array),Array.from(joints));assert.deepEqual(mesh.geometry.groups.map(g=>g.materialIndex),[0,1]);assert.equal(mesh.geometry.groups.reduce((sum,g)=>sum+g.count,0),mesh.geometry.index!.count);mesh.geometry.dispose();materials.forEach(m=>m.dispose())}assert.ok(totals[2]<totals[1]&&totals[1]<totals[0]);original.dispose();
});

test('a festival parade stays on connected, unblocked land and its audio follows the saved expiry',()=>{
 const state=developedCampaign('parade-route','Festival route','crown_seas',42,'verdant');state.time=100;const view=playerView(state,'seat-1'),site=view.buildings.find(b=>b.kind==='town_hall')??view.buildings.find(b=>b.kind==='marketplace')!;assert.ok(site);
 const route=festivalParadeRoute(view,site);assert.ok(route.points.length>=4);
 for(const [i,p]of route.points.entries()){assert.ok(isLand(view.config.map,p.x,p.y));if(i)assert.equal(Math.abs(p.x-route.points[i-1].x)+Math.abs(p.y-route.points[i-1].y),1);for(const b of view.buildings){if(isRoad(b.kind)||b.health<=0)continue;const t=buildingTransform(b);assert.ok(!(p.x>b.x&&p.x<b.x+t.width&&p.y>b.y&&p.y<b.y+t.depth),`route crossed ${b.kind}`)}}
 unrestFor(state,state.settlements[site.settlementId]).festivalUntil=110;assert.equal(hasActiveFestival(playerView(state,'seat-1')),true);
 const life=new FestivalLife();life.sync(playerView(state,'seat-1'),()=>0);const before=(life as unknown as {routes:VillagerRoute[]}).routes[0].points,p=before[Math.floor(before.length/2)],obstacle=makeBuilding(state,site.settlementId,'residence',Math.floor(p.x),Math.floor(p.y));obstacle.construction={total:20,remaining:20,cost:{},gold:0};state.buildings[obstacle.id]=obstacle;life.sync(playerView(state,'seat-1'),()=>0);const after=(life as unknown as {routes:VillagerRoute[]}).routes[0].points,footprint=buildingTransform(obstacle);assert.ok(after.length>1);assert.ok(after.every(p=>!(p.x>obstacle.x&&p.x<obstacle.x+footprint.width&&p.y>obstacle.y&&p.y<obstacle.y+footprint.depth)),'A newly started construction site reroutes the band');life.dispose();
 state.time=111;assert.equal(hasActiveFestival(playerView(state,'seat-1')),false);
});

test('new festival assets retain valid embedded textures, walking skins and provider fingerprints',async()=>{
 const manifest=JSON.parse(await readFile('apps/web/public/assets/festival/v1/manifest.json','utf8'));assert.equal(manifest.models.length,8);assert.equal(manifest.consumedCredits,140);
 for(const model of manifest.models){const bytes=await readFile('apps/web/public'+model.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),model.sha256);assert.equal(bytes.readUInt32LE(8),bytes.length);const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));assert.ok(gltf.images?.length);assert.ok(gltf.images.every((i:{bufferView?:number})=>i.bufferView!==undefined));assert.ok(model.triangles<7000);if(model.id.endsWith('-walking')){assert.ok(gltf.skins?.length&&gltf.animations?.length)}assert.ok(model.stages.every((s:{taskId:string;consumedCredits:number})=>s.taskId&&s.consumedCredits>0))}
});
