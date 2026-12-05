export const AUDIO_ASSETS = {
  harbor_ambience: {bus:'ambience',loop:true},
  village_ambience: {bus:'ambience',loop:true},
  troop_march: {bus:'effects',loop:false},
  troop_ready: {bus:'effects',loop:false},
  troop_attack: {bus:'effects',loop:false},
  cannon: {bus:'effects',loop:false},
  ship_bell: {bus:'effects',loop:false},
  build: {bus:'effects',loop:false},
  coins: {bus:'effects',loop:false},
  research: {bus:'effects',loop:false},
  diplomacy: {bus:'effects',loop:false},
  error: {bus:'effects',loop:false},
  select: {bus:'effects',loop:false},
  victory: {bus:'effects',loop:false},
  ship_move: {bus:'effects',loop:false},
  open_sea_ambience: {bus:'ambience',loop:true},
  battle_ambience: {bus:'ambience',loop:true},
  panel_open: {bus:'effects',loop:false},
  panel_close: {bus:'effects',loop:false},
  notify: {bus:'effects',loop:false},
  warning: {bus:'effects',loop:false},
  place: {bus:'effects',loop:false},
  build_complete: {bus:'effects',loop:false},
  road: {bus:'effects',loop:false},
  demolish: {bus:'effects',loop:false},
  upgrade: {bus:'effects',loop:false},
  repair: {bus:'effects',loop:false},
  contract: {bus:'effects',loop:false},
  cargo: {bus:'effects',loop:false},
  discovery: {bus:'effects',loop:false},
  town_bell: {bus:'effects',loop:false},
  treaty: {bus:'effects',loop:false},
  spy: {bus:'effects',loop:false},
  sabotage: {bus:'effects',loop:false},
  recruit: {bus:'effects',loop:false},
  musket_volley: {bus:'effects',loop:false},
  artillery: {bus:'effects',loop:false},
  broadside: {bus:'effects',loop:false},
  cavalry: {bus:'effects',loop:false},
  horse_ready: {bus:'effects',loop:false},
  gun_ready: {bus:'effects',loop:false},
  wagon: {bus:'effects',loop:false},
  steam_whistle: {bus:'effects',loop:false},
  anchor: {bus:'effects',loop:false},
  ship_sunk: {bus:'effects',loop:false},
  unit_lost: {bus:'effects',loop:false},
  war_horn: {bus:'effects',loop:false},
  thunder: {bus:'effects',loop:false},
  age_advance: {bus:'effects',loop:false},
  objective: {bus:'effects',loop:false},
  defeat: {bus:'effects',loop:false},
  menu_music: {bus:'music',loop:true},
  settlement_music: {bus:'music',loop:true},
  battle_music: {bus:'music',loop:true},
  festival_music: {bus:'music',loop:true},
  festival_crowd: {bus:'ambience',loop:true},
  children_play: {bus:'effects',loop:false},
  parade_steps: {bus:'effects',loop:false},
} as const;
export type AudioId = keyof typeof AUDIO_ASSETS;
export type AudioBus = 'music'|'ambience'|'effects';
export type AudioScene = 'menu'|'voyage'|'village'|'battle'|'festival';
export const audioUrl = (id:AudioId) => `/assets/audio/${id}.mp3`;
export interface AudioPreferences {enabled:boolean;master:number;music:number;ambience:number;effects:number}
export const DEFAULT_AUDIO:AudioPreferences = {enabled:false,master:.75,music:.5,ambience:.6,effects:.8};
export function audioPreferences(value:unknown):AudioPreferences {
  const data=value&&typeof value==='object'?value as Record<string,unknown>:{};
  const volume=(key:Exclude<keyof AudioPreferences,'enabled'>)=>typeof data[key]==='number'&&Number.isFinite(data[key])?Math.max(0,Math.min(1,data[key] as number)):DEFAULT_AUDIO[key];
  return {enabled:data.enabled===true,master:volume('master'),music:volume('music'),ambience:volume('ambience'),effects:volume('effects')};
}
// How each effect is voiced. gain is the level inside the effects bus, cooldown (ms) stops a cue repeating on itself,
// vary is the random pitch spread that keeps repeated physical sounds from sounding identical (0 for tuned stings),
// and duck is how long (s) the music steps back so that a sting can be heard.
export interface CueSettings {gain:number;cooldown:number;vary:number;duck:number}
const DEFAULT_CUE:CueSettings={gain:.85,cooldown:450,vary:.035,duck:0};
const CUES:Partial<Record<AudioId,Partial<CueSettings>>>={
  children_play:{gain:.4,cooldown:45000,vary:.025},parade_steps:{gain:.38,cooldown:20000,vary:.015},
  select:{gain:.42,cooldown:130,vary:.05},error:{gain:.55,vary:.02},research:{gain:.72},
  panel_open:{gain:.5,cooldown:180,vary:.06},panel_close:{gain:.42,cooldown:180,vary:.06},notify:{gain:.6,cooldown:2500,vary:0},warning:{gain:.75,cooldown:6000,vary:0},
  place:{gain:.8,cooldown:160,vary:.07},road:{gain:.7,cooldown:220,vary:.08},build:{cooldown:300},build_complete:{gain:.8,cooldown:1500},demolish:{gain:.8,cooldown:500},upgrade:{gain:.8,cooldown:600},repair:{gain:.8,cooldown:400,vary:.06},
  coins:{vary:.06},contract:{gain:.8,cooldown:1500},cargo:{gain:.75,cooldown:2500},discovery:{gain:.8,cooldown:1500,vary:0},town_bell:{gain:.7,cooldown:5000,vary:0},treaty:{gain:.85,cooldown:1200},diplomacy:{vary:0},
  spy:{gain:.75,cooldown:2500},sabotage:{gain:.85,cooldown:3000},ship_bell:{vary:.01,cooldown:1500},anchor:{gain:.8,cooldown:2000},
  troop_ready:{cooldown:2200,duck:1.2},troop_march:{cooldown:2200},troop_attack:{cooldown:2200},cannon:{cooldown:2200,vary:.07},recruit:{gain:.8,cooldown:1500,duck:1.5},
  musket_volley:{gain:.8,cooldown:2400,vary:.07},artillery:{gain:.9,cooldown:2600,vary:.07},broadside:{gain:.9,cooldown:3200,vary:.06},cavalry:{gain:.8,cooldown:2600,vary:.05},
  horse_ready:{gain:.75,cooldown:1800,vary:.06},gun_ready:{gain:.75,cooldown:1800},wagon:{gain:.7,cooldown:1800},steam_whistle:{gain:.7,cooldown:2500,vary:.02},ship_move:{cooldown:1200},
  ship_sunk:{gain:.9,cooldown:4000},unit_lost:{gain:.8,cooldown:5000,vary:0,duck:2},war_horn:{gain:.9,cooldown:8000,vary:0,duck:3},thunder:{gain:.8,cooldown:8000},
  age_advance:{gain:.95,cooldown:5000,vary:0,duck:4.5},objective:{gain:.8,cooldown:3000,vary:0,duck:2},victory:{gain:.95,cooldown:5000,vary:0,duck:4},defeat:{gain:.95,cooldown:5000,vary:0,duck:4},
};
export const cueSettings=(id:AudioId):CueSettings=>({...DEFAULT_CUE,...CUES[id]});
const COMMAND_SOUNDS:Record<string,AudioId>={
  build:'place',road_stroke:'road',upgrade:'upgrade',demolish:'demolish',repair:'repair',public_project:'place',
  found_port:'anchor',outpost:'anchor',
  npc_trade:'coins',trade_accept:'coins',repay:'coins',bank_accept:'coins',bank_deposit:'coins',loan_accept:'coins',collect_collateral:'coins',objective_deliver:'cargo',cargo_transfer:'cargo',route_create:'cargo',
  ship_contract:'contract',trade_offer:'contract',loan_offer:'contract',bank_charter:'contract',restructure_accept:'contract',
  treaty_accept:'treaty',treaty_offer:'diplomacy',treaty_end:'diplomacy',incident_choice:'treaty',society_join:'treaty',
  war:'war_horn',liberate:'war_horn',recruit:'recruit',captain:'recruit',
  spy_mission:'spy',counterspy:'spy',expedition:'ship_bell',research:'discovery',advance_age:'age_advance',specialize:'town_bell',civic_action:'town_bell',
};
export function commandSound(payload:{type:string;order?:string}):AudioId|null {
  if(payload.type==='order')return ['attack','attack_move'].includes(payload.order??'')?'troop_attack':null;
  return COMMAND_SOUNDS[payload.type]??null;
}
const EVENT_SOUNDS:Record<string,AudioId>={
  research:'discovery',age:'age_advance',discovery:'discovery',
  contract_fulfilled:'contract',loan_repaid:'coins',spy_ransomed:'coins',agent_ransomed:'coins',bank_chartered:'coins',
  loan_overdue:'warning',loan_default:'warning',contract_canceled:'warning',route_blocked:'warning',no_route:'warning',incident_expired:'warning',spy_failed:'warning',spy_caught:'warning',spy_captured:'warning',agent_executed:'warning',theft:'warning',incident_thief:'warning',thief_escaped:'warning',unrest_protest:'warning',unrest_strike:'warning',
  unrest_rebellion:'war_horn',pirates_arrived:'war_horn',pirate_attack:'war_horn',occupied:'war_horn',ship_captured:'war_horn',
  port_founded:'ship_bell',expedition_returning:'ship_bell',route_started:'cargo',expedition_departed:'cargo',
  ship_sunk:'ship_sunk',expedition_lost:'ship_sunk',expedition_damaged:'thunder',incident_storm:'thunder',
  objective_open:'notify',incident_refugees:'notify',incident_guild:'notify',incident_resolved:'notify',storm_passed:'notify',thief_pardoned:'notify',spy_executed:'notify',
  objective_completed:'objective',achievement_summit:'objective',project_completed:'objective',expedition_completed:'objective',pirate_defeated:'objective',pirate_sunk:'objective',
  festival_started:'town_bell',thief_executed:'town_bell',project_stage:'build_complete',incident_festival:'town_bell',civic_relief:'town_bell',society_joined:'town_bell',specialization:'town_bell',unrest_calm:'town_bell',
  captain:'recruit',spy_departed:'spy',spy_succeeded:'spy',counterspy:'spy',sabotage:'sabotage',incited:'sabotage',
};
/** The effect announcing a campaign event, or null for events that pass silently. */
export const eventSound=(key:string):AudioId|null=>EVENT_SOUNDS[key.replace(/^event\./,'')]??null;
const MOUNTED=['dragoons','mounted_guard'],GUNS=['field_guns','siege_battery','armored_howitzer'],STEAM=['steam_freighter','ironclad'];
export type UnitSoundClass='ship'|'steam'|'mounted'|'guns'|'wagon'|'foot';
export const unitSoundClass=(kind:string,ship:boolean):UnitSoundClass=>STEAM.includes(kind)?'steam':ship?'ship':MOUNTED.includes(kind)?'mounted':GUNS.includes(kind)?'guns':kind==='caravan'?'wagon':'foot';
export const UNIT_SOUNDS:Record<UnitSoundClass,{select:AudioId;move:AudioId|null;fire:AudioId}>={
  ship:{select:'ship_move',move:'ship_move',fire:'cannon'},steam:{select:'steam_whistle',move:'steam_whistle',fire:'cannon'},
  mounted:{select:'horse_ready',move:'cavalry',fire:'cavalry'},guns:{select:'gun_ready',move:'gun_ready',fire:'artillery'},
  wagon:{select:'wagon',move:null,fire:'musket_volley'},foot:{select:'troop_ready',move:'troop_march',fire:'musket_volley'},
};
