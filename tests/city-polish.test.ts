import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CONTENT_VERSION,SCALE} from '../packages/content/src/index.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {applyCommand} from '../packages/simulation/src/commands.ts';
import {isRoad} from '../packages/simulation/src/roads.ts';
import {Landscape,roadSurfaceGeometry} from '../apps/web/src/campaign/environment.ts';
import {waterfront} from '../apps/web/src/campaign/waterfront.ts';
import {harborPoint} from '../packages/content/src/maps.ts';
import {releaseModel} from '../apps/web/src/campaign/resources.ts';
let serial=0;
test('concrete road strokes upgrade completed stone roads, charge correctly and roll back an invalid stroke',()=>{
 let s=developedCampaign('concrete','Concrete','crown_seas',42,'verdant');s.status='running';s.nations['nation-1'].age=2;
 const issue=(payload:unknown)=>{const result=applyCommand(s,'seat-1',{id:'city-road-'+ ++serial,sequence:s.seats['seat-1'].sequence+1,contentVersion:CONTENT_VERSION,payload});s=result.state;return result.result};
 const t=s.settlements['settlement-1'],n=s.nations['nation-1'];n.gold=100000*SCALE;t.inventory.available.stone=1000*SCALE;
 const old=Object.values(s.buildings).find(b=>b.settlementId===t.id&&b.kind==='dirt_road')!,point={x:old.x,y:old.y};
 assert.equal(issue({type:'road_stroke',settlementId:t.id,kind:'paved_road',tiles:[point]}).accepted,true);
 const paved=Object.values(s.buildings).find(b=>b.x===point.x&&b.y===point.y)!;paved.construction=null;
 const gold=s.nations[n.id].gold,stone=s.settlements[t.id].inventory.available.stone!;
 assert.equal(issue({type:'road_stroke',settlementId:t.id,kind:'concrete_road',tiles:[point]}).accepted,true);
 const concrete=Object.values(s.buildings).find(b=>b.x===point.x&&b.y===point.y)!;assert.equal(concrete.kind,'concrete_road');assert.ok(isRoad(concrete.kind));assert.equal(s.nations[n.id].gold,gold-4*SCALE);assert.equal(s.settlements[t.id].inventory.available.stone,stone-2*SCALE);concrete.construction=null;
 assert.equal(issue({type:'road_stroke',settlementId:t.id,kind:'paved_road',tiles:[point]}).accepted,true);assert.equal(s.buildings[concrete.id].kind,'concrete_road');
 const before=JSON.stringify(s.buildings),money=s.nations[n.id].gold;
 assert.equal(issue({type:'road_stroke',settlementId:t.id,kind:'concrete_road',tiles:[point,{x:point.x+10,y:point.y}]}).accepted,false);assert.equal(JSON.stringify(s.buildings),before);assert.equal(s.nations[n.id].gold,money);
});
test('adjacent road tiles share continuous world-space UVs',()=>{
 const landscape=new Landscape('crown_seas'),a=roadSurfaceGeometry(landscape,300.5,300.5),b=roadSurfaceGeometry(landscape,301.5,300.5),ap=a.attributes.position,bp=b.attributes.position,au=a.attributes.uv,bu=b.attributes.uv;
 for(let i=0;i<ap.count;i++)if(ap.getX(i)===.5){const j=Array.from({length:bp.count},(_,k)=>k).find(k=>bp.getX(k)===-.5&&bp.getY(k)===ap.getY(i));assert.notEqual(j,undefined);assert.equal(au.getX(i),bu.getX(j!));assert.equal(au.getY(i),bu.getY(j!))}
 a.dispose();b.dispose();releaseModel(landscape.terrain);landscape.shore.dispose();
});
test('trading harbors use natural sand banks and supplied pier placements',()=>{
 const p=harborPoint('crown_seas',{x:400,y:300});for(const level of [1,2]){const quay=waterfront('crown_seas',{kind:'trading_harbor',...p,orientation:0,level})!;assert.equal(quay.userData.deckSurface,level===1?'timber':'stone');const base=quay.getObjectByName('quay-foundation') as THREE.Mesh;assert.equal(base.userData.natural,true,'A trading harbour stands on a sand bank, not a masonry platform');assert.equal(quay.userData.naturalGround,true);assert.equal(quay.userData.suppliedFingers.length,2);assert.ok(quay.getObjectByName('harbor-finger-fallback'));releaseModel(quay)}
});
