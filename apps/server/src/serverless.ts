import {compatibleCampaign} from './campaign-compatibility.ts';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {checkRoomPassword,configurePlayer,roomAccess,roomSummary} from './lobby.ts';
import {CONTENT_VERSION} from '../../../packages/content/src/index.ts';
import {createCampaignSchema,commandSchema,joinRoomSchema} from '../../../packages/protocol/src/index.ts';
import {advanceTick,applyCommand,createCampaign,playerView,setConnected,type CampaignState} from '../../../packages/simulation/src/index.ts';
import type {AtomicStore} from './atomic-store.ts';

interface Identity {seatId:string;kind:'session'|'recovery'|'invitation';expires?:number;used?:boolean}
export interface CampaignDocument {
 state:CampaignState;
 identities:Record<string,Identity>;
 presence:Record<string,{clientId:string;seenAt:number}>;
 clock:number;
 listedAt?:number;
}
export interface ApiRequest {method:string;path:string;origin:string;headers:Record<string,string|undefined>;body?:unknown;ip?:string}
export interface ApiResponse {status:number;data:unknown;cookies?:string[]}
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const token=(id:string)=>id+'.'+randomBytes(24).toString('base64url');
const tokenCampaign=(value:string)=>/^([a-f0-9-]{36})\.[A-Za-z0-9_-]{32}$/.exec(value)?.[1];
function fail(key:string,status=400):never{throw Object.assign(new Error(key),{status})}
const leaseMs=15000;
function compatible(doc:CampaignDocument){if(!compatibleCampaign(doc.state))fail('error.campaign_version',409)}
function identity(doc:CampaignDocument,value:string,kind:Identity['kind'],now:number){const i=doc.identities[hash(value)];return i?.kind===kind&&!i.used&&(!i.expires||i.expires>now)?i:null}

/** Advance only while a human lease was valid. Requests after everyone left cannot farm offline time. */
export function advanceDocument(doc:CampaignDocument,now:number){
 now=Math.max(now,doc.clock);
 function until(at:number){
  if(doc.state.status==='running'){
   const ticks=Math.max(0,Math.floor((at-doc.clock)*doc.state.speed/50));
   // All leases last 15s. This cap also bounds work for corrupt/old documents.
   if(ticks>1200)fail('error.storage',503);
   for(let i=0;i<ticks;i++)doc.state=advanceTick(doc.state);
   doc.clock+=ticks*50/doc.state.speed;
  }else doc.clock=at;
 }
 const expired=Object.entries(doc.presence).filter(([,p])=>p.seenAt+leaseMs<=now).sort((a,b)=>a[1].seenAt-b[1].seenAt);
 for(const [seatId,p]of expired){until(Math.max(doc.clock,p.seenAt+leaseMs));setConnected(doc.state,seatId,false);delete doc.presence[seatId]}
 until(now);
}

