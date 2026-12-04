import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createServerlessApi,type CampaignDocument,type ApiResponse} from '../src/serverless.ts';
import type {AtomicStore} from '../src/atomic-store.ts';
import {CONTENT_VERSION} from '../../../packages/content/src/index.ts';
import {harborPoint} from '../../../packages/content/src/maps.ts';

class MemoryStore implements AtomicStore {
 entries=new Map<string,{value:unknown;revision:number}>();
 async read<T>(key:string){return structuredClone(this.entries.get(key) as {value:T;revision:number}??null)}
 async write<T>(key:string,value:T,revision:number){if((this.entries.get(key)?.revision??0)!==revision)return false;this.entries.set(key,structuredClone({value,revision:revision+1}));return true}
 async allowCreation(){return true}
}
function setup(){
 const store=new MemoryStore();let now=1000000;const handlers=[createServerlessApi(store,()=>now),createServerlessApi(store,()=>now)];let round=0;
 const request=(path:string,body?:unknown,cookie='',origin='https://game.test')=>handlers[round++%2]({method:body===undefined?'GET':'POST',path:'/api/'+path,origin:'https://game.test',headers:{origin,'content-type':'application/json',cookie},body});
 const cookies=(res:ApiResponse)=>res.cookies!.map(c=>c.split(';')[0]).join('; ');
 const create=()=>request('campaigns',{name:'Serverless friends',map:'verdant_strait',faction:'verdant',startingAge:3,startingResources:'abundant'});
 return {store,request,cookies,create,advance:(ms:number)=>{now+=ms}};
}
test('0.4.5 campaigns resume with the additive catalog upgrade, while older rules stay blocked',async()=>{
 const {store,request,cookies,create}=setup(),created=await create(),host=cookies(created),id=(created.data as any).campaignId;
 const saved=(await store.read<CampaignDocument>(id))!;
 saved.value.state.config.contentVersion='petunya-0.8.0';saved.value.state.config.rulesVersion=6;
 await store.write(id,saved.value,saved.revision);
 const listed=await request('campaigns',undefined,host);assert.equal((listed.data as any[])[0].compatible,true);
 const live=await request('live',{clientId:randomUUID(),connect:true},host);assert.equal(live.status,200);
 const upgraded=(await store.read<CampaignDocument>(id))!;assert.equal(upgraded.value.state.config.contentVersion,CONTENT_VERSION);assert.equal(upgraded.value.state.config.rulesVersion,7);
 upgraded.value.state.config.contentVersion='petunya-0.7.0';upgraded.value.state.config.rulesVersion=5;
 await store.write(id,upgraded.value,upgraded.revision);
 assert.equal((await request('live',{clientId:randomUUID(),connect:true},host)).status,409);
});
test('serverless campaigns share four private seats across instances, commit commands once, persist and recover',async()=>{
 const {store,request,cookies,create,advance}=setup();
 const created=await create();assert.equal(created.status,201);const host=cookies(created),data=created.data as any,id=data.campaignId,players=[host];
 assert.equal(data.transport,'http');
 assert.equal((await request('campaigns')).data instanceof Array,true);
 assert.match(data.roomCode,/^[A-HJ-NP-Z2-9]{9}$/);
 // Two friends typing the one shared code at the same moment are given different seats and credentials.
 const pair=await Promise.all([request('rooms/join',{code:data.roomCode}),request('rooms/join',{code:data.roomCode})]);assert.deepEqual(pair.map(r=>r.status),[200,200]);assert.deepEqual(pair.map(r=>(r.data as any).seatId).sort(),['seat-2','seat-3']);
 pair.sort((x,y)=>(x.data as any).seatId.localeCompare((y.data as any).seatId));players.push(...pair.map(cookies));
 const fourth=await request('rooms/join',{code:data.roomCode});assert.equal((fourth.data as any).seatId,'seat-4');players.push(cookies(fourth));
 assert.equal((await request('rooms/join',{code:data.roomCode})).status,409);
 for(const removed of ['invitations','join'])assert.equal((await request(removed,{seatId:'seat-2',token:'x'},host)).status,404);
 const ids=players.map(()=>randomUUID()),seq=[0,0,0,0];
 async function command(i:number,payload:unknown,commandId=randomUUID()) {return request('command',{clientId:ids[i],command:{id:commandId,sequence:++seq[i],contentVersion:CONTENT_VERSION,payload}},players[i])}
 const views=await Promise.all(players.map((cookie,i)=>request('live',{clientId:ids[i],connect:true},cookie)));
 for(const [i,r]of views.entries()){
  assert.equal(r.status,200);const v=(r.data as any).view;assert.equal(v.seatId,'seat-'+(i+1));assert.equal(v.nation.age,3);assert.equal(v.units.filter((u:any)=>u.nationId===v.nation.id).length,1);assert.equal(v.units.length,1);assert.equal(v.settlements.length,0);assert.equal(v.identities,undefined);
 }
 for(let i=0;i<4;i++)assert.equal(((await command(i,{type:'ready',ready:true})).data as any).result.accepted,true);
 assert.equal(((await command(0,{type:'start'})).data as any).result.accepted,true);
 advance(1000);
 const before=(await request('live',{clientId:ids[0]},host)).data as any;assert.equal(before.view.tick,20);
 const ship=before.view.units[0],point=harborPoint('verdant_strait',ship),cmd={id:randomUUID(),sequence:++seq[0],contentVersion:CONTENT_VERSION,payload:{type:'found_port',shipId:ship.id,...point,orientation:0}};
 const results=await Promise.all([request('command',{clientId:ids[0],command:cmd},host),request('command',{clientId:ids[0],command:cmd},host)]);
 for(const r of results)assert.equal((r.data as any).result.accepted,true);
 const snapshot=await store.read<CampaignDocument>(id);assert.equal(Object.keys(snapshot!.value.state.buildings).length,1);assert.equal(Object.keys(snapshot!.value.state.settlements).length,1);assert.ok(!JSON.stringify(snapshot).includes(data.recoveryCode));
 const tax=await Promise.all([command(0,{type:'tax',policy:'low'}),command(1,{type:'tax',policy:'high'})]);assert.ok(tax.every(r=>(r.data as any).result.accepted));
 const saved=(await store.read<CampaignDocument>(id))!.value;assert.equal(saved.state.nations['nation-1'].tax,'low');assert.equal(saved.state.nations['nation-2'].tax,'high');
 const recovered=await request('recover',{code:data.recoveryCode});assert.equal(recovered.status,200);assert.equal((await request('session',undefined,host)).data,null);
 const fresh=cookies(recovered);assert.equal(((await request('session',undefined,fresh)).data as any).seatId,'seat-1');
 assert.equal(((await request('select-campaign',{campaignId:id},fresh)).data as any).transport,'http');
 assert.equal(((await request('campaigns',undefined,fresh)).data as any[]).length,1);
});

