import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {createGameServer} from '../src/server.ts';
import {FileRepository} from '../src/storage.ts';
import {CONTENT_VERSION} from '../../../packages/content/src/index.ts';
import type {PlayerView} from '../../../packages/simulation/src/types.ts';
const cookieHeader=(value:string|string[]) => (Array.isArray(value)?value:[value]).map(v=>v.split(';')[0]).join('; ');
const headers={origin:'http://localhost:80'};
test('the game server serves packaged audio with its browser media type',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'petunya-audio-http-')),oldRoot=process.env.WEB_ROOT;process.env.WEB_ROOT=fileURLToPath(new URL('../../web/public/',import.meta.url));
 const app=await createGameServer(new FileRepository(dir));try{const response=await app.inject({method:'GET',url:'/assets/audio/select.mp3'});assert.equal(response.statusCode,200);assert.equal(response.headers['content-type'],'audio/mpeg');assert.ok(response.rawPayload.length>1000);}finally{await app.close();if(oldRoot===undefined)delete process.env.WEB_ROOT;else process.env.WEB_ROOT=oldRoot;await rm(dir,{recursive:true,force:true});}
});
test('private membership, one shared room code, recovery, four worker seats, durable accepted commands and restart',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'petunya-integration-'));process.env.DATA_DIR=directory;const app=await createGameServer();
 try{
  assert.equal((await app.inject({method:'POST',url:'/api/campaigns',payload:{name:'Attack',map:'verdant_strait',faction:'verdant'}})).statusCode,403);
  const created=await app.inject({method:'POST',url:'/api/campaigns',headers,payload:{name:'Four friends',map:'verdant_strait',faction:'verdant'}});assert.equal(created.statusCode,201);const campaignId=created.json().campaignId,recovery=created.json().recoveryCode,roomCode=created.json().roomCode,hostCookie=cookieHeader(created.headers['set-cookie']),cookies=[hostCookie];assert.match(roomCode,/^[A-HJ-NP-Z2-9]{9}$/);
  // A private room is closed to its id alone and to a wrong code; the one shared code seats every friend in turn.
  assert.equal((await app.inject({method:'POST',url:'/api/rooms/join',headers,payload:{campaignId},remoteAddress:'stranger'})).statusCode,403);
  assert.equal((await app.inject({method:'POST',url:'/api/rooms/join',headers,payload:{code:roomCode==='AAAAAAAAA'?'BBBBBBBBB':'AAAAAAAAA'},remoteAddress:'stranger'})).statusCode,403);
  for(const seatId of ['seat-2','seat-3','seat-4']) {const joined=await app.inject({method:'POST',url:'/api/rooms/join',headers,payload:{code:roomCode.toLowerCase().replace(/(.{3})(?=.)/g,'$1 ')},remoteAddress:seatId});assert.equal(joined.statusCode,200);assert.equal(joined.json().seatId,seatId);assert.equal(joined.json().roomCode,roomCode);cookies.push(cookieHeader(joined.headers['set-cookie']))}
  assert.equal((await app.inject({method:'POST',url:'/api/rooms/join',headers,payload:{code:roomCode},remoteAddress:'late'})).statusCode,409);
  for(const removed of ['/api/invitations','/api/join'])assert.equal((await app.inject({method:'POST',url:removed,headers:{...headers,cookie:hostCookie},payload:{seatId:'seat-2',token:'x'},remoteAddress:'old-link'})).statusCode,404);
  const privateIdentity=JSON.parse(await readFile(join(directory,'identities.json'),'utf8'));assert.ok(!JSON.stringify(privateIdentity).includes(recovery));
  const room=app.rooms.get(campaignId)!;
  function call(type:string,data:Record<string,unknown>={}) {const requestId=randomUUID();return new Promise<any>((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('worker timeout')),10000);function listener(m:any){if(m.requestId===requestId){clearTimeout(timer);room.worker.off('message',listener);resolve(m.result??m.data)}}room.worker.on('message',listener);room.worker.postMessage({type,requestId,...data})})}
  for(let i=1;i<=4;i++)await call('connection',{seatId:`seat-${i}`,connected:true});
  for(let i=1;i<=4;i++)assert.equal((await call('command',{seatId:`seat-${i}`,command:{id:`ready-command-${i}`,sequence:1,contentVersion:CONTENT_VERSION,payload:{type:'ready',ready:true}}})).accepted,true);
  assert.equal((await call('command',{seatId:'seat-1',command:{id:'start-command',sequence:2,contentVersion:CONTENT_VERSION,payload:{type:'start'}}})).accepted,true);
  const snapshot=await app.repo.load(campaignId);assert.equal(snapshot!.snapshot.status,'running');assert.ok(snapshot!.journal.some(e=>(e.command as any).id==='start-command'));
  assert.equal((await call('command',{seatId:'seat-2',command:{id:'steal-command',sequence:2,contentVersion:CONTENT_VERSION,payload:{type:'demolish',buildingId:'foreign-building-not-owned'}}})).key,'error.owner');
  let viewPacket:Record<string,PlayerView>|undefined;const handler=(m:any)=>{if(m.type==='views')viewPacket=m.views};room.worker.on('message',handler);await call('connection',{seatId:'seat-4',connected:false});room.worker.off('message',handler);assert.equal(viewPacket!['seat-1'].status,'paused');assert.equal(viewPacket!['seat-1'].settlements.length,0);assert.ok(!viewPacket!['seat-1'].units.some(u=>u.nationId==='nation-2'));
  const recover=await app.inject({method:'POST',url:'/api/recover',headers,payload:{code:recovery},remoteAddress:'recovery'});assert.equal(recover.statusCode,200);assert.equal(recover.json().seatId,'seat-1');assert.ok([recover.headers['set-cookie']].flat().every((cookie:string)=>cookie.includes('HttpOnly')));
  const session=await app.inject({method:'GET',url:'/api/session',headers:{cookie:cookies[1]},remoteAddress:'seat-2'});assert.equal(session.json().seatId,'seat-2');
 }finally{await app.close()}
 const resumed=await createGameServer();try{const items=await resumed.repo.list();assert.equal(items.length,1);const state=await resumed.repo.load(items[0].id);assert.ok(state!.snapshot.results['seat-1:start-command']);assert.ok(state!.revision>0)}finally{await resumed.close();await rm(directory,{recursive:true,force:true});delete process.env.DATA_DIR}
});
test('file persistence rejects stale writers and retains journal plus financial state in one checkpoint',async()=>{const dir=await mkdtemp(join(tmpdir(),'petunya-store-'));const repo=new FileRepository(dir);try{await repo.initialize();const {createCampaign}=await import('../../../packages/simulation/src/state.ts');const s=createCampaign('campaign','Persistence','iron_crescent',17,'azure');const rev=await repo.save(s,0);assert.equal(rev,1);await assert.rejects(()=>repo.save(s,0));s.nations['nation-1'].gold-=123;await repo.save(s,rev,{seatId:'seat-1',command:{id:'financial-transaction'}});const restored=await repo.load(s.id);assert.equal(restored!.snapshot.nations['nation-1'].gold,s.nations['nation-1'].gold);assert.equal(restored!.journal.length,1)}finally{await repo.close();await rm(dir,{recursive:true,force:true})}});

