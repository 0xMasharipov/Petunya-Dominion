import type {Good,Goods} from '../../content/src/index.ts';
import type {Point} from '../../content/src/maps.ts';
import type {CompanyState} from './types.ts';

export type Specialization='balanced'|'agriculture'|'commerce'|'naval'|'scholarship';
export type Society='lantern'|'tide'|'oak';
export interface Unrest {settlementId:string;value:number;pressure:number;phase:'calm'|'protest'|'strike'|'rebellion';concessionsUntil:number;reliefUntil:number;specialization:Specialization;specializedAt:number}
export interface Intrigue {society:Society|null;counterspyUntil:number;reports:{targetNationId:string;time:number;gold:number;happiness:number;goods:Goods}[]}
export interface SpyMission {id:string;nationId:string;targetNationId:string;kind:'recon'|'sabotage'|'incite';ends:number;status:'active'|'succeeded'|'caught'}
export interface Expedition {id:string;nationId:string;shipId:string;siteId:string;approach:'careful'|'bold';status:'sailing'|'exploring'|'returning'|'completed'|'lost';ends:number;reward:Goods;gold:number;origin:Point}
export interface DiscoverySite extends Point {id:string;kind:'wreck'|'ruins'|'outpost';claimedBy:string|null}
export interface PurchaseObjective {id:string;good:Good;amount:number;reward:number;prestige:number;expires:number;claimedBy:string|null}
export interface Incident {id:string;nationId:string;settlementId:string;kind:'refugees'|'guild'|'festival'|'storm';expires:number;status:'open'|'resolved'|'expired';choice?:'accept'|'decline';applied?:boolean}
export interface TradeRoute {id:string;nationId:string;shipId:string;fromId:string;toId:string;good:Good;amount:number;reserve:number;leg:'loading'|'outbound'|'returning';active:boolean;notified:boolean;reservedCargo?:number}
export interface PublicProject {id:string;nationId:string;settlementId:string;kind:'observatory'|'harbor'|'exhibition';stage:number;completed:boolean}
export interface PirateCamp extends Point {id:string;health:number;defeated:boolean;revealed:boolean;nextRaid:number;ships:Record<string,CompanyState>;plunder:Goods;captures:number;lastWarning:Record<string,number>}
export interface CharterBank {reserve:number;deposits:Record<string,number>;charters:Record<string,'guild'|'cooperative'>}
export interface WorldState {unrest:Record<string,Unrest>;intrigue:Record<string,Intrigue>;missions:Record<string,SpyMission>;expeditions:Record<string,Expedition>;sites:DiscoverySite[];objectives:PurchaseObjective[];incidents:Incident[];routes:Record<string,TradeRoute>;projects:Record<string,PublicProject>;pirates:PirateCamp;bank:CharterBank;nextIncident:number;nextObjective:number}
export interface WorldView {unrest:Unrest[];intrigue:Intrigue;missions:SpyMission[];expeditions:Expedition[];sites:DiscoverySite[];objectives:PurchaseObjective[];incidents:Incident[];routes:TradeRoute[];projects:PublicProject[];pirates:Omit<PirateCamp,'ships'|'plunder'|'lastWarning'|'nextRaid'>&{ships:CompanyState[]};bank:{reserve:number;deposit:number;charter:'guild'|'cooperative'|null}}