test('serverless leases pause on disconnect, stop offline growth, resume safely and protect seat takeover',async()=>{
 const {store,request,cookies,create,advance}=setup(),created=await create(),host=cookies(created),id=(created.data as any).campaignId,first=randomUUID(),second=randomUUID();
 await request('live',{clientId:first,connect:true},host);
 const command=(n:number,payload:unknown,clientId=first)=>request('command',{clientId,command:{id:randomUUID(),sequence:n,contentVersion:CONTENT_VERSION,payload}},host);
 await command(1,{type:'ready',ready:true});await command(2,{type:'start'});
 advance(2000);const v=await request('live',{clientId:first},host);assert.equal((v.data as any).view.tick,40);
 advance(60000);
 const reconnected=await request('live',{clientId:second,connect:true},host);assert.equal((reconnected.data as any).view.status,'paused');assert.equal((reconnected.data as any).view.tick,340);
 assert.equal((await request('command',{clientId:first,command:{id:randomUUID(),sequence:3,contentVersion:CONTENT_VERSION,payload:{type:'save'}}},host)).status,409);
 await request('disconnect',{clientId:first},host);assert.equal((await store.read<CampaignDocument>(id))!.value.state.seats['seat-1'].connected,true);
 await command(3,{type:'pause_vote',pause:false},second);
 advance(1000);assert.equal(((await request('live',{clientId:second},host)).data as any).view.tick,360);
 await request('disconnect',{clientId:second},host);advance(3600000);
 const resumed=await request('live',{clientId:randomUUID(),connect:true},host);assert.equal((resumed.data as any).view.tick,360);assert.equal((resumed.data as any).view.status,'paused');
});