test('campaign presets persist and incompatible saves remain listed without being opened or overwritten',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'petunya-version-')),repo=new FileRepository(directory),app=await createGameServer(repo);
 try{
  const created=await app.inject({method:'POST',url:'/api/campaigns',headers,payload:{name:'Preset voyage',map:'iron_crescent',faction:'azure',startingAge:3,startingResources:'lean'}});
  assert.equal(created.statusCode,201);const {campaignId,recoveryCode}=created.json(),cookies=cookieHeader(created.headers['set-cookie']);
  const saved=(await repo.load(campaignId))!;assert.equal(saved.snapshot.config.startingAge,3);assert.equal(saved.snapshot.config.startingResources,'lean');
  saved.snapshot.config.contentVersion='petunya-0.2.0';await repo.save(saved.snapshot,saved.revision);
  const list=await app.inject({method:'GET',url:'/api/campaigns',headers:{cookie:cookies}});assert.equal(list.json()[0].compatible,false);
  for(const [url,payload]of [['/api/select-campaign',{campaignId}],['/api/recover',{code:recoveryCode}]] as const){const response=await app.inject({method:'POST',url,headers:{...headers,cookie:cookies},payload});assert.equal(response.statusCode,409);assert.equal(response.json().key,'error.campaign_version')}
  assert.equal(app.rooms.size,0);assert.deepEqual((await repo.load(campaignId))!.snapshot,saved.snapshot);
 }finally{await app.close();await rm(directory,{recursive:true,force:true})}
});

test('five-player worker campaigns seat all four other players by room code and solo campaigns have none',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'dominion-five-')),previous=process.env.DATA_DIR;process.env.DATA_DIR=directory;const app=await createGameServer();
 try{
  const created=await app.inject({method:'POST',url:'/api/campaigns',headers,payload:{name:'Five kingdoms',map:'five_sails',faction:'azure',mode:'multiplayer'}});assert.equal(created.statusCode,201);const code=created.json().roomCode;
  for(const seatId of ['seat-2','seat-3','seat-4','seat-5']){
   const joined=await app.inject({method:'POST',url:'/api/rooms/join',headers,payload:{code},remoteAddress:seatId});assert.equal(joined.statusCode,200,seatId);assert.equal(joined.json().seatId,seatId);
  }
  assert.equal((await app.inject({method:'POST',url:'/api/rooms/join',headers,payload:{code},remoteAddress:'sixth'})).statusCode,409);
  const solo=await app.inject({method:'POST',url:'/api/campaigns',headers,payload:{name:'Solo kingdoms',map:'crown_seas',faction:'verdant',mode:'solo'}});assert.equal(solo.statusCode,201);assert.equal(solo.json().roomCode,undefined);
  const response=await app.inject({method:'POST',url:'/api/rooms/join',headers,payload:{campaignId:solo.json().campaignId},remoteAddress:'solo-guest'});assert.equal(response.statusCode,409);
 }finally{await app.close();await rm(directory,{recursive:true,force:true});if(previous===undefined)delete process.env.DATA_DIR;else process.env.DATA_DIR=previous}
});
