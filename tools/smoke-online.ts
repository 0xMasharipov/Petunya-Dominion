import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {CONTENT_VERSION} from '../packages/content/src/index.ts';
import {harborPoint} from '../packages/content/src/maps.ts';
import type {Payload} from '../packages/protocol/src/index.ts';

// Explicit opt-in: creates a private four-player acceptance campaign on this deployment.
const base=process.env.PETUNYA_TEST_URL;if(!base)throw new Error('Set PETUNYA_TEST_URL to the deployment to test');
interface Player {cookie:string;clientId:string;sequence:number;recovery?:string;active:boolean}
const players:Player[]=[];let heartbeat:ReturnType<typeof setInterval>|undefined,heartbeatFailure:unknown;
async function request(path:string,body?:unknown,player?:Player,expected=200,origin=base!){
 const response=await fetch(base+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{origin,accept:'application/json',...(body===undefined?{}:{'content-type':'application/json'}),...(player?{cookie:player.cookie}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
 assert.ok(response.headers.get('content-type')?.includes('application/json'),`${path}: expected JSON, HTTP ${response.status}`);
 const data=await response.json();assert.equal(response.status,expected,`${path}: ${JSON.stringify(data)}`);
 const cookie=response.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
 return {data,cookie};
}
async function live(player:Player,connect=false){return (await request('live',{clientId:player.clientId,...(connect?{connect:true}:{})},player)).data}
async function command(player:Player,payload:Payload,expected=true){const cmd={id:randomUUID(),sequence:++player.sequence,contentVersion:CONTENT_VERSION,payload};const r=(await request('command',{clientId:player.clientId,command:cmd},player)).data;assert.equal(r.result.accepted,expected,r.result.key);return {r,cmd}}
try{
 assert.equal((await request('health')).data.ok,true);assert.equal((await request('session')).data,null);
 await request('campaigns',{name:'Blocked',map:'verdant_strait',faction:'verdant'},undefined,403,'https://foreign.invalid');
 const created=await request('campaigns',{name:'Online acceptance '+new Date().toISOString(),map:'verdant_strait',faction:'verdant',seed:42,startingAge:2,startingResources:'abundant'},undefined,201);
 const campaignId=created.data.campaignId;assert.equal(created.data.transport,'http');
 players.push({cookie:created.cookie,clientId:randomUUID(),sequence:0,recovery:created.data.recoveryCode,active:true});
 for(let i=2;i<=4;i++){
  const invitation=await request('invitations',{seatId:'seat-'+i},players[0],201),token=new URL(invitation.data.url).searchParams.get('invite');
  const joined=await request('join',{token});players.push({cookie:joined.cookie,clientId:randomUUID(),sequence:0,recovery:joined.data.recoveryCode,active:true});
  await request('join',{token},undefined,403);
 }
 for(const p of players){const r=await live(p,true);assert.equal(r.view.nation.age,2);assert.equal(r.view.units.length,1);assert.equal(r.view.settlements.length,0);assert.equal(r.view.identities,undefined)}
 heartbeat=setInterval(()=>{for(const p of players.filter(p=>p.active))void live(p).catch(e=>{heartbeatFailure=e})},2000);
 for(const p of players)await command(p,{type:'ready',ready:true});
 await command(players[0],{type:'start'});await new Promise(resolve=>setTimeout(resolve,2000));
 for(const p of players){const {view}=await live(p);assert.ok(view.tick>0);const ship=view.units.find((u:any)=>u.nationId===view.nation.id);await command(p,{type:'found_port',shipId:ship.id,...harborPoint('verdant_strait',ship),orientation:0})}
 const founded=await live(players[0]);assert.equal(founded.view.settlements.length,1);assert.equal(founded.view.buildings.length,1);
 await command(players[1],{type:'demolish',buildingId:founded.view.buildings[0].id},false);
 const {cmd}=await command(players[0],{type:'save'});const repeated=(await request('command',{clientId:players[0].clientId,command:cmd},players[0])).data;assert.equal(repeated.result.accepted,true);
 players[0].active=false;const oldId=players[0].clientId;players[0].clientId=randomUUID();await live(players[0],true);
 await request('live',{clientId:oldId},players[0],409);await request('disconnect',{clientId:oldId},players[0]);assert.equal((await live(players[0])).view.seats.find((s:any)=>s.id==='seat-1').connected,true);players[0].active=true;
 const recovered=await request('recover',{code:players[0].recovery});players[0].cookie=recovered.cookie;assert.equal((await request('session',undefined,players[0])).data.seatId,'seat-1');
 const listed=(await request('campaigns',undefined,players[0])).data;assert.ok(listed.some((c:any)=>c.id===campaignId));await request('select-campaign',{campaignId},players[0]);
 players[3].active=false;await request('disconnect',{clientId:players[3].clientId},players[3]);assert.equal((await live(players[0])).view.status,'paused');
 await live(players[3],true);players[3].active=true;for(const p of players)await command(p,{type:'pause_vote',pause:false});assert.equal((await live(players[0])).view.status,'running');
 assert.equal(heartbeatFailure,undefined);
 console.log(JSON.stringify({ok:true,url:base,campaignId,players:4,checks:['JSON health','origin protection','one-use invitations','private views','shared ticking','four founded ports','ownership','idempotency','save','seat takeover','recovery','resume list','disconnect pause','unanimous resume']}));
}finally{
 clearInterval(heartbeat);for(const p of players)p.active=false;
 await Promise.allSettled(players.map(p=>request('disconnect',{clientId:p.clientId},p)));
}
