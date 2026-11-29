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
  menu_music: {bus:'music',loop:true},
  settlement_music: {bus:'music',loop:true},
  battle_music: {bus:'music',loop:true},
} as const;
export type AudioId = keyof typeof AUDIO_ASSETS;
export type AudioBus = 'music'|'ambience'|'effects';
export type AudioScene = 'menu'|'voyage'|'village'|'battle';
export const audioUrl = (id:AudioId) => `/assets/audio/${id}.mp3`;
export interface AudioPreferences {enabled:boolean;master:number;music:number;ambience:number;effects:number}
export const DEFAULT_AUDIO:AudioPreferences = {enabled:false,master:.75,music:.5,ambience:.6,effects:.8};
export function audioPreferences(value:unknown):AudioPreferences {
  const data=value&&typeof value==='object'?value as Record<string,unknown>:{};
  const volume=(key:Exclude<keyof AudioPreferences,'enabled'>)=>typeof data[key]==='number'&&Number.isFinite(data[key])?Math.max(0,Math.min(1,data[key] as number)):DEFAULT_AUDIO[key];
  return {enabled:data.enabled===true,master:volume('master'),music:volume('music'),ambience:volume('ambience'),effects:volume('effects')};
}
export function commandSound(payload:{type:string;order?:string}):AudioId|null {
  if(['build','road_stroke','upgrade','demolish','repair'].includes(payload.type))return 'build';
  if(payload.type==='found_port'||payload.type==='outpost')return 'ship_bell';
  if(['npc_trade','trade_accept','repay','bank_accept'].includes(payload.type))return 'coins';
  if(['treaty_accept','treaty_offer'].includes(payload.type))return 'diplomacy';
  if(payload.type==='recruit')return 'troop_ready';
  if(payload.type==='order'&&['attack','attack_move'].includes(payload.order??''))return 'troop_attack';
  return null;
}
