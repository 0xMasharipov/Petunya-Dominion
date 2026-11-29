export const FLAG_PATTERNS=['solid','vertical','horizontal','cross','diagonal','quartered','bicolor_vertical','bicolor_horizontal','saltire','chevron','bend','stripes','vertical_stripes','canton','diamond','lozenges','gyronny','sunburst','checker','waves','pall','triangles'] as const;
export const FLAG_EMBLEMS=['compass','anchor','crown','flower','sun','star','none','crescent','tower','laurel','crossed_swords','cog','wheat','mountains','fleur_de_lis','trident','imperial_eagle','rampant_lion','white_stag','royal_caravel'] as const;
export const FLAG_SHAPES=['banner','swallowtail','pennant','square','guidon','pointed','gonfalon','rounded'] as const;
export const FLAG_BORDERS=['none','plain','double','rope','laurel'] as const;
export const FLAG_PLACEMENTS=['center','hoist','canton','fly'] as const;
export const FLAG_BADGES=['none','roundel','shield'] as const;
export const FLAG_FINISHES=['embroidered','metallic'] as const;
export interface Heraldry {
 primary:string;secondary:string;accent:string;pattern:typeof FLAG_PATTERNS[number];emblem:typeof FLAG_EMBLEMS[number];shape:typeof FLAG_SHAPES[number];
 tertiary?:string;border?:typeof FLAG_BORDERS[number];placement?:typeof FLAG_PLACEMENTS[number];badge?:typeof FLAG_BADGES[number];finish?:typeof FLAG_FINISHES[number];emblemScale?:number;emblemRotation?:number;mirrored?:boolean;
}
export function defaultHeraldry(color='#547b55'):Heraldry{return {primary:color,secondary:'#f2dfae',accent:'#d5ae5d',pattern:'cross',emblem:'compass',shape:'banner'}}
/** Additional choices are optional so existing saved flags keep their previous meaning. */
export function resolveHeraldry(flag:Heraldry){return {tertiary:flag.accent,border:'plain' as const,placement:'center' as const,badge:'roundel' as const,finish:'embroidered' as const,emblemScale:100,emblemRotation:0,mirrored:false,...flag}}
export function heraldryFor(nation:{color:string;heraldry?:Heraldry}):Heraldry{return nation.heraldry??defaultHeraldry(nation.color)}
export const FLAG_ARTWORK={imperial_eagle:'/assets/heraldry/imperial-eagle.png',rampant_lion:'/assets/heraldry/rampant-lion.png',white_stag:'/assets/heraldry/white-stag.png',royal_caravel:'/assets/heraldry/royal-caravel.png'} as const;
export interface FlagPreset{id:string;name:{en:string;tr:string};flag:Heraldry}
export const FLAG_PRESETS:FlagPreset[]=[
 {id:'verdant',name:{en:'Verdant League',tr:'Yeşil Birlik'},flag:{...defaultHeraldry('#285849'),secondary:'#f2dfae',pattern:'cross',emblem:'flower',border:'double',badge:'none'}},
 {id:'admiralty',name:{en:'Azure Admiralty',tr:'Mavi Amirallik'},flag:{...defaultHeraldry('#12364b'),secondary:'#81adb4',accent:'#ebce8e',pattern:'waves',emblem:'royal_caravel',border:'rope',badge:'none',finish:'metallic',emblemScale:120}},
 {id:'imperial',name:{en:'Imperial Eagle',tr:'İmparatorluk Kartalı'},flag:{...defaultHeraldry('#651d2d'),secondary:'#132b3b',accent:'#dfbf76',pattern:'quartered',emblem:'imperial_eagle',border:'double',badge:'none',finish:'metallic',emblemScale:135}},
 {id:'lion',name:{en:'Lion of the Crown',tr:'Tacın Aslanı'},flag:{...defaultHeraldry('#7a2630'),secondary:'#e9d6a4',accent:'#f0cc7b',pattern:'solid',emblem:'rampant_lion',shape:'gonfalon',border:'rope',badge:'shield',finish:'metallic',emblemScale:135}},
 {id:'stag',name:{en:'Northern Stag',tr:'Kuzey Geyiği'},flag:{...defaultHeraldry('#23485c'),secondary:'#e6ded0',accent:'#e8cc91',pattern:'saltire',emblem:'white_stag',border:'plain',badge:'roundel',finish:'metallic'}},
 {id:'petunia',name:{en:'Petunia Dynasty',tr:'Petunya Hanedanı'},flag:{...defaultHeraldry('#4a294b'),secondary:'#cda0aa',accent:'#ebcd86',pattern:'gyronny',emblem:'flower',border:'laurel',shape:'pointed'}},
 {id:'solar',name:{en:'Solar Republic',tr:'Güneş Cumhuriyeti'},flag:{...defaultHeraldry('#a45e38'),secondary:'#efd9aa',accent:'#f3cd73',pattern:'sunburst',emblem:'sun',shape:'square',badge:'roundel',border:'double'}},
 {id:'free_coast',name:{en:'Free Coast',tr:'Özgür Kıyılar'},flag:{...defaultHeraldry('#214c60'),secondary:'#e6dbc0',accent:'#cb955a',pattern:'stripes',emblem:'anchor',placement:'canton',badge:'roundel',border:'rope'}},
 {id:'foundry',name:{en:'Iron Covenant',tr:'Demir Ahdi'},flag:{...defaultHeraldry('#303c42'),secondary:'#a8624c',accent:'#d8b67a',pattern:'chevron',emblem:'cog',badge:'none',border:'double'}},
 {id:'harvest',name:{en:'Golden Harvest',tr:'Altın Hasat'},flag:{...defaultHeraldry('#37503c'),secondary:'#bbaa69',accent:'#f0d08c',pattern:'lozenges',emblem:'wheat',shape:'swallowtail',badge:'roundel'}},
 {id:'moon',name:{en:'Moonlit Passage',tr:'Ay Işığı Geçidi'},flag:{...defaultHeraldry('#16263f'),secondary:'#5e859b',accent:'#eee3bd',pattern:'canton',emblem:'crescent',placement:'fly',badge:'none',border:'none'}},
 {id:'guard',name:{en:'Highland Guard',tr:'Yayla Muhafızları'},flag:{...defaultHeraldry('#3a5363'),secondary:'#d4ccb7',accent:'#bd965a',pattern:'pall',emblem:'crossed_swords',border:'double',shape:'guidon',badge:'shield'}}
];
export const FLAG_PALETTES=[['#163a4c','#e8d9b5','#c9a463'],['#642338','#d8b8a0','#edc976'],['#284e43','#c4d0ad','#dfba65'],['#302b49','#c6abc4','#efd699'],['#a45f3f','#eee0b4','#423e35'],['#20354e','#91afb8','#f1ddaa']] as const;
