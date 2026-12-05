import type {Payload} from '../../../../packages/protocol/src/index.ts';
import type {GameEvent,PlayerView} from '../../../../packages/simulation/src/types.ts';
export class EventInbox {
 private session='';private seen=new Set<string>();
 update(view:Pick<PlayerView,'id'|'seatId'|'events'>):GameEvent[]{
  const session=view.id+':'+view.seatId;
  if(this.session!==session){this.session=session;this.seen=new Set(view.events.map(e=>e.id));return []}
  const incoming=view.events.filter(e=>!this.seen.has(e.id));for(const event of view.events)this.seen.add(event.id);
  if(this.seen.size>500)this.seen=new Set([...this.seen].slice(-250));
  return incoming.filter(e=>e.key.startsWith('event.')&&e.key!=='event.saved');
 }
}
export type NoticePanel='events'|'trade'|'diplomacy'|'finance';
/** Warnings stay on screen and sort first. */
export const noticeUrgent=(event:GameEvent)=>/rebellion|pirate_attack|pirate_fort_fire|ship_captured|ship_sunk|loan_overdue|war_declared|wages_unpaid/.test(event.key);
/** Which panel explains an event, and so which icon and accent it carries. */
export function noticePanel(event:GameEvent):NoticePanel{
 if(/^event\.(treaty_|war_declared)/.test(event.key))return 'diplomacy';
 if(/^event\.(trade_|contract_|route_)/.test(event.key))return 'trade';
 if(/^event\.(loan_|levy|stimulus|mint|wages_unpaid|bank_)/.test(event.key))return 'finance';
 return 'events';
}
/** An offer stays answerable from its notice only while it is still open and addressed to this player. */
export function noticeOffer(view:Pick<PlayerView,'nation'|'proposals'|'treaties'|'time'>,event:GameEvent):{accept:Payload;decline:Payload}|null{
 if(event.key==='event.trade_offer'){const p=view.proposals.find(p=>p.id===event.params?.proposalId);return p&&p.status==='offered'&&p.to===view.nation.id&&p.expires>view.time?{accept:{type:'trade_accept',proposalId:p.id,revision:p.revision},decline:{type:'trade_decline',proposalId:p.id}}:null}
 if(event.key==='event.treaty_offer'){const y=view.treaties.find(y=>y.id===event.params?.treatyId);return y&&y.status==='offered'&&y.to===view.nation.id&&y.expires>view.time?{accept:{type:'treaty_accept',treatyId:y.id},decline:{type:'treaty_decline',treatyId:y.id}}:null}
 return null;
}
/** The medallion shown beside a notice. Every id has a generated image in /assets/notices/v1. */
export type NoticeArt='treaty'|'alliance'|'trade'|'war'|'peace'|'treasury'|'tax'|'mint'|'grant'|'loan'|'wages'|'festival'|'unrest'|'pirates'|'harbor'|'discovery'|'storm'|'spy';
const ART:[RegExp,NoticeArt][]=[
 [/^event\.war_declared|occupied/,'war'],[/^event\.treaty_(ended|declined)/,'peace'],[/^event\.treaty_/,'treaty'],[/^event\.society_joined/,'alliance'],
 [/^event\.(trade_|contract_|route_|no_route|expedition_|objective_)/,'trade'],[/^event\.levy/,'tax'],[/^event\.mint/,'mint'],[/^event\.(stimulus|civic_relief|incident_refugees)/,'grant'],
 [/^event\.(loan_|bank_)/,'loan'],[/^event\.wages_unpaid/,'wages'],[/^event\.(festival_|incident_festival|incident_resolved)/,'festival'],[/^event\.(unrest_|incited|incident_guild|incident_expired|incident_thief|theft|thief_)/,'unrest'],
 [/^event\.(pirate|ship_captured|ship_sunk)/,'pirates'],[/^event\.(incident_storm|storm_passed|expedition_damaged|expedition_lost)/,'storm'],[/^event\.(spy_|agent_|counterspy|sabotage)/,'spy'],
 [/^event\.(research|discovery|age|project_|specialization|captain|achievement_)/,'discovery'],
];
export function noticeArt(event:GameEvent):NoticeArt{
 // Storm and loss reports about expeditions read as weather, not commerce, so those are matched before the trade rule.
 if(/^event\.expedition_(damaged|lost)/.test(event.key))return 'storm';
 if(event.key==='event.treaty_offer'&&event.params?.treaty==='alliance')return 'alliance';
 return ART.find(([pattern])=>pattern.test(event.key))?.[1]??'harbor';
}
export const noticeArtPath=(art:string)=>`/assets/notices/v1/${art}.webp`;
