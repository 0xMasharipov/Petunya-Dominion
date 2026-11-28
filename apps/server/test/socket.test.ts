import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import type {AddressInfo} from 'node:net';
import {createGameServer} from '../src/server.ts';
import {CONTENT_VERSION} from '../../../packages/content/src/index.ts';
import {encode,decode} from '../../../packages/protocol/src/msgpack.ts';
import {applyViewDelta,type ViewDelta} from '../../../packages/protocol/src/view-delta.ts';
import type {PlayerView} from '../../../packages/simulation/src/types.ts';

test('four real WebSockets authenticate, apply deltas, preserve private state and recover one controlling seat',async context=>{
 const directory=await mkdtemp(join(tmpdir(),'petunya-sockets-'));
 const savedDirectory=process.env.DATA_DIR;process.env.DATA_DIR=directory;
 const app=await createGameServer();
 const packageName='ws';const {default:WebSocket}=await import(packageName);
 const clients:any[]=[];
 try {
  let address:AddressInfo;
  try{address=await app.listen(0) as AddressInfo}catch(error){
   if(['EPERM','EACCES'].includes((error as NodeJS.ErrnoException).code??'')){context.skip('Execution environment prohibits local socket binding');return}
   throw error;
  }
  const origin=`http://127.0.0.1:${address.port}`;
  async function post(path:string,data:unknown,cookie='') {
   const response=await fetch(origin+'/api/'+path,{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify(data)});
   assert.ok(response.ok,`${path}: ${response.status} ${await response.clone().text()}`);
   return {data:await response.json() as any,cookie:response.headers.getSetCookie().map(v=>v.split(';')[0]).join('; ')};
  }
  async function connect(cookie:string) {
   const ws=new WebSocket(origin.replace('http:','ws:')+'/ws',{headers:{origin,cookie}});clients.push(ws);
   let view:PlayerView|null=null,sequence=0,patches=0;
   const errors:unknown[]=[],waiters=new Set<()=>void>(),results=new Map<string,any>();
   ws.on('message',(bytes:Buffer)=>{
    try {
     const message=decode(new Uint8Array(bytes)) as any;
     if(message.type==='state')view=message.view;
     if(message.type==='patch'){assert.ok(view);view=applyViewDelta(view,message.delta as ViewDelta);patches++}
     if(message.type==='result')results.set(message.result.id,message.result);
     if(message.type==='error')errors.push(message.key);
     if(view)sequence=Math.max(sequence,view.seats.find(s=>s.id===view!.seatId)?.sequence??0);
    }catch(error){errors.push(error)}
    for(const wake of waiters)wake();
   });
   function until<T>(check:()=>T|undefined):Promise<T> {
    return new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>{waiters.delete(wake);reject(new Error(`Socket timed out; errors: ${errors.map(String)}`))},10000);
     function wake(){try{assert.deepEqual(errors,[]);const result=check();if(result!==undefined){clearTimeout(timer);waiters.delete(wake);resolve(result)}}catch(error){clearTimeout(timer);waiters.delete(wake);reject(error)}}
     waiters.add(wake);wake();
    });
   }
   await until(()=>view??undefined);
   return {ws,get view(){return view!},get patches(){return patches},until,
    async command(payload:unknown,id=randomUUID()) {
     const command={id,sequence:++sequence,contentVersion:CONTENT_VERSION,payload};
     ws.send(encode(command));return until(()=>results.get(id));
    },
   };
  }
  const host=await post('campaigns',{name:'Socket acceptance',map:'iron_crescent',faction:'azure'});
  const seats=[await connect(host.cookie)],cookies=[host.cookie];
  for(let i=2;i<=4;i++){
   const invitation=await post('invitations',{seatId:`seat-${i}`},host.cookie);
   const joined=await post('join',{token:new URL(invitation.data.url).searchParams.get('invite')});
   cookies.push(joined.cookie);seats.push(await connect(joined.cookie));
  }
  for(const seat of seats)assert.equal((await seat.command({type:'ready',ready:true})).accepted,true);
  assert.equal((await seats[0].command({type:'start'})).accepted,true);
  for(const seat of seats)await seat.until(()=>seat.view.status==='running'?true:undefined);
  for(const [index,seat]of seats.entries()){
   assert.equal(seat.view.nation.id,`nation-${index+1}`);
   assert.equal(seat.view.settlements.length,0);
   assert.ok(seat.view.units.every(u=>u.nationId===seat.view.nation.id));
   assert.ok(seat.view.publicNations.every(n=>!('gold' in n)&&!('research' in n)));
  }
  const target=seats[0].view.units[0];
  assert.equal((await seats[1].command({type:'order',unitIds:[target.id],order:'move',x:Math.round(target.x),y:Math.round(target.y)})).key,'error.owner');
  const commandId=randomUUID();
  assert.equal((await seats[0].command({type:'tax',policy:'low'},commandId)).accepted,true);
  await seats[0].until(()=>seats[0].view.nation.tax==='low'?true:undefined);
  const repeated=await seats[0].command({type:'tax',policy:'high'},commandId);
  assert.equal(repeated.accepted,true);
  seats[3].ws.close();
  await seats[0].until(()=>seats[0].view.status==='paused'?true:undefined);
  for(const seat of seats.slice(0,3))assert.equal((await seat.command({type:'ai_vote'})).accepted,true);
  await seats[0].until(()=>seats[0].view.status==='running'?true:undefined);
  const restored=await connect(cookies[3]);
  assert.equal(restored.view.status,'paused');
  assert.equal(restored.view.seats.find(s=>s.id==='seat-4')?.defensiveAI,false);
  const recovered=await post('recover',{code:host.data.recoveryCode});
  const closed=new Promise<number>(resolve=>seats[0].ws.once('close',resolve));
  const replacement=await connect(recovered.cookie);
  assert.equal(await closed,4001);
  assert.equal(replacement.view.seatId,'seat-1');
  assert.equal(replacement.view.nation.tax,'low');
  assert.ok(seats.some(s=>s.patches>0));
 }finally {
  for(const ws of clients)ws.terminate();
  await app.close();
  if(savedDirectory===undefined)delete process.env.DATA_DIR;else process.env.DATA_DIR=savedDirectory;
  await rm(directory,{recursive:true,force:true});
 }
});
