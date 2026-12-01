import {configurePlayer} from './lobby.ts';
import {parentPort,workerData} from 'node:worker_threads';
import {performance} from 'node:perf_hooks';
import {advanceTick,applyCommand,playerView,setConnected,visible} from '../../../packages/simulation/src/index.ts';
import {CONTENT_VERSION} from '../../../packages/content/src/index.ts';
import {repository} from './storage.ts';
const port=parentPort!;
const repo=await repository();await repo.initialize();const stored=await repo.load(workerData.campaignId);if(!stored)throw new Error('Missing campaign');let state=stored.snapshot,revision=stored.revision;
if(state.config.contentVersion!==CONTENT_VERSION)throw new Error('Unsupported content version; retain the matching server image');
for(const seat of Object.values(state.seats))seat.connected=false;
if(state.status!=='lobby'&&state.status!=='finished'){state.status='suspended';state.pauseReason='disconnect'}
let tail:Promise<unknown>=Promise.resolve(),closed=false,tickQueued=false,lastDurable=structuredClone(state),lastPublish=0;
const metrics={ticks:0,lastTickMs:0,maxTickMs:0,failures:0};
function views(){const views=Object.fromEntries(Object.values(state.seats).filter(s=>s.connected).map(s=>[s.id,playerView(state,s.id)]));port.postMessage({type:'views',views,metrics})}
async function persist(entry?:{seatId:string;command:unknown}){revision=await repo.save(state,revision,entry);lastDurable=structuredClone(state)}
function queue(fn:()=>Promise<void>){tail=tail.then(fn).catch(e=>{metrics.failures++;state=structuredClone(lastDurable);state.status='paused';state.pauseReason='storage';port.postMessage({type:'error',key:'error.storage',message:e.message})})}
port.on('message',m=>queue(async()=>{
 if(m.type==='command'){const r=applyCommand(state,m.seatId,m.command);if(r.state!==state){state=r.state;await persist(r.result.accepted?{seatId:m.seatId,command:m.command}:undefined)}if(!r.result.accepted&&process.env.NODE_ENV==='production')console.warn(JSON.stringify({event:'command_rejected',campaignId:state.id,seatId:m.seatId,key:r.result.key,tick:state.tick}));port.postMessage({type:'result',requestId:m.requestId,result:r.result});views()}
 if(m.type==='connection'){setConnected(state,m.seatId,m.connected);await persist();views();port.postMessage({type:'reply',requestId:m.requestId})}
 if(m.type==='claim'){if(state.status!=='lobby'||state.seats[m.seatId].human)throw new Error('Seat unavailable');configurePlayer(state,m.seatId,m.profile);state.seats[m.seatId].human=true;await persist();port.postMessage({type:'reply',requestId:m.requestId});views()}
 if(m.type==='inspect')port.postMessage({type:'reply',requestId:m.requestId,data:{status:state.status,seats:state.seats,mode:state.config.mode}});
 if(m.type==='shutdown'){closed=true;for(const seat of Object.values(state.seats))seat.connected=false;if(state.status!=='lobby'&&state.status!=='finished'){state.status='suspended';state.pauseReason='disconnect'}await persist();await repo.close();port.postMessage({type:'reply',requestId:m.requestId});port.close()}
}));
const timer=setInterval(()=>{if(closed){clearInterval(timer);return}if(tickQueued)return;tickQueued=true;queue(async()=>{try{if(state.status!=='running')return;const start=performance.now();for(let i=0;i<state.speed;i++)state=advanceTick(state);metrics.lastTickMs=performance.now()-start;metrics.maxTickMs=Math.max(metrics.maxTickMs,metrics.lastTickMs);metrics.ticks++;if(state.tick%20<state.speed||state.status==='finished')await persist();if(state.tick-lastPublish>=10){lastPublish=state.tick;views()}else if(state.tick%2<state.speed){const moves=Object.fromEntries(Object.values(state.seats).filter(seat=>seat.connected).map(seat=>[seat.id,Object.values(state.units).filter(u=>u.nationId===seat.nationId||visible(state,seat.nationId,u)).map(u=>({id:u.id,x:u.x,y:u.y,health:u.health,morale:u.morale,supply:u.supply}))]));port.postMessage({type:'movement',tick:state.tick,moves})}}finally{tickQueued=false}})},50);
port.postMessage({type:'ready'});
