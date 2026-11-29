import test from 'node:test';
import assert from 'node:assert/strict';
import {BUILDINGS,CONTENT_VERSION} from '../packages/content/src/index.ts';
import {defaultHeraldry,heraldryFor} from '../packages/content/src/heraldry.ts';
import {applyCommand} from '../packages/simulation/src/commands.ts';
import {playerView,updateVision} from '../packages/simulation/src/visibility.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
function fixture(){return developedCampaign('heraldry','Heraldry','verdant_strait',42,'verdant')}
function command(state:ReturnType<typeof fixture>,payload:unknown){return applyCommand(state,'seat-1',{id:'heraldry-command-'+(state.seats['seat-1'].sequence+1),sequence:state.seats['seat-1'].sequence+1,contentVersion:CONTENT_VERSION,payload})}
test('national heraldry validates, belongs to its seat, persists and is public without private economy',()=>{
 const state=fixture(),before=JSON.stringify(state),flag={...defaultHeraldry('#285b78'),pattern:'quartered',emblem:'flower',shape:'swallowtail'},result=command(state,{type:'rename',name:'Petunya Isles',color:flag.primary,heraldry:flag});
 assert.equal(result.result.accepted,true);assert.equal(JSON.stringify(state),before);assert.deepEqual(result.state.nations['nation-1'].heraldry,flag);assert.equal(result.state.nations['nation-2'].heraldry,undefined);
 const recovered=JSON.parse(JSON.stringify(result.state)),view=playerView(recovered,'seat-2'),publicFlag=view.publicNations.find(n=>n.id==='nation-1')!;
 assert.deepEqual(publicFlag.heraldry,flag);assert.ok(!('gold' in publicFlag));assert.ok(!('population' in publicFlag));
 const renamed=command(result.state,{type:'rename',name:'Petunya Isles',color:'#486c35'});assert.equal(renamed.state.nations['nation-1'].heraldry?.primary,'#486c35');assert.equal(renamed.state.nations['nation-1'].heraldry?.emblem,'flower');
});
test('old saves have a complete default flag and unsafe or oversized designs are rejected atomically',()=>{
 const state=fixture();assert.equal(heraldryFor(state.nations['nation-1']).primary,state.nations['nation-1'].color);
 for(const patch of [{primary:'url(https://example.com)'},{emblem:'arbitrary-script'},{shape:'../../asset'},{secondary:'#12'},{pattern:'cross'.repeat(1000)}]){
  const before=JSON.stringify(state),result=command(state,{type:'rename',name:'Petunya',color:'#547b55',heraldry:{...defaultHeraldry(),...patch}});assert.equal(result.result.accepted,false);assert.equal(JSON.stringify(state),before);
 }
});
test('territory presentation does not expose undiscovered enemy claims or settlement inventories',()=>{
 const state=fixture(),own=state.settlements['settlement-1'],view=playerView(state,'seat-1');assert.deepEqual(view.territories?.map(t=>t.nationId),['nation-1']);
 const enemyPort=Object.values(state.buildings).find(b=>b.nationId==='nation-2'&&b.kind==='trading_harbor')!;enemyPort.x=own.x;enemyPort.y=own.y;updateVision(state);
 const discovered=playerView(state,'seat-1').territories!.find(t=>t.nationId==='nation-2')!;assert.ok(discovered);assert.deepEqual(Object.keys(discovered).sort(),['claimRadius','id','name','nationId','x','y'].sort());assert.ok(!('inventory' in discovered));
});
test('palaces and ceremonial flags are real buildable content with legal costs and dimensions',()=>{
 assert.equal(BUILDINGS.flagpole.age,1);assert.deepEqual(BUILDINGS.flagpole.size,[1,1]);assert.equal(BUILDINGS.flagpole.cost.planks,2);assert.equal(BUILDINGS.palace.age,2);assert.deepEqual(BUILDINGS.palace.size,[8,6]);assert.ok(BUILDINGS.palace.cost.gold!>0);
});

test('extended flag choices survive authoritative save, recovery and public views',async()=>{
 const {FLAG_PRESETS,FLAG_PATTERNS,FLAG_EMBLEMS,FLAG_SHAPES}=await import('../packages/content/src/heraldry.ts');
 assert.equal(FLAG_PATTERNS.length,22);assert.equal(FLAG_EMBLEMS.length,20);assert.equal(FLAG_SHAPES.length,8);
 for(const p of FLAG_PRESETS){const flag={...p.flag,tertiary:'#d4a768',emblemScale:150,emblemRotation:-180,mirrored:true},result=command(fixture(),{type:'rename',name:p.name.en,color:flag.primary,heraldry:flag});assert.equal(result.result.accepted,true,p.id);assert.deepEqual(result.state.nations['nation-1'].heraldry,flag);const recovered=JSON.parse(JSON.stringify(result.state));assert.deepEqual(playerView(recovered,'seat-2').publicNations.find(n=>n.id==='nation-1')!.heraldry,flag)}
});
test('invalid imported flag layouts are rejected without mutating a campaign',()=>{
 const state=fixture();for(const patch of [{tertiary:'red'},{border:'script'},{placement:'outside'},{badge:'arbitrary'},{finish:'url(external)'},{emblemScale:151},{emblemScale:29},{emblemScale:30.5},{emblemRotation:181},{emblemRotation:-181},{mirrored:'yes'},{image:'https://external.invalid/a.png'}]){const before=JSON.stringify(state),result=command(state,{type:'rename',name:'Flag test',color:'#547b55',heraldry:{...defaultHeraldry(),...patch}});assert.equal(result.result.accepted,false,JSON.stringify(patch));assert.equal(JSON.stringify(state),before)}});
