import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {walkCycle} from '../apps/web/src/campaign/animalGait.ts';
import {ANIMAL_BOUNDS,FARM_ANIMALS} from '../apps/web/src/campaign/farmAnimals.ts';
import {WILD_SCALE} from '../apps/web/src/campaign/wildlife.ts';
import {TREE_HEIGHT} from '../apps/web/src/campaign/scenery.ts';
import {PERSON_SCALE} from '../apps/web/src/campaign/people.ts';
function animal(kind:string){
 // The loader only touches the DOM to resolve texture images, which these checks do not need.
 const scope=globalThis as Record<string,unknown>,had={window:scope.window,document:scope.document};scope.window??=globalThis;scope.document??={createElementNS:()=>({style:{},addEventListener(){},removeEventListener(){}})};
 try{const file=readFileSync(`apps/web/public/assets/campaign/models/animal_${kind}.fbx`);return new FBXLoader().parse(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength) as ArrayBuffer,'')}
 finally{for(const key of ['window','document'] as const)if(had[key]===undefined)delete scope[key];else scope[key]=had[key]}
}
test('every animal walks on legs that swing, bend and keep their hooves',()=>{
 for(const kind of Object.keys(ANIMAL_BOUNDS)){
  const source=animal(kind),gait=walkCycle(source);assert.ok(gait,`${kind} has a rig that can walk`);assert.ok(gait.stride>0);
  const names=gait.clip.tracks.map(track=>track.name);
  for(const end of ['Front','Back'])for(const side of ['L','R'])for(const track of [`${end}UpLeg${side}.quaternion`,`${end}LowLeg${side}.quaternion`,`${end}Foot${side}.position`])assert.ok(names.includes(track),`${kind}: ${track}`);
  // Baking must leave the bind pose untouched for the idle clip and for later clones.
  const model=clone(source),mixer=new THREE.AnimationMixer(model);model.updateMatrixWorld(true);
  const at=(name:string)=>model.getObjectByName(name)!.getWorldPosition(new THREE.Vector3());
  const hip=at('FrontUpLegL'),length=hip.distanceTo(at('FrontLowLegL_end')),restGap=at('FrontFootL').distanceTo(at('FrontLowLegL_end'));
  mixer.clipAction(gait.clip).play();let reach=0,lifted=0,drift=0;const ground=at('FrontLowLegL_end').y;
  for(let frame=0;frame<40;frame++){
   mixer.setTime(frame/40*gait.clip.duration);model.updateMatrixWorld(true);const tip=at('FrontLowLegL_end');
   reach=Math.max(reach,Math.hypot(tip.x-hip.x,tip.z-hip.z));lifted=Math.max(lifted,tip.y-ground);
   drift=Math.max(drift,Math.abs(at('FrontFootL').distanceTo(tip)-restGap));
   // Legs are rigid bones: swinging never stretches them.
   assert.ok(at('FrontUpLegL').distanceTo(tip)<=length*1.001);
  }
  assert.ok(reach>length*.35,`${kind}: the leg swings well clear of the hip`);assert.ok(lifted>length*.05,`${kind}: the hoof lifts while travelling forward`);assert.ok(drift<length*.02,`${kind}: the hoof stays on the end of its leg`);
 }
});
test('animals and trees stay in scale with people and buildings',()=>{
 const person=PERSON_SCALE*1.7;
 for(const [kind,bounds]of Object.entries(ANIMAL_BOUNDS)){const length=bounds.depth*WILD_SCALE;assert.ok(length>person,`${kind} still reads beside a villager`);assert.ok(length<1.2,`${kind} is smaller than a cottage is wide`)}
 for(const pen of Object.values(FARM_ANIMALS))assert.ok(pen.high>=pen.low&&pen.depth<.9);
 assert.ok(TREE_HEIGHT.min>=1.5,'trees overtop a single-storey cottage');assert.ok(TREE_HEIGHT.min+TREE_HEIGHT.range<=3.6,'trees stay below a civic hall roofline');
});
