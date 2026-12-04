import {z} from 'zod';
import {CONTENT_VERSION, GOODS} from '../../content/src/index.ts';
import {MAP_IDS,MAP_WIDTH,MAP_HEIGHT} from '../../content/src/maps.ts';
import {FLAG_PATTERNS,FLAG_EMBLEMS,FLAG_SHAPES,FLAG_BORDERS,FLAG_PLACEMENTS,FLAG_BADGES,FLAG_FINISHES} from '../../content/src/heraldry.ts';
const color=z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const heraldrySchema=z.object({primary:color,secondary:color,accent:color,pattern:z.enum(FLAG_PATTERNS),emblem:z.enum(FLAG_EMBLEMS),shape:z.enum(FLAG_SHAPES),tertiary:color.optional(),border:z.enum(FLAG_BORDERS).optional(),placement:z.enum(FLAG_PLACEMENTS).optional(),badge:z.enum(FLAG_BADGES).optional(),finish:z.enum(FLAG_FINISHES).optional(),emblemScale:z.number().int().min(30).max(150).optional(),emblemRotation:z.number().int().min(-180).max(180).optional(),mirrored:z.boolean().optional()}).strict();
export const profileSchema=z.object({name:z.string().trim().min(1).max(32),color,heraldry:heraldrySchema.optional()}).strict();
/** Nine characters shared by everyone in a room. Look-alike letters and digits are left out. */
export const ROOM_CODE_ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH=9;
export const normalizeRoomCode=(value:string)=>value.toUpperCase().replace(/[^A-Z0-9]/g,'');
export const roomCodeSchema=z.string().max(32).transform(normalizeRoomCode).refine(v=>v.length===ROOM_CODE_LENGTH&&[...v].every(c=>ROOM_CODE_ALPHABET.includes(c)));
export const joinRoomSchema=z.object({campaignId:z.string().uuid().optional(),code:roomCodeSchema.optional(),password:z.string().max(128).optional(),profile:profileSchema.optional()}).strict().refine(p=>!!p.campaignId||!!p.code);
const id=z.string().min(1).max(100);
const amount=z.number().int().positive().max(1_000_000);
const goods=z.partialRecord(z.enum(GOODS),z.number().int().nonnegative().max(1_000_000)).refine(g=>Object.keys(g).length<=32);
const point={x:z.number().int().min(0).max(MAP_WIDTH-1),y:z.number().int().min(0).max(MAP_HEIGHT-1)};
const term=z.union([z.literal(900),z.literal(1800),z.literal(3600)]);
export const treatyKinds=['trade','civilian_passage','military_passage','port_access','alliance','shared_vision','non_aggression','ceasefire','embargo'] as const;
export const payloadSchema=z.discriminatedUnion('type',[
 z.object({type:z.literal('civic_paving'),buildingId:id,kind:z.enum(['concrete','marble'])}).strict(),
 z.object({type:z.literal('civic_action'),settlementId:id,action:z.enum(['relief','negotiate','suppress'])}).strict(),
 z.object({type:z.literal('specialize'),settlementId:id,specialization:z.enum(['balanced','agriculture','commerce','naval','scholarship'])}).strict(),
 z.object({type:z.literal('society_join'),society:z.enum(['lantern','tide','oak'])}).strict(),
 z.object({type:z.literal('spy_mission'),targetNationId:id,kind:z.enum(['recon','sabotage','incite'])}).strict(),
 z.object({type:z.literal('counterspy')}).strict(),
 z.object({type:z.literal('expedition'),shipId:id,siteId:id,approach:z.enum(['careful','bold'])}).strict(),
 z.object({type:z.literal('objective_deliver'),objectiveId:id,settlementId:id}).strict(),
 z.object({type:z.literal('incident_choice'),incidentId:id,choice:z.enum(['accept','decline'])}).strict(),
 z.object({type:z.literal('bank_charter'),charter:z.enum(['guild','cooperative'])}).strict(),
 z.object({type:z.literal('bank_deposit'),amount,withdraw:z.boolean()}).strict(),
 z.object({type:z.literal('route_create'),shipId:id,fromId:id,toId:id,good:z.enum(GOODS),amount,reserve:z.number().int().nonnegative().max(1000000)}).strict(),
 z.object({type:z.literal('route_cancel'),routeId:id}).strict(),
 z.object({type:z.literal('captain'),shipId:id,specialization:z.enum(['navigator','gunner','quartermaster']),name:z.string().trim().min(1).max(32)}).strict(),
 z.object({type:z.literal('public_project'),settlementId:id,kind:z.enum(['observatory','harbor','exhibition'])}).strict(),

 z.object({type:z.literal('road_stroke'),settlementId:id,kind:z.enum(['dirt_road','paved_road','cobblestone_road','concrete_road']),lighting:z.boolean().optional(),tiles:z.array(z.object(point).strict()).min(1).max(192)}).strict(),
 z.object({type:z.literal('found_port'),shipId:id,...point,orientation:z.union([z.literal(0),z.literal(1)]).default(0)}).strict(),
 z.object({type:z.literal('build'),settlementId:id,kind:id,...point,orientation:z.union([z.literal(0),z.literal(1)]).default(0)}).strict(),
 ...(['upgrade','cancel','demolish','toggle','promote','repair'] as const).map(type=>z.object({type:z.literal(type),buildingId:id}).strict()),
 z.object({type:z.literal('research'),technology:id}).strict(),
 z.object({type:z.literal('advance_age')}).strict(),
 z.object({type:z.literal('tax'),policy:z.enum(['low','balanced','high','emergency'])}).strict(),
 z.object({type:z.literal('business_tax'),policy:z.enum(['none','light','standard','heavy'])}).strict(),
 z.object({type:z.literal('army_pay'),policy:z.enum(['low','normal','generous'])}).strict(),
 z.object({type:z.literal('treasury_action'),action:z.enum(['levy','stimulus','mint'])}).strict(),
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
 z.object({type:z.literal('treaty_decline'),treatyId:id}).strict(),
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
 z.object({type:z.literal('rename'),name:z.string().trim().min(1).max(32),color:color,heraldry:heraldrySchema.optional()}).strict(),
]);
export const commandSchema=z.object({id:z.string().min(8).max(80),sequence:z.number().int().positive().max(Number.MAX_SAFE_INTEGER),contentVersion:z.string().max(40),payload:payloadSchema}).strict();
export type Command=z.infer<typeof commandSchema>;
export type Payload=z.infer<typeof payloadSchema>;
export interface CommandResult {id:string;accepted:boolean;tick:number;key:string;params?:Record<string,string|number>}
export const createCampaignSchema=z.object({name:z.string().trim().min(1).max(48),map:z.enum(MAP_IDS),faction:z.enum(['verdant','ironridge','azure','aurelian']),seed:z.number().int().min(1).max(2147483647).default(42),difficulty:z.enum(['easy','normal','hard']).default('normal'),startingAge:z.number().int().min(1).max(4).default(1),startingResources:z.enum(['lean','standard','abundant']).default('standard'),mode:z.enum(['solo','multiplayer']).default('multiplayer'),visibility:z.enum(['public','private']).optional(),password:z.string().min(6).max(128).optional(),profile:profileSchema.optional()}).strict();
export const protocolHello={type:'hello',contentVersion:CONTENT_VERSION};
