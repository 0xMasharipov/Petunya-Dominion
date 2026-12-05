import type {Good,Goods} from '../../content/src/index.ts';
import type {Point} from '../../content/src/maps.ts';
import type {CompanyState} from './types.ts';

export type Specialization='balanced'|'agriculture'|'commerce'|'naval'|'scholarship';
export type Society='lantern'|'tide'|'oak';
export interface Unrest {settlementId:string;value:number;pressure:number;phase:'calm'|'protest'|'strike'|'rebellion';concessionsUntil:number;reliefUntil:number;festivalUntil?:number;festivalNextAt?:number;specialization:Specialization;specializedAt:number}
export interface Intrigue {society:Society|null;counterspyUntil:number;reports:{targetNationId:string;time:number;gold:number;happiness:number;goods:Goods}[]}
export interface SpyMission {id:string;nationId:string;targetNationId:string;kind:'recon'|'sabotage'|'incite';ends:number;status:'active'|'succeeded'|'caught'}
export interface Expedition {id:string;nationId:string;shipId:string;siteId:string;approach:'careful'|'bold';status:'sailing'|'exploring'|'returning'|'completed'|'lost';ends:number;reward:Goods;gold:number;origin:Point}
export interface DiscoverySite extends Point {id:string;kind:'wreck'|'ruins'|'outpost';claimedBy:string|null}
export interface PurchaseObjective {id:string;good:Good;amount:number;reward:number;prestige:number;expires:number;claimedBy:string|null}
/** A thief or a captured foreign agent awaits judgment: accepting executes the prisoner. A captured agent records who sent it. */
export interface Incident {id:string;nationId:string;settlementId:string;kind:'refugees'|'guild'|'festival'|'storm'|'thief'|'spy';expires:number;status:'open'|'resolved'|'expired';choice?:'accept'|'decline';applied?:boolean;fromNationId?:string;from?:string}
export interface TradeRoute {id:string;nationId:string;shipId:string;fromId:string;toId:string;good:Good;amount:number;reserve:number;leg:'loading'|'outbound'|'returning';active:boolean;notified:boolean;reservedCargo?:number}
export interface PublicProject {id:string;nationId:string;settlementId:string;kind:'observatory'|'harbor'|'exhibition';stage:number;completed:boolean}
/** One round fired at a target: enough for every client to draw the same cannon smoke, ball and splash. */
export interface Shot {id:string;x:number;y:number;tx:number;ty:number;time:number;by:'ship'|'pirate'|'fort'|'battery'|'land'}
/** maxHealth and bounty are absent on hideouts founded before the fortified island; those keep their original strength and prize. */
export interface PirateCamp extends Point {maxHealth?:number;bounty?:number;patrols?:Record<string,number>;id:string;health:number;defeated:boolean;revealed:boolean;nextRaid:number;ships:Record<string,CompanyState>;plunder:Goods;captures:number;lastWarning:Record<string,number>}
export interface CharterBank {reserve:number;deposits:Record<string,number>;charters:Record<string,'guild'|'cooperative'>}
export interface WorldState {unrest:Record<string,Unrest>;intrigue:Record<string,Intrigue>;missions:Record<string,SpyMission>;expeditions:Record<string,Expedition>;sites:DiscoverySite[];objectives:PurchaseObjective[];incidents:Incident[];routes:Record<string,TradeRoute>;projects:Record<string,PublicProject>;pirates:PirateCamp;bank:CharterBank;nextIncident:number;nextObjective:number;shots?:Shot[]}
export interface WorldView {unrest:Unrest[];intrigue:Intrigue;missions:SpyMission[];expeditions:Expedition[];sites:DiscoverySite[];objectives:PurchaseObjective[];incidents:Incident[];routes:TradeRoute[];projects:PublicProject[];pirates:Omit<PirateCamp,'ships'|'plunder'|'lastWarning'|'nextRaid'|'patrols'>&{ships:CompanyState[];maxHealth:number;bounty:number;guns:Point[]};shots:Shot[];bank:{reserve:number;deposit:number;charter:'guild'|'cooperative'|null}}
export const PIRATE_GUNS=8;
/** The eight emplacements stand on the island's rim, evenly spaced, each facing the open sea. */
export function pirateGunSites(p:Point):Point[]{return Array.from({length:PIRATE_GUNS},(_,i)=>{const angle=i*Math.PI*2/PIRATE_GUNS+Math.PI/PIRATE_GUNS;return {x:p.x+Math.cos(angle)*16,y:p.y+Math.sin(angle)*16}})}
