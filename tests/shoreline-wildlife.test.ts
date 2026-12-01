import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {BUILDINGS} from '../packages/content/src/index.ts';
import {MAPS,NEW_MAP_IDS,harborPoint,isLand,isShore,shoreFacing} from '../packages/content/src/maps.ts';
import {mountainAt} from '../packages/content/src/mountains.ts';
import {Landscape} from '../apps/web/src/campaign/environment.ts';
import {waterfront,PIER_DECK} from '../apps/web/src/campaign/waterfront.ts';
import {herds} from '../apps/web/src/campaign/wildlife.ts';
import {seasonAt,SEASON_SECONDS} from '../apps/web/src/campaign/materials.ts';

test('every suggested harbour faces open water and its jetties end over the sea',()=>{
 for(const map of NEW_MAP_IDS)for(const spawn of MAPS[map].spawns){
  const port=harborPoint(map,spawn),facing=shoreFacing(map,port.x,port.y,6,4,9);assert.ok(isShore(map,port.x,port.y,6,4),map);assert.ok(facing,`${map}: harbour has a sea direction`);
  const quay=waterfront(map,{kind:'trading_harbor',x:port.x,y:port.y,orientation:0})!;quay.updateMatrixWorld(true);
  // The farthest deck plank from the building is the jetty head; it has to stand over water, not sand.
  let far=0,tip=new THREE.Vector3();quay.traverse(node=>{if(node instanceof THREE.Mesh&&Math.abs(node.position.y-PIER_DECK)<.02){const d=Math.hypot(node.position.x,node.position.z);if(d>far){far=d;tip.copy(node.position)}}});
  assert.ok(far>4,`${map}: jetty reaches out`);assert.equal(isLand(map,Math.floor(port.x+3+tip.x),Math.floor(port.y+2+tip.z)),false,`${map}: jetty head is over water`);
 }
});
test('all waterfront kinds build a quay and inland buildings do not',()=>{
 const map='crown_seas',port=harborPoint(map,MAPS[map].spawns[0]);
 for(const d of Object.values(BUILDINGS)){const quay=waterfront(map,{kind:d.id,x:port.x,y:port.y,orientation:0});if(d.coastal){assert.ok(quay&&quay.children.length>=2,d.id);quay.traverse(node=>{if(node instanceof THREE.Mesh)for(const v of node.position.toArray())assert.ok(Number.isFinite(v),d.id)})}else assert.equal(quay,null,d.id)}
});
test('wild herds are seeded, stay on open land and differ between campaigns',()=>{
 const landscape=new Landscape('crown_seas'),first=herds(landscape,42,20),again=herds(landscape,42,20),other=herds(landscape,43,20);
 assert.ok(first.length>=10,'a campaign has plenty of herds');assert.deepEqual(first,again);assert.notDeepEqual(first.map(h=>[h.x,h.y]),other.map(h=>[h.x,h.y]));
 assert.ok(new Set(first.map(h=>h.kind)).size>=3,'several species');
 for(const herd of first){assert.ok(isLand('crown_seas',herd.x,herd.y));assert.ok(landscape.distance(herd.x,herd.y)>=16);assert.equal(mountainAt('crown_seas',herd,2),undefined);assert.ok(herd.count>=3&&herd.count<=6);assert.ok(landscape.profile.centers.every(p=>Math.hypot(p.x-herd.x,p.y-herd.y)>=46),'herds keep clear of starting towns')}
 landscape.terrain.geometry.dispose();landscape.shore.dispose();
});
test('snow settles only in winter and thaws in early spring',()=>{
 const at=(season:number,fraction:number)=>seasonAt((season+fraction)*SEASON_SECONDS);
 for(const season of [1,2])assert.equal(at(season,.5).snow,0);assert.equal(at(0,.5).snow,0);
 assert.equal(at(3,.5).snow,1);assert.ok(at(3,.5).snowfall>0);assert.ok(at(3,.05).snow<at(3,.12).snow);assert.ok(at(4,.05).snow>0&&at(4,.05).snow<1,'spring begins with thawing snow');assert.equal(at(1,.5).snowfall,0);
 assert.equal(at(7,.5).index,3,'the cycle repeats every four seasons');
});
