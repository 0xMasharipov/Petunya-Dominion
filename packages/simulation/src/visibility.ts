import {worldView} from './living-world.ts';
import {BUILDINGS,buildingSize,UNITS} from '../../content/src/index.ts';
import {SpatialIndex} from './spatial.ts';
import type {CampaignState,PlayerView} from './types.ts';
export function buildingVisionRadius(b:{kind:string;enabled:boolean}){return b.enabled&&BUILDINGS[b.kind]?.visionRadius?BUILDINGS[b.kind].visionRadius!:b.kind==='watchtower'?65:35}
export function permission(s:CampaignState,a:string,b:string,kind:string) {return a===b||Object.values(s.treaties).some(t=>t.status==='active'&&t.kind===kind&&((t.from===a&&t.to===b)||(t.from===b&&t.to===a)))}
export interface Source {x:number;y:number;r:number}
interface VisionIndex {maxRadius:number;index:SpatialIndex<Source>;minX:number;minY:number;maxX:number;maxY:number}
const cache=new WeakMap<CampaignState,{tick:number;indexes:Map<string,VisionIndex>}>();
function visionIndex(s:CampaignState,nationId:string) {
 let current=cache.get(s);if(!current||current.tick!==s.tick){current={tick:s.tick,indexes:new Map()};cache.set(s,current)}
 let index=current.indexes.get(nationId);if(index)return index;
 index={maxRadius:65,index:new SpatialIndex<Source>(64),minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
 function insert(source:Source){index!.maxRadius=Math.max(index!.maxRadius,source.r);index!.index.insert(source);index!.minX=Math.min(index!.minX,source.x-source.r);index!.minY=Math.min(index!.minY,source.y-source.r);index!.maxX=Math.max(index!.maxX,source.x+source.r);index!.maxY=Math.max(index!.maxY,source.y+source.r)}
 const allowed=new Set(Object.keys(s.nations).filter(id=>id===nationId||permission(s,nationId,id,'shared_vision')||permission(s,nationId,id,'alliance')));
 for(const b of Object.values(s.buildings))if(allowed.has(b.nationId)&&!b.construction&&b.health>0)insert({x:b.x,y:b.y,r:buildingVisionRadius(b)});
 for(const u of Object.values(s.units))if(allowed.has(u.nationId))insert({x:u.x,y:u.y,r:UNITS[u.kind]?.ship?65:45});
 current.indexes.set(nationId,index);return index;
}
export function visible(s:CampaignState,nationId:string,p:{x:number;y:number}) {const vision=visionIndex(s,nationId);if(p.x<vision.minX||p.x>vision.maxX||p.y<vision.minY||p.y>vision.maxY)return false;return vision.index.near(p,vision.maxRadius).some(v=>(v.x-p.x)**2+(v.y-p.y)**2<=v.r*v.r)}
export function visionSources(s:CampaignState,nationId:string):Source[]{
 const allowed=(id:string)=>id===nationId||permission(s,nationId,id,'shared_vision')||permission(s,nationId,id,'alliance');
 return [...Object.values(s.buildings).filter(b=>allowed(b.nationId)&&!b.construction&&b.health>0).map(b=>({x:b.x,y:b.y,r:buildingVisionRadius(b)})),...Object.values(s.units).filter(u=>allowed(u.nationId)&&!u.embarkedOn).map(u=>({x:u.x,y:u.y,r:UNITS[u.kind]?.ship?65:45}))];
}
export function updateVision(s:CampaignState) {cache.delete(s);for(const n of Object.keys(s.nations)){const seen=s.lastSeen[n]??={};for(const b of Object.values(s.buildings))if(b.nationId!==n&&visible(s,n,b))seen[b.id]={id:b.id,kind:b.kind,nationId:b.nationId,x:b.x,y:b.y,tick:s.tick};for(const [id,b] of Object.entries(seen))if(visible(s,n,b)&&!s.buildings[id])delete seen[id]}}
export function playerView(s:CampaignState,seatId:string):PlayerView {
 const n=s.seats[seatId]?.nationId;if(!n)throw new Error('Unknown seat');
 const party=(x:{from:string;to:string})=>x.from===n||x.to===n;
 const contracts=Object.values(s.contracts).filter(c=>party(c.proposal));
 const liveBuildings=Object.values(s.buildings).filter(b=>b.nationId===n||visible(s,n,b)).map(b=>b.nationId===n?b:{...b,inputBuffer:{},outputBuffer:{},freightJob:undefined,cycle:0,residents:0,operating:'observed',satisfaction:0,taxIncome:0,construction:b.construction?{...b.construction,cost:{},gold:0}:null});
 return structuredClone({...(s.room?.code?{roomCode:s.room.code}:{}),world:worldView(s,n),id:s.id,name:s.name,config:s.config,tick:s.tick,time:s.time,status:s.status,pauseReason:s.pauseReason,speed:s.speed,seatId,hostSeatId:s.hostSeatId,seats:Object.values(s.seats).map(({aiCooldowns,aiRoadPlan,...seat})=>seat),nation:s.nations[n],territories:Object.values(s.settlements).filter(t=>t.nationId===n||liveBuildings.some(b=>b.settlementId===t.id&&['town_hall','trading_harbor'].includes(b.kind))).map(({id,nationId,name,x,y,claimRadius})=>({id,nationId,name,x,y,claimRadius})),vision:[...visionSources(s,n),...(s.world?.pirates.revealed?[{x:s.world.pirates.x,y:s.world.pirates.y,r:35}]:[])],publicNations:Object.values(s.nations).map(({id,name,color,heraldry,faction,age,prestige})=>({id,name,color,...(heraldry?{heraldry}:{}),faction,age,prestige})),settlements:Object.values(s.settlements).filter(t=>t.nationId===n),buildings:liveBuildings,units:Object.values(s.units).filter(u=>u.nationId===n||visible(s,n,u)).map(u=>u.nationId===n?u:{...u,orders:[],path:[],cargo:{},loadedUnitIds:[],embarkedOn:null,contractId:null,capacity:0,settlementId:''}),lastSeen:Object.values(s.lastSeen[n]??{}).filter(b=>!liveBuildings.some(l=>l.id===b.id)),proposals:Object.values(s.proposals).filter(party),contracts,shipments:Object.values(s.shipments).filter(sh=>contracts.some(c=>c.id===sh.contractId)),treaties:Object.values(s.treaties).filter(party),loans:Object.values(s.loans).filter(l=>l.lender===n||l.borrower===n),quotes:Object.values(s.quotes).filter(q=>q.nationId===n),ledger:s.ledger.filter(l=>l.participants.includes(n)).slice(-100),events:s.events.filter(e=>e.nations.length===0||e.nations.includes(n)).slice(-50),winner:s.winner,victoryReason:s.victoryReason,pauseVotes:s.pauseVotes,aiVotes:s.aiVotes});
}
export function dimensions(b:{kind:string;orientation:number;id?:string;footprint?:[number,number]}) {const d=buildingSize(b);return b.orientation?[d[1],d[0]]:d}
