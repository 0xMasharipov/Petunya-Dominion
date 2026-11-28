import test from 'node:test';
import assert from 'node:assert/strict';
import {HttpCampaignSocket} from './HttpCampaignSocket.ts';
import {encode,decode} from '../../../../packages/protocol/src/msgpack.ts';

test('HTTP transport preserves command order, ignores late views, settles results and closes an old seat owner',async()=>{
 const originalFetch=globalThis.fetch,originalWindow=Object.getOwnPropertyDescriptor(globalThis,'window');
 Object.defineProperty(globalThis,'window',{value:new EventTarget(),configurable:true});
 const packets:any[]=[],issued:number[]=[];let resolvePoll!:(response:Response)=>void,ownerLost=false;
 globalThis.fetch=async(input,init)=>{
  const path=String(input),body=JSON.parse(String(init?.body??'{}'));
  if(path.endsWith('/disconnect'))return Response.json({ok:true});
  if(path.endsWith('/live')&&body.connect)return Response.json({revision:1,view:{tick:1},contentVersion:'test'});
  if(path.endsWith('/live')){
   if(ownerLost)return Response.json({key:'error.owner'},{status:409});
   return new Promise<Response>(resolve=>{resolvePoll=resolve});
  }
  issued.push(body.command.sequence);
  return Response.json({revision:body.command.sequence+2,view:{tick:body.command.sequence+2},result:{id:body.command.id,accepted:true}});
 };
 const socket=new HttpCampaignSocket();
 try{
  socket.onmessage=e=>packets.push(decode(new Uint8Array(e.data)));
  await new Promise<void>(resolve=>{socket.onopen=()=>resolve()});
  assert.deepEqual(packets.map(p=>p.type),['state','hello']);
  const poll=(socket as any).poll() as Promise<void>;
  socket.send(encode({id:'command-one',sequence:1}));socket.send(encode({id:'command-two',sequence:2}));
  await (socket as any).tail;
  resolvePoll(Response.json({revision:2,view:{tick:2}}));await poll;
  assert.deepEqual(issued,[1,2]);assert.deepEqual(packets.filter(p=>p.type==='state').map(p=>p.view.tick),[1,3,4]);assert.equal(packets.filter(p=>p.type==='result').length,2);
  ownerLost=true;let closeCode=0;socket.onclose=e=>{closeCode=e.code};await (socket as any).poll();assert.equal(closeCode,4001);assert.equal(socket.readyState,3);
 }finally{socket.close();globalThis.fetch=originalFetch;if(originalWindow)Object.defineProperty(globalThis,'window',originalWindow);else Reflect.deleteProperty(globalThis,'window')}
});
