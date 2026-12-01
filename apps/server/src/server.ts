import {checkRoomPassword,configurePlayer,roomAccess,roomSummary} from './lobby.ts';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import type {Server,IncomingMessage,ServerResponse} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {Worker} from 'node:worker_threads';
import {createCampaign} from '../../../packages/simulation/src/state.ts';
import {CONTENT_VERSION} from '../../../packages/content/src/index.ts';
import {createCampaignSchema,joinRoomSchema} from '../../../packages/protocol/src/index.ts';
import {encode,decode} from '../../../packages/protocol/src/msgpack.ts';
import {diffView} from '../../../packages/protocol/src/view-delta.ts';
import type {PlayerView} from '../../../packages/simulation/src/types.ts';
import {repository,type Identity,type Repository} from './storage.ts';
interface Socket {readyState:number;bufferedAmount:number;send(data:Uint8Array):void;close(code?:number,reason?:string):void;on(event:string,fn:(...args:any[])=>void):void;ping():void;terminate():void}
interface Room {worker:Worker;pending:Map<string,{resolve:(data:any)=>void;reject:(e:Error)=>void;timer:ReturnType<typeof setTimeout>}>;ready:Promise<void>;sockets:Map<string,Socket>;metrics:Record<string,number>;failed:boolean}
const secret=()=>randomBytes(32).toString('base64url');
export const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
function cookie(headers:IncomingMessage['headers']) {return headers.cookie?.split(';').map(v=>v.trim()).find(v=>v.startsWith('petunya_session='))?.slice(16)}
export async function createGameServer(repo?:Repository) {
 repo??=await repository();await repo.initialize();const rooms=new Map<string,Room>(),rate=new Map<string,{tokens:number;at:number}>();let closing=false;
 const baselines=new WeakMap<Socket,{view:PlayerView;fullAt:number}>();
 function publish(ws:Socket,view:PlayerView) {
  const previous=baselines.get(ws),full=encode({type:'state',view});
  let packet=full;
  if(previous&&view.tick-previous.fullAt<600) {
   const patch=encode({type:'patch',delta:diffView(previous.view,view)});
   if(patch.length<full.length)packet=patch;
  }
  ws.send(packet);
  baselines.set(ws,{view,fullAt:packet===full?view.tick:previous!.fullAt});
  return packet.length;
 }
 const send=(res:ServerResponse,status:number,data:unknown,headers:Record<string,string|string[]>={})=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...headers});res.end(JSON.stringify(data))};
 function origin(req:IncomingMessage){return process.env.PUBLIC_ORIGIN??`http://${req.headers.host}`}
 function rateCheck(key:string,limit=30){const now=Date.now(),entry=rate.get(key)??{tokens:limit,at:now};entry.tokens=Math.min(limit,entry.tokens+(now-entry.at)*limit/1000);entry.at=now;if(rate.size>10000)rate.clear();rate.set(key,entry);if(entry.tokens<1)return false;entry.tokens--;return true}
 async function authenticate(req:IncomingMessage){const token=cookie(req.headers);if(!token)return null;const i=await repo!.identity(hash(token));return i?.kind==='session'&&!i.used&&(i.expires===null||i.expires>Date.now())?i:null}
 const identity=(token:string,campaignId:string,seatId:string,kind:Identity['kind'],expires:number|null=null):Identity=>({hash:hash(token),campaignId,seatId,kind,expires,used:false});
 const campaignCookies=(session:string,campaignId:string)=>[sessionCookie(session),sessionCookie(session).replace('petunya_session=',`petunya_campaign_${campaignId}=`)];
 const sessionCookie=(session:string)=>`petunya_session=${session}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000${process.env.NODE_ENV==='production'?'; Secure':''}`;
 function call(room:Room,type:string,data:Record<string,unknown>={}) {if(room.failed)return Promise.reject(new Error('Campaign worker unavailable'));const requestId=randomUUID();return new Promise<any>((resolve,reject)=>{const timer=setTimeout(()=>{room.pending.delete(requestId);reject(new Error('Worker request timeout'))},15000);room.pending.set(requestId,{resolve,reject,timer});room.worker.postMessage({type,requestId,...data})})}
 async function getRoom(campaignId:string) {
  const saved=await repo!.load(campaignId);if(!saved)throw Object.assign(new Error('error.route'),{status:404});if(saved.snapshot.config.contentVersion!==CONTENT_VERSION)throw Object.assign(new Error('error.campaign_version'),{status:409});
  const existing=rooms.get(campaignId);if(existing){await existing.ready;return existing}
  if([...rooms.values()].filter(r=>r.sockets.size>0&&!r.failed).length>=Number(process.env.MAX_ACTIVE_CAMPAIGNS??16)||rooms.size>=32)throw Object.assign(new Error('error.capacity'),{status:503});
  const workerPath=new URL(import.meta.url.endsWith('.ts')?'./worker.ts':'./worker.js',import.meta.url),worker=new Worker(workerPath,{workerData:{campaignId}});
  let readyResolve:()=>void,readyReject:(e:Error)=>void;const ready=new Promise<void>((resolve,reject)=>{readyResolve=resolve;readyReject=reject});
  const room:Room={worker,pending:new Map(),ready,sockets:new Map(),metrics:{},failed:false};rooms.set(campaignId,room);
  worker.on('message',m=>{if(m.type==='ready')readyResolve();if(m.type==='views'){room.metrics={...room.metrics,...m.metrics};for(const [seatId,ws] of room.sockets){if(ws.readyState!==1||!m.views[seatId])continue;if(ws.bufferedAmount>512*1024){ws.close(1013,'Slow connection');continue}room.metrics.bytes=(room.metrics.bytes??0)+publish(ws,m.views[seatId])}}if(m.type==='movement'){for(const [seatId,ws] of room.sockets)if(ws.readyState===1&&ws.bufferedAmount<512*1024){const packet=encode({type:'movement',tick:m.tick,units:m.moves[seatId]??[]});ws.send(packet);room.metrics.bytes=(room.metrics.bytes??0)+packet.length}}if(m.requestId){const p=room.pending.get(m.requestId);if(p){clearTimeout(p.timer);room.pending.delete(m.requestId);p.resolve(m.data??m.result)}}if(m.type==='error'){for(const p of room.pending.values()){clearTimeout(p.timer);p.reject(new Error('error.storage'))}room.pending.clear();for(const ws of room.sockets.values())ws.send(encode({type:'error',key:m.key}))}});
  worker.on('error',e=>{room.failed=true;readyReject(e);for(const p of room.pending.values()){clearTimeout(p.timer);p.reject(e)}room.pending.clear();for(const ws of room.sockets.values())ws.close(1011,'Campaign unavailable')});worker.on('exit',()=>{room.failed=true;for(const p of room.pending.values()){clearTimeout(p.timer);p.reject(new Error('Campaign worker stopped'))}room.pending.clear()});
  await ready;return room;
 }
 async function body(req:IncomingMessage){let data='';for await(const chunk of req){data+=chunk;if(data.length>32768)throw Object.assign(new Error('error.command'),{status:413})}return JSON.parse(data||'{}')}
 async function handler(req:IncomingMessage,res:ServerResponse) {
  try{
   const url=new URL(req.url??'/',origin(req)),method=req.method??'GET',path=url.pathname;
   if(path.startsWith('/api/')&&!rateCheck(req.socket.remoteAddress??'local',10))return send(res,429,{key:'error.rate'});
   if(method==='POST'&&req.headers.origin!==origin(req))return send(res,403,{key:'error.origin'});
   if(path==='/api/health')return send(res,200,{ok:!closing,contentVersion:CONTENT_VERSION,campaigns:rooms.size});
   if(path==='/api/campaigns'&&method==='POST') {
    const parsed=createCampaignSchema.safeParse(await body(req));if(!parsed.success)return send(res,400,{key:'error.command'});const p=parsed.data,id=randomUUID(),state=createCampaign(id,p.name,p.map,p.seed,p.faction,p.difficulty,p.startingAge,p.startingResources,p.mode);
    if(p.mode!=='solo')state.room=roomAccess(p.visibility,p.password);configurePlayer(state,'seat-1',p.profile);
    await repo!.save(state,0);const token=secret(),recovery=secret();await repo!.addIdentity(identity(token,id,'seat-1','session'));await repo!.addIdentity(identity(recovery,id,'seat-1','recovery'));
    return send(res,201,{campaignId:id,seatId:'seat-1',recoveryCode:recovery},{'set-cookie':campaignCookies(token,id)});
   }
   if(path==='/api/rooms'&&method==='GET'){
    const listed=[];for(const [id,room]of rooms){if(room.failed||!room.sockets.size)continue;const stored=await repo!.load(id);if(!stored)continue;const info=roomSummary(stored.snapshot,Date.now());if(info&&info.status==='lobby'&&info.players<info.maxPlayers)listed.push(info)}return send(res,200,listed);
   }
   if(path==='/api/rooms/join'&&method==='POST'){
    const parsed=joinRoomSchema.safeParse(await body(req));if(!parsed.success)return send(res,400,{key:'error.command'});
    const p=parsed.data,stored=await repo!.load(p.campaignId);if(!stored?.snapshot.room||stored.snapshot.config.mode==='solo')return send(res,409,{key:'error.lobby'});
    checkRoomPassword(stored.snapshot.room,p.password);
    const room=await getRoom(p.campaignId),info=await call(room,'inspect');if(!room.sockets.size||info.status!=='lobby')return send(res,409,{key:'error.lobby'});
    const seat=Object.values(info.seats as Record<string,{id:string;human:boolean}>).find(s=>!s.human);if(!seat)return send(res,409,{key:'error.lobby'});
    const invitation=secret(),token=secret(),recovery=secret();await repo!.addIdentity(identity(invitation,p.campaignId,seat.id,'invitation',Date.now()+60000));
    if(!await repo!.claimInvitation(hash(invitation),identity(token,p.campaignId,seat.id,'session'),identity(recovery,p.campaignId,seat.id,'recovery')))return send(res,409,{key:'error.lobby'});
    await call(room,'claim',{seatId:seat.id,profile:p.profile});return send(res,200,{campaignId:p.campaignId,seatId:seat.id,recoveryCode:recovery},{'set-cookie':campaignCookies(token,p.campaignId)});
   }
   if(path==='/api/recover'&&method==='POST'){const p=await body(req);if(typeof p.code!=='string'||p.code.length>100)return send(res,400,{key:'error.recovery'});const i=await repo!.identity(hash(p.code));if(!i||i.kind!=='recovery')return send(res,403,{key:'error.recovery'});const saved=await repo!.load(i.campaignId);if(saved?.snapshot.config.contentVersion!==CONTENT_VERSION)return send(res,409,{key:'error.campaign_version'});const token=secret();await repo!.addIdentity(identity(token,i.campaignId,i.seatId,'session'));return send(res,200,{campaignId:i.campaignId,seatId:i.seatId},{'set-cookie':campaignCookies(token,i.campaignId)})}
   if(path==='/api/join'&&method==='POST'){const p=await body(req);if(typeof p.token!=='string'||p.token.length>100)return send(res,400,{key:'error.invitation'});const i=await repo!.identity(hash(p.token));if(!i||i.kind!=='invitation'||i.used)return send(res,403,{key:'error.invitation'});const stored=await repo!.load(i.campaignId);checkRoomPassword(stored?.snapshot.room,p.password);const profile=p.profile;if(profile!==undefined&&!joinRoomSchema.shape.profile.safeParse(profile).success)return send(res,400,{key:'error.command'});const room=await getRoom(i.campaignId),info=await call(room,'inspect');if(info.status!=='lobby'||info.seats[i.seatId].human)return send(res,409,{key:'error.lobby'});const token=secret(),recovery=secret();if(!await repo!.claimInvitation(i.hash,identity(token,i.campaignId,i.seatId,'session'),identity(recovery,i.campaignId,i.seatId,'recovery')))return send(res,409,{key:'error.invitation'});await call(room,'claim',{seatId:i.seatId,profile});return send(res,200,{campaignId:i.campaignId,seatId:i.seatId,recoveryCode:recovery},{'set-cookie':campaignCookies(token,i.campaignId)})}
   const auth=await authenticate(req);
   if(path==='/api/campaigns'&&method==='GET'){const campaigns=[];for(const cookie of (req.headers.cookie??'').split(';').map(v=>v.trim()).filter(v=>v.startsWith('petunya_campaign_')).slice(0,32)){const token=cookie.slice(cookie.indexOf('=')+1),membership=await repo!.identity(hash(token));if(membership?.kind!=='session'||membership.used)continue;const stored=await repo!.load(membership.campaignId);if(stored)campaigns.push({id:stored.snapshot.id,name:stored.snapshot.name,map:stored.snapshot.config.map,status:stored.snapshot.status,seatId:membership.seatId,compatible:stored.snapshot.config.contentVersion===CONTENT_VERSION})}return send(res,200,campaigns)}
   if(path==='/api/select-campaign'&&method==='POST'){const p=await body(req);if(typeof p.campaignId!=='string'||!/^[-a-f0-9]{36}$/.test(p.campaignId))return send(res,400,{key:'error.command'});const name=`petunya_campaign_${p.campaignId}=`,token=(req.headers.cookie??'').split(';').map(v=>v.trim()).find(v=>v.startsWith(name))?.slice(name.length),membership=token?await repo!.identity(hash(token)):null;if(!membership||membership.kind!=='session'||membership.campaignId!==p.campaignId||membership.used)return send(res,403,{key:'error.owner'});const saved=await repo!.load(membership.campaignId);if(saved?.snapshot.config.contentVersion!==CONTENT_VERSION)return send(res,409,{key:'error.campaign_version'});return send(res,200,{campaignId:membership.campaignId,seatId:membership.seatId},{'set-cookie':sessionCookie(token!)})}
   if(path==='/api/session'&&method==='GET')return send(res,200,auth?{campaignId:auth.campaignId,seatId:auth.seatId}:null);
   if(path==='/api/invitations'&&method==='POST'){if(!auth||auth.seatId!=='seat-1')return send(res,403,{key:'error.owner'});const p=await body(req),room=await getRoom(auth.campaignId),info=await call(room,'inspect');if(info.status!=='lobby'||info.mode==='solo'||typeof p.seatId!=='string'||p.seatId==='seat-1'||!Object.hasOwn(info.seats,p.seatId)||info.seats[p.seatId].human)return send(res,409,{key:'error.lobby'});const token=secret();await repo!.addIdentity(identity(token,auth.campaignId,p.seatId,'invitation',Date.now()+86400000));return send(res,201,{url:`${origin(req)}/?invite=${token}`})}
   if(path==='/api/metrics'){if(!auth||auth.seatId!=='seat-1')return send(res,403,{key:'error.owner'});return send(res,200,rooms.get(auth.campaignId)?.metrics??{})}
   if(path.startsWith('/api/'))return send(res,404,{key:'error.route'});
   const root=resolve(process.env.WEB_ROOT??'apps/web/dist'),file=resolve(root,'.'+decodeURIComponent(path));if(!file.startsWith(root+sep)&&file!==root)return send(res,403,{key:'error.route'});
   const target=path==='/'?resolve(root,'index.html'):file;let output:string;try{output=(await stat(target)).isFile()?target:resolve(root,'index.html')}catch{output=resolve(root,'index.html')}
   const mime:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json'};
   res.writeHead(200,{'content-type':mime[extname(output)]??'application/octet-stream','x-content-type-options':'nosniff','referrer-policy':'no-referrer'});res.end(await readFile(output));
  }catch(e){const error=e as Error&{status?:number};send(res,error.status??400,{key:error.message.startsWith('error.')?error.message:'error.server'})}
 }
 // Production is Fastify-backed. The dependency-free development adapter shares the same handler and worker boundary.
 let server:Server,fastify:any;
 {const name='fastify';const {default:Fastify}=await import(name);fastify=Fastify({logger:process.env.NODE_ENV==='production',bodyLimit:32768});fastify.removeAllContentTypeParsers();fastify.addContentTypeParser('*',(_req:any,_payload:any,done:any)=>done(null));fastify.all('/*',async(request:any,reply:any)=>{reply.hijack();await handler(request.raw,reply.raw)});await fastify.ready();server=fastify.server}
 const wsPackage='ws';const {WebSocketServer}=await import(wsPackage);const wss=new WebSocketServer({noServer:true,maxPayload:32768});
 server.on('upgrade',(req,socket,head)=>{void(async()=>{const path=new URL(req.url??'/',origin(req));const auth=await authenticate(req);if(closing||path.pathname!=='/ws'||req.headers.origin!==origin(req)||!auth){socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');return}const room=await getRoom(auth.campaignId);if(room.sockets.size===0&&[...rooms.values()].filter(r=>r.sockets.size>0&&!r.failed).length>=Number(process.env.MAX_ACTIVE_CAMPAIGNS??16)){socket.end('HTTP/1.1 503 Service Unavailable\r\n\r\n');return}wss.handleUpgrade(req,socket,head,(ws:Socket)=>{
   const previous=room.sockets.get(auth.seatId);if(previous)previous.close(4001,'Seat handed over');room.sockets.set(auth.seatId,ws);let alive=true;
   ws.on('pong',()=>{alive=true});const heartbeat=setInterval(()=>{if(!alive){ws.terminate();return}alive=false;ws.ping()},15000);
   ws.on('message',(data:Buffer,isBinary:boolean)=>{if(room.sockets.get(auth.seatId)!==ws)return;if(!rateCheck(auth.hash,20)){ws.send(encode({type:'error',key:'error.rate'}));return}try{if(!isBinary)throw new Error('Binary required');const command=decode(new Uint8Array(data));void call(room,'command',{seatId:auth.seatId,command}).then(result=>{if(ws.readyState===1)ws.send(encode({type:'result',result}))}).catch(()=>{if(ws.readyState===1)ws.send(encode({type:'error',key:'error.storage'}))})}catch{ws.send(encode({type:'error',key:'error.command'}))}});
   ws.on('close',()=>{clearInterval(heartbeat);if(room.sockets.get(auth.seatId)===ws){room.sockets.delete(auth.seatId);if(!closing)void call(room,'connection',{seatId:auth.seatId,connected:false}).catch(()=>{})}});
   ws.send(encode({type:'hello',contentVersion:CONTENT_VERSION}));void call(room,'connection',{seatId:auth.seatId,connected:true}).catch(()=>ws.close(1011,'Persistence unavailable'));
  })})().catch(()=>socket.destroy())});
 return {server,repo,rooms,inject:(options:unknown)=>fastify.inject(options),async listen(port=Number(process.env.PORT??3001),host=process.env.HOST??'127.0.0.1'){if(fastify)await fastify.listen({port,host});else await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(port,host,resolve)});return server.address()},async close(){closing=true;for(const room of rooms.values()){for(const ws of room.sockets.values())ws.close(1001,'Maintenance');try{await call(room,'shutdown')}catch{}await room.worker.terminate()}wss.close();if(fastify)await fastify.close();else await new Promise<void>(resolve=>server.close(()=>resolve()));await repo!.close()}};
}