test('serverless rejects cross-origin, foreign seats, invalid commands and incompatible saves; health probes storage',async()=>{
 const {store,request,cookies,create}=setup();assert.equal((await request('campaigns',{name:'x'},'','https://evil.test')).status,403);
 assert.equal((await request('campaigns',{name:'x'})).status,400);assert.equal((await request('live',{clientId:randomUUID()})).status,403);
 const created=await create(),host=cookies(created),id=(created.data as any).campaignId;
 assert.equal((await request('command',{clientId:randomUUID(),command:{}},host)).status,400);
 const doc=(await store.read<CampaignDocument>(id))!;doc.value.state.config.contentVersion='old';await store.write(id,doc.value,doc.revision);
 assert.equal(((await request('campaigns',undefined,host)).data as any[])[0].compatible,false);
 assert.equal((await request('live',{clientId:randomUUID(),connect:true},host)).status,409);
 assert.equal((await request('health')).status,200);
 store.read=async()=>{throw new Error('private provider diagnostic')};const unhealthy=await request('health');assert.equal(unhealthy.status,503);assert.deepEqual(unhealthy.data,{key:'error.storage'});
});

test('frequent commands retain sub-tick time and stale request timestamps cannot turn the clock backwards',async()=>{
 const {store,request,cookies,create,advance}=setup(),created=await create(),host=cookies(created),id=(created.data as any).campaignId,clientId=randomUUID();
 await request('live',{clientId,connect:true},host);
 const command=(sequence:number,payload:unknown)=>request('command',{clientId,command:{id:randomUUID(),sequence,contentVersion:CONTENT_VERSION,payload}},host);
 await command(1,{type:'ready',ready:true});await command(2,{type:'start'});
 for(let sequence=3;sequence<103;sequence++){advance(10);await command(sequence,{type:'rename',name:'Sailor',color:'#123456'})}
 const before=(await store.read<CampaignDocument>(id))!.value;assert.equal(before.state.tick,20);
 advance(-400);await request('live',{clientId},host);const after=(await store.read<CampaignDocument>(id))!.value;
 assert.equal(after.clock,before.clock);assert.equal(after.state.tick,20);assert.ok(after.presence['seat-1'].seenAt>=before.presence['seat-1'].seenAt);
});

test('five-player serverless lobbies start with all five humans and solo mode survives recovery',async()=>{
 const {request,cookies}=setup(),created=await request('campaigns',{name:'Five kingdoms',map:'emperors_cross',faction:'aurelian',mode:'multiplayer'});assert.equal(created.status,201);const host=cookies(created),players=[host];
 for(let seat=2;seat<=5;seat++){
  const joined=await request('rooms/join',{code:(created.data as any).roomCode});assert.equal(joined.status,200);assert.equal((joined.data as any).seatId,'seat-'+seat);players.push(cookies(joined));
 }
 const clients=players.map(()=>randomUUID());for(const [i,cookie]of players.entries()){const live=await request('live',{clientId:clients[i],connect:true},cookie);assert.equal((live.data as any).view.seats.length,5);assert.equal((live.data as any).view.seats.filter((s:any)=>s.human).length,5);
  const ready=await request('command',{clientId:clients[i],command:{id:randomUUID(),sequence:1,contentVersion:CONTENT_VERSION,payload:{type:'ready',ready:true}}},cookie);assert.equal((ready.data as any).result.accepted,true);
 }
 const started=await request('command',{clientId:clients[0],command:{id:randomUUID(),sequence:2,contentVersion:CONTENT_VERSION,payload:{type:'start'}}},host);assert.equal((started.data as any).result.accepted,true);assert.equal((started.data as any).view.status,'running');
 const solo=await request('campaigns',{name:'Solo kingdoms',map:'stormbound',faction:'verdant',mode:'solo'});assert.equal(solo.status,201);assert.equal((solo.data as any).roomCode,undefined);assert.equal((await request('rooms/join',{campaignId:(solo.data as any).campaignId})).status,409);
 const recovered=await request('recover',{code:(solo.data as any).recoveryCode}),live=await request('live',{clientId:randomUUID(),connect:true},cookies(recovered));assert.equal((live.data as any).view.config.mode,'solo');assert.equal((live.data as any).view.seats.filter((s:any)=>!s.human).length,4);
});

