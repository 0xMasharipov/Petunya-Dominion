import {developedCampaign as createCampaign} from '../../simulation/test/fixtures.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {playerView,advanceTick} from '../../simulation/src/index.ts';
import {diffView,applyViewDelta} from '../src/view-delta.ts';
import {encode,decode} from '../src/msgpack.ts';

test('view patches reproduce changed and removed entities without exposing hidden nations',()=>{
 let state=createCampaign('delta','Delta','verdant_strait',42,'verdant');
 state.status='running';for(const seat of Object.values(state.seats))seat.human=true;
 let view=playerView(state,'seat-1'),bytes=0,fullBytes=0;
 for(let tick=0;tick<80;tick++) {
  state=advanceTick(state);
  if(tick===30)delete state.units[Object.values(state.units).find(u=>u.nationId==='nation-1')!.id];
  if(tick%10!==0)continue;
  const next=playerView(state,'seat-1'),delta=diffView(view,next);
  const packet=encode(delta);bytes+=packet.length;fullBytes+=encode(next).length;
  const patched=applyViewDelta(view,decode(packet) as ReturnType<typeof diffView>);
  assert.deepEqual(decode(encode(patched)),decode(encode(next)));
  assert.ok(patched.units.every(u=>u.nationId===patched.nation.id));
  view=patched;
 }
 assert.ok(bytes<fullBytes/4,`${bytes} delta bytes versus ${fullBytes} full bytes`);
 assert.throws(()=>applyViewDelta(view,{baseTick:-1,tick:0,set:{},entities:{}}));
 const foreign={...view,seatId:'seat-2'};
 assert.throws(()=>diffView(view,foreign));
 assert.throws(()=>applyViewDelta(view,{baseTick:view.tick,tick:view.tick,set:{seatId:'seat-2'},entities:{}}));
});

test('leaving vision removes an enemy from the patch instead of sending its hidden movement',()=>{
 const state=createCampaign('visibility','Visibility','verdant_strait',42,'verdant');
 const capital=state.settlements['settlement-1'],enemy=Object.values(state.units).find(u=>u.nationId==='nation-2')!;
 enemy.x=capital.x+5;enemy.y=capital.y+5;enemy.orders=[{type:'move',x:800,y:700}];enemy.cargo={machinery:123456};
 const before=playerView(state,'seat-1');assert.ok(before.units.some(u=>u.id===enemy.id));
 const observed=before.units.find(u=>u.id===enemy.id)!;assert.deepEqual(observed.orders,[]);assert.deepEqual(observed.cargo,{});
 state.tick++;enemy.x=1000;enemy.y=750;
 const next=playerView(state,'seat-1'),patch=diffView(before,next);
 assert.ok(patch.entities.units.remove.includes(enemy.id));assert.ok(!patch.entities.units.upsert.some(u=>u.id===enemy.id));
 assert.ok(!applyViewDelta(before,patch).units.some(u=>u.id===enemy.id));
});
