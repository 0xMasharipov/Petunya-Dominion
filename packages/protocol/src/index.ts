import {z} from 'zod';
import {CONTENT_VERSION, GOODS} from '../../content/src/index.ts';
const id=z.string().min(1).max(100);
const amount=z.number().int().positive().max(1_000_000);
const goods=z.partialRecord(z.enum(GOODS),z.number().int().nonnegative().max(1_000_000)).refine(g=>Object.keys(g).length<=32);
const point={x:z.number().int().min(0).max(1023),y:z.number().int().min(0).max(767)};
const term=z.union([z.literal(900),z.literal(1800),z.literal(3600)]);
export const treatyKinds=['trade','civilian_passage','military_passage','port_access','alliance','shared_vision','non_aggression','ceasefire','embargo'] as const;
export const payloadSchema=z.discriminatedUnion('type',[
 z.object({type:z.literal('found_port'),shipId:id,...point,orientation:z.union([z.literal(0),z.literal(1)]).default(0)}).strict(),
 z.object({type:z.literal('build'),settlementId:id,kind:id,...point,orientation:z.union([z.literal(0),z.literal(1)]).default(0)}).strict(),
 ...(['upgrade','cancel','demolish','toggle','promote','repair'] as const).map(type=>z.object({type:z.literal(type),buildingId:id}).strict()),
 z.object({type:z.literal('research'),technology:id}).strict(),
 z.object({type:z.literal('advance_age')}).strict(),
 z.object({type:z.literal('tax'),policy:z.enum(['low','balanced','high','emergency'])}).strict(),
 z.object({type:z.literal('recruit'),settlementId:id,kind:id}).strict(),
 z.object({type:z.literal('order'),unitIds:z.array(id).min(1).max(80),order:z.enum(['move','attack_move','attack','patrol','escort','garrison','retreat','repair','load','unload','outpost']),...point,targetId:id.optional(),queued:z.boolean().default(false)}).strict(),
 z.object({type:z.literal('cargo_transfer'),carrierId:id,settlementId:id,good:z.enum(GOODS),amount,load:z.boolean()}).strict(),
 z.object({type:z.literal('npc_trade'),settlementId:id,good:z.enum(GOODS),amount,buy:z.boolean()}).strict(),
 z.object({type:z.literal('trade_offer'),targetNationId:id,fromSettlementId:id,toSettlementId:id,give:goods,take:goods,giveGold:z.number().int().nonnegative().max(1_000_000),takeGold:z.number().int().nonnegative().max(1_000_000),deadline:z.number().int().min(60).max(3600),repeat:z.number().int().min(1).max(12),proposalId:id.optional()}).strict(),
 z.object({type:z.literal('trade_accept'),proposalId:id,revision:z.number().int().positive()}).strict(),
 z.object({type:z.literal('trade_decline'),proposalId:id}).strict(),
 z.object({type:z.literal('trade_cancel'),contractId:id}).strict(),
 z.object({type:z.literal('ship_contract'),contractId:id,carrierId:id}).strict(),
 z.object({type:z.literal('treaty_offer'),targetNationId:id,kind:z.enum(treatyKinds),duration:z.number().int().min(300).max(21600)}).strict(),
 z.object({type:z.literal('treaty_accept'),treatyId:id}).strict(),
 z.object({type:z.literal('treaty_end'),treatyId:id}).strict(),
 z.object({type:z.literal('war'),targetNationId:id}).strict(),
 z.object({type:z.literal('liberate'),settlementId:id}).strict(),
 z.object({type:z.literal('bank_quote'),product:z.enum(['relief','commercial','industrial'])}).strict(),
 z.object({type:z.literal('bank_accept'),quoteId:id}).strict(),
 z.object({type:z.literal('loan_offer'),borrowerId:id,principal:amount,interest:z.number().int().min(0).max(20),term,settlementId:id,collateral:goods}).strict(),
 z.object({type:z.literal('loan_accept'),loanId:id}).strict(),
 z.object({type:z.literal('collect_collateral'),loanId:id,settlementId:id}).strict(),
 z.object({type:z.literal('repay'),loanId:id,amount}).strict(),
 z.object({type:z.literal('restructure'),loanId:id,term}).strict(),
 z.object({type:z.literal('restructure_accept'),loanId:id,term}).strict(),
 z.object({type:z.literal('ready'),ready:z.boolean()}).strict(),
 z.object({type:z.literal('start')}).strict(),
 z.object({type:z.literal('pause_vote'),pause:z.boolean()}).strict(),
 z.object({type:z.literal('speed_vote'),speed:z.union([z.literal(1),z.literal(2),z.literal(4)])}).strict(),
 z.object({type:z.literal('ai_vote')}).strict(),
 z.object({type:z.literal('save')}).strict(),
 z.object({type:z.literal('continue')}).strict(),
 z.object({type:z.literal('rename'),name:z.string().trim().min(1).max(32),color:z.string().regex(/^#[0-9a-fA-F]{6}$/)}).strict(),
]);
export const commandSchema=z.object({id:z.string().min(8).max(80),sequence:z.number().int().positive().max(Number.MAX_SAFE_INTEGER),contentVersion:z.string().max(40),payload:payloadSchema}).strict();
export type Command=z.infer<typeof commandSchema>;
export type Payload=z.infer<typeof payloadSchema>;
export interface CommandResult {id:string;accepted:boolean;tick:number;key:string;params?:Record<string,string|number>}
export const createCampaignSchema=z.object({name:z.string().trim().min(1).max(48),map:z.enum(['verdant_strait','iron_crescent']),faction:z.enum(['verdant','ironridge','azure','aurelian']),seed:z.number().int().min(1).max(2147483647).default(42),difficulty:z.enum(['easy','normal','hard']).default('normal'),startingAge:z.number().int().min(1).max(4).default(1),startingResources:z.enum(['lean','standard','abundant']).default('standard')}).strict();
export const protocolHello={type:'hello',contentVersion:CONTENT_VERSION};