test('active rooms list private rooms as locked, admit by the shared code, expire presence and claim the last slot atomically',async()=>{
 const {store,request,cookies,advance}=setup();
 const profile={name:'Marble Coast',color:'#456748'};
 const created=await request('campaigns',{name:'Private harbor',faction:'verdant',map:'crown_seas',mode:'multiplayer',visibility:'private',profile});assert.equal(created.status,201);
 const host=cookies(created),id=(created.data as any).campaignId,code=(created.data as any).roomCode as string,clientId=randomUUID();
 assert.deepEqual((await request('rooms')).data,[]);
 const live=await request('live',{clientId,connect:true},host);assert.equal((live.data as any).view.nation.name,profile.name);assert.equal((live.data as any).view.room,undefined);assert.equal((live.data as any).view.roomCode,code);
 const listed=await request('rooms'),rooms=listed.data as any[];assert.equal(rooms.length,1);assert.equal(rooms[0].visibility,'private');assert.equal(rooms[0].codeRequired,true);assert.ok(!JSON.stringify(rooms).includes(code));
 assert.equal((await request('rooms/join',{campaignId:id})).status,403);
 assert.equal((await request('rooms/join',{campaignId:id,code:code==='AAAAAAAAA'?'BBBBBBBBB':'AAAAAAAAA'})).status,403);
 assert.equal((await request('rooms/join',{code:'not a code'})).status,400);
 const guest=await request('rooms/join',{campaignId:id,code,profile:{name:'Guest fleet',color:'#743b35'}});assert.equal(guest.status,200);assert.equal((guest.data as any).seatId,'seat-2');
 const view=await request('live',{clientId:randomUUID(),connect:true},cookies(guest));assert.equal((view.data as any).view.nation.name,'Guest fleet');assert.equal((view.data as any).view.roomCode,code);
 await request('rooms/join',{code});
 const claims=await Promise.all([request('rooms/join',{code}),request('rooms/join',{code})]);assert.deepEqual(claims.map(r=>r.status).sort(),[200,409]);
 const saved=await store.read<CampaignDocument>(id);assert.equal(Object.values(saved!.value.state.seats).filter(s=>s.human).length,4);
 advance(31000);assert.deepEqual((await request('rooms')).data,[]);
 const open=await request('campaigns',{name:'Open harbor',faction:'verdant',map:'crown_seas',mode:'multiplayer',visibility:'public'}),openHost=cookies(open);await request('live',{clientId:randomUUID(),connect:true},openHost);
 const openRoom=((await request('rooms')).data as any[])[0];assert.equal(openRoom.passwordRequired,false);assert.equal(openRoom.codeRequired,false);
 assert.equal((await request('rooms/join',{campaignId:(open.data as any).campaignId})).status,200);
 // A room's code belongs to that room alone: it cannot be paired with another room's id.
 assert.equal((await request('rooms/join',{campaignId:id,code:(open.data as any).roomCode})).status,403);
 // Rooms that still carry a password keep it for players who arrive without the code.
 const guarded=await request('campaigns',{name:'Guarded harbor',faction:'verdant',map:'crown_seas',mode:'multiplayer',visibility:'private',password:'sailing-secret'}),guardedId=(guarded.data as any).campaignId;await request('live',{clientId:randomUUID(),connect:true},cookies(guarded));
 assert.ok(!JSON.stringify((await request('rooms')).data).includes('passwordHash'));
 assert.equal((await request('rooms/join',{campaignId:guardedId,password:'wrong'})).status,403);
 assert.equal((await request('rooms/join',{campaignId:guardedId,password:'sailing-secret'})).status,200);
});