/** Stateless HTTP authority for Vercel. Every mutation is retried against the latest shared revision. */
export function createServerlessApi(store:AtomicStore,clock=()=>Date.now()){
 async function update<T>(id:string,fn:(doc:CampaignDocument,revision:number)=>T):Promise<T>{
  for(let attempt=0;attempt<12;attempt++){
   const saved=await store.read<CampaignDocument>(id);if(!saved)fail('error.route',404);
   compatible(saved.value);const result=fn(saved.value,saved.revision+1);
   if(await store.write(id,saved.value,saved.revision))return result;
  }
  fail('error.storage',503);
 }
 async function advertise(doc:CampaignDocument,now:number){
  const summary=roomSummary(doc.state,now);if(!summary)return;
  for(let attempt=0;attempt<12;attempt++){
   const saved=await store.read<Record<string,NonNullable<ReturnType<typeof roomSummary>>>>('__rooms__');
   const rows=Object.fromEntries(Object.entries(saved?.value??{}).filter(([,r])=>r.updatedAt>now-90000));
   if(doc.state.status==='lobby'&&Object.values(doc.presence).some(p=>p.seenAt+leaseMs>now))rows[doc.state.id]=summary;else delete rows[doc.state.id];
   if(Object.keys(rows).length>200)delete rows[Object.values(rows).sort((a,b)=>a.updatedAt-b.updatedAt)[0].id];
   if(await store.write('__rooms__',rows,saved?.revision??0))return;
  }
 }
 return async function handle(req:ApiRequest):Promise<ApiResponse>{
  const now=clock(),ok=(data:unknown,status=200,cookies?:string[]):ApiResponse=>({status,data,...(cookies?{cookies}:{})});
  try{
   const {method,path}=req;
   if(method!=='GET'&&method!=='POST')fail('error.route',405);
   if(method==='POST'&&req.headers.origin!==req.origin)fail('error.origin',403);
   if(method==='POST'&&!req.headers['content-type']?.startsWith('application/json'))fail('error.command',415);
   if(method==='POST'&&['/api/join','/api/rooms/join'].includes(path)&&store.allowJoin&&!await store.allowJoin(hash(req.ip??'unknown')))fail('error.rate',429);
   const body=(req.body??{}) as Record<string,unknown>;
   const cookies=Object.fromEntries((req.headers.cookie??'').split(';').map(s=>s.trim().split('=').slice(0,2)).filter(p=>p.length===2));
   const session=(campaignId:string,seatId:string)=>({campaignId,seatId,transport:'http'});
   const cookie=(value:string,name='petunya_session')=>`${name}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000${req.origin.startsWith('https:')?'; Secure':''}`;
   const membershipCookies=(value:string,id:string)=>[cookie(value),cookie(value,'petunya_campaign_'+id)];
   async function auth(value=cookies.petunya_session){
    const id=value&&tokenCampaign(value);if(!id)return null;
    const saved=await store.read<CampaignDocument>(id);if(!saved)return null;
    const member=identity(saved.value,value,'session',now);return member?{id,member,doc:saved.value,token:value}:null;
   }
   if(path==='/api/health'){
    // Includes a real storage probe, so deployment checks cannot mistake a static shell for a working game.
    await store.read('__health__');return ok({ok:true,contentVersion:CONTENT_VERSION,transport:'http'});
   }
   if(path==='/api/rooms'&&method==='GET'){
    const directory=await store.read<Record<string,NonNullable<ReturnType<typeof roomSummary>>>>('__rooms__');
    return ok(Object.values(directory?.value??{}).filter(r=>r.updatedAt>now-30000&&r.status==='lobby'&&r.players<r.maxPlayers).sort((a,b)=>b.updatedAt-a.updatedAt));
   }
   if(path==='/api/rooms/join'&&method==='POST'){
    const parsed=joinRoomSchema.safeParse(body);if(!parsed.success)fail('error.command');
    const p=parsed.data,id=p.campaignId,st=token(id),recovery=token(id);
    const seatId=await update(id,doc=>{
     if(doc.state.status!=='lobby'||doc.state.config.mode==='solo'||!doc.state.room||!Object.values(doc.presence).some(p=>p.seenAt+leaseMs>now))fail('error.lobby',409);
     checkRoomPassword(doc.state.room,p.password);
     const seat=Object.values(doc.state.seats).find(s=>!s.human);if(!seat)fail('error.lobby',409);
     seat.human=true;configurePlayer(doc.state,seat.id,p.profile);
     for(const i of Object.values(doc.identities))if(i.kind==='invitation'&&i.seatId===seat.id)i.used=true;
     doc.identities[hash(st)]={kind:'session',seatId:seat.id};doc.identities[hash(recovery)]={kind:'recovery',seatId:seat.id};return seat.id;
    });
    return ok({...session(id,seatId),recoveryCode:recovery},200,membershipCookies(st,id));
   }
   if(path==='/api/campaigns'&&method==='POST'){
    const parsed=createCampaignSchema.safeParse(body);if(!parsed.success)fail('error.command');
    if(Object.keys(cookies).filter(k=>k.startsWith('petunya_campaign_')).length>=24||!await store.allowCreation(hash(req.ip??'unknown')))fail('error.rate',429);
    const p=parsed.data,id=randomUUID(),sessionToken=token(id),recovery=token(id);
    const doc:CampaignDocument={state:createCampaign(id,p.name,p.map,p.seed,p.faction,p.difficulty,p.startingAge,p.startingResources,p.mode),identities:{[hash(sessionToken)]:{seatId:'seat-1',kind:'session'},[hash(recovery)]:{seatId:'seat-1',kind:'recovery'}},presence:{},clock:now};
    if(p.mode!=='solo')doc.state.room=roomAccess(p.visibility,p.password);configurePlayer(doc.state,'seat-1',p.profile);
    if(!await store.write(id,doc,0))fail('error.storage',503);
    return ok({...session(id,'seat-1'),recoveryCode:recovery},201,membershipCookies(sessionToken,id));
   }
   if(path==='/api/join'&&method==='POST'){
    const value=typeof body.token==='string'?body.token:'',id=tokenCampaign(value);if(!id)fail('error.invitation',403);
    const st=token(id),recovery=token(id);
    const seatId=await update(id,doc=>{
     const invite=identity(doc,value,'invitation',now);if(!invite)fail('error.invitation',403);
     if(doc.state.status!=='lobby'||doc.state.seats[invite.seatId].human)fail('error.lobby',409);
     checkRoomPassword(doc.state.room,body.password);configurePlayer(doc.state,invite.seatId,body.profile);
     invite.used=true;doc.state.seats[invite.seatId].human=true;
     doc.identities[hash(st)]={kind:'session',seatId:invite.seatId};doc.identities[hash(recovery)]={kind:'recovery',seatId:invite.seatId};return invite.seatId;
    });
    return ok({...session(id,seatId),recoveryCode:recovery},200,membershipCookies(st,id));
   }
   if(path==='/api/recover'&&method==='POST'){
    const value=typeof body.code==='string'?body.code:'',id=tokenCampaign(value);if(!id)fail('error.recovery',403);const st=token(id);
    const seatId=await update(id,doc=>{
     const recovery=identity(doc,value,'recovery',now);if(!recovery)fail('error.recovery',403);
     // Rotate sessions for this seat. Recovery does not create an unlimited trail of valid credentials.
     for(const [key,i]of Object.entries(doc.identities))if(i.seatId===recovery.seatId&&i.kind==='session')delete doc.identities[key];
     doc.identities[hash(st)]={kind:'session',seatId:recovery.seatId};return recovery.seatId;
    });
    return ok(session(id,seatId),200,membershipCookies(st,id));
   }
   if(path==='/api/campaigns'&&method==='GET'){
    const memberships=await Promise.all(Object.entries(cookies).filter(([k])=>k.startsWith('petunya_campaign_')).slice(0,24).map(([,value])=>auth(value)));
    return ok(memberships.filter(m=>m!==null).map(m=>({id:m.id,name:m.doc.state.name,map:m.doc.state.config.map,status:m.doc.state.status,seatId:m.member.seatId,compatible:compatibleCampaign(m.doc.state)})));
   }
   if(path==='/api/select-campaign'&&method==='POST'){
    if(typeof body.campaignId!=='string'||!/^[-a-f0-9]{36}$/.test(body.campaignId))fail('error.command');
    const a=await auth(cookies['petunya_campaign_'+body.campaignId]);if(!a||a.id!==body.campaignId)fail('error.owner',403);compatible(a.doc);
    return ok(session(a.id,a.member.seatId),200,[cookie(a.token)]);
   }
   const a=await auth();
   if(path==='/api/session'&&method==='GET')return ok(a?session(a.id,a.member.seatId):null);
   if(!a)fail('error.owner',403);
   compatible(a.doc);
   if(path==='/api/invitations'&&method==='POST'){
    if(a.member.seatId!=='seat-1')fail('error.owner',403);const seatId=body.seatId;
    if(typeof seatId!=='string'||seatId==='seat-1'||!Object.hasOwn(a.doc.state.seats,seatId)||a.doc.state.config.mode==='solo')fail('error.lobby',409);
    const value=token(a.id);
    await update(a.id,doc=>{
     if(doc.state.status!=='lobby'||doc.state.seats[seatId].human)fail('error.lobby',409);
     for(const [key,i]of Object.entries(doc.identities))if(i.kind==='invitation'&&(i.seatId===seatId||i.expires!<=now))delete doc.identities[key];
     doc.identities[hash(value)]={kind:'invitation',seatId,expires:now+86400000};
    });
    return ok({url:req.origin+'/?invite='+value},201);
   }
   if(['/api/live','/api/command','/api/disconnect'].includes(path)&&method==='POST'){
    const clientId=body.clientId;if(typeof clientId!=='string'||!/^[a-f0-9-]{36}$/.test(clientId))fail('error.command');
    if(path==='/api/command'&&!commandSchema.safeParse(body.command).success)fail('error.command');
    const result=await update(a.id,(doc,revision)=>{
     if(!identity(doc,a.token,'session',now))fail('error.owner',403);
     const at=Math.max(now,doc.clock);advanceDocument(doc,at);const seatId=a.member.seatId,presence=doc.presence[seatId];
     if(path==='/api/disconnect'){
      if(presence?.clientId===clientId){delete doc.presence[seatId];setConnected(doc.state,seatId,false);doc.clock=at}return {ok:true};
     }
     if(body.connect===true&&path==='/api/live'){
      if(!doc.state.seats[seatId].connected)setConnected(doc.state,seatId,true);
      doc.presence[seatId]={clientId,seenAt:at};
     }else{
      if(!presence)fail('disconnected',409);
      if(presence.clientId!==clientId)fail('error.owner',409);
      presence.seenAt=Math.max(presence.seenAt,at);
     }
     let commandResult;
     if(path==='/api/command'){
      const oldStatus=doc.state.status,oldSpeed=doc.state.speed,applied=applyCommand(doc.state,seatId,body.command);
      doc.state=applied.state;commandResult=applied.result;
      // Preserve the sub-tick remainder. Frequent ordinary commands must not slow the simulation clock.
      if(doc.state.status!==oldStatus||doc.state.speed!==oldSpeed)doc.clock=at;
     }
     return {revision,contentVersion:CONTENT_VERSION,view:playerView(doc.state,seatId),...(commandResult?{result:commandResult}:{})};
    });
    const latest=await store.read<CampaignDocument>(a.id);if(latest&&(body.connect===true||path==='/api/disconnect'||path==='/api/command'&&latest.value.state.status!=='lobby'||!latest.value.listedAt||now-latest.value.listedAt>=10000)){await advertise(latest.value,now);await update(a.id,doc=>{doc.listedAt=now})}
    return ok(result);
   }
   fail('error.route',404);
  }catch(e){const err=e as Error&{status?:number};return {status:err.status??503,data:{key:err.message?.startsWith('error.')?err.message:'error.storage'}}}
 };
}
