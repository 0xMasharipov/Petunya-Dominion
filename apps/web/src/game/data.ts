export const RESOURCES = ['coins','wood','stone','food','tools','cloth','knowledge'] as const;
export type Resource = typeof RESOURCES[number];
export type Stock = Record<Resource, number>;
export type Category = 'settlement' | 'production' | 'maritime' | 'military' | 'decoration';
export type BuildingKind = 'townhall'|'house'|'lumber'|'quarry'|'farm'|'fishery'|'windmill'|'bakery'|'warehouse'|'market'|'weaver'|'smithy'|'school'|'tavern'|'chapel'|'harbor'|'shipyard'|'barracks'|'tower'|'wall'|'road'|'tree'|'garden'|'monument';
export interface BuildingDef { name:string; category:Category; description:string; cost:Partial<Stock>; output?:Partial<Stock>; input?:Partial<Stock>; workers:number; time:number; age:number; }
export const BUILDINGS:Record<BuildingKind,BuildingDef> = {
  townhall:{name:'Town hall',category:'settlement',description:'The heart of your island. Collects taxes and houses your council.',cost:{coins:500,wood:80,stone:60},output:{coins:2},workers:0,time:35,age:1},
  house:{name:'Homestead',category:'settlement',description:'A home for 6 settlers. Upgrade it to attract more citizens.',cost:{coins:35,wood:12},workers:0,time:12,age:1},
  lumber:{name:'Lumber camp',category:'production',description:'Turns the island’s forest into timber. Nearby trees improve yield.',cost:{coins:50,wood:15},output:{wood:1.2},workers:3,time:16,age:1},
  quarry:{name:'Stone quarry',category:'production',description:'Cuts stone for walls, civic buildings, and your next great project.',cost:{coins:65,wood:20},output:{stone:.8},workers:3,time:20,age:1},
  farm:{name:'Wheat farm',category:'production',description:'Grows food in fertile fields. Windmills make every harvest count.',cost:{coins:45,wood:15},output:{food:1.3},workers:3,time:15,age:1},
  fishery:{name:'Fishing hut',category:'production',description:'A reliable food supply. Must be built beside the coast.',cost:{coins:55,wood:20},output:{food:1.1},workers:2,time:16,age:1},
  windmill:{name:'Windmill',category:'production',description:'Mills grain into flour. Improves all farm production by 20%.',cost:{coins:110,wood:35,stone:10},output:{food:.6},workers:2,time:25,age:1},
  bakery:{name:'Bakery',category:'production',description:'Bakes hearty bread from grain. Feeds a thriving population.',cost:{coins:150,wood:30,stone:25},input:{wood:.15},output:{food:2.1},workers:4,time:30,age:2},
  warehouse:{name:'Warehouse',category:'settlement',description:'Adds 600 storage capacity. Keep the supply chains moving.',cost:{coins:100,wood:35,stone:15},workers:0,time:22,age:1},
  market:{name:'Marketplace',category:'settlement',description:'The island’s gathering place. Improves happiness and tax income.',cost:{coins:100,wood:25,stone:10},output:{coins:1},workers:2,time:22,age:1},
  weaver:{name:'Weaver’s workshop',category:'production',description:'Spins local fiber into cloth for citizens, sails, and trade.',cost:{coins:160,wood:35,stone:15},input:{food:.25},output:{cloth:.45},workers:4,time:30,age:2},
  smithy:{name:'Blacksmith',category:'production',description:'Forges tools from stone and timber. Unlocks advanced construction.',cost:{coins:200,wood:35,stone:40},input:{stone:.35,wood:.25},output:{tools:.45},workers:4,time:35,age:2},
  school:{name:'Schoolhouse',category:'settlement',description:'Educates your citizens and generates knowledge for research.',cost:{coins:220,wood:35,stone:40},output:{knowledge:.5},workers:3,time:35,age:2},
  tavern:{name:'Tavern',category:'settlement',description:'Good company and a warm meal. Adds 12 happiness.',cost:{coins:180,wood:40,stone:15},input:{food:.2},output:{coins:.5},workers:2,time:28,age:2},
  chapel:{name:'Chapel',category:'settlement',description:'A peaceful place for a growing town. Adds 10 happiness.',cost:{coins:300,wood:30,stone:65},workers:2,time:40,age:3},
  harbor:{name:'Trading harbor',category:'maritime',description:'Opens trade routes and expeditions. Must be built by the coast.',cost:{coins:200,wood:60,stone:30},output:{coins:.6},workers:3,time:35,age:1},
  shipyard:{name:'Shipyard',category:'maritime',description:'Builds ships and doubles expedition rewards. Coastal placement required.',cost:{coins:450,wood:100,stone:50,tools:20},workers:6,time:55,age:3},
  barracks:{name:'Barracks',category:'military',description:'Allows recruitment of soldiers to defend the island and lead expeditions.',cost:{coins:200,wood:40,stone:40},workers:3,time:35,age:2},
  tower:{name:'Watchtower',category:'military',description:'Adds 14 defense. Spot approaching raiders before they reach your shores.',cost:{coins:110,wood:25,stone:35},workers:1,time:26,age:1},
  wall:{name:'Stone wall',category:'military',description:'A sturdy boundary. Each wall segment adds 3 defense. Ten color variants.',cost:{coins:10,stone:8},workers:0,time:5,age:1},
  road:{name:'Stone path',category:'decoration',description:'Connect your settlement. Nearby production buildings gain 10% efficiency.',cost:{coins:2,stone:1},workers:0,time:1,age:1},
  tree:{name:'Ornamental tree',category:'decoration',description:'Bring nature into town. Ten tree forms and seasonal color variants.',cost:{coins:8,wood:2},workers:0,time:2,age:1},
  garden:{name:'Town garden',category:'decoration',description:'A little breathing room. Adds 2 happiness to the island.',cost:{coins:25,wood:5},workers:0,time:8,age:1},
  monument:{name:'Grand monument',category:'settlement',description:'The crowning achievement of your civilization. Build it to complete the campaign.',cost:{coins:15000,wood:1800,stone:2400,tools:750,cloth:650,knowledge:1600},workers:0,time:300,age:4},
};
export const AGES = ['','Age of Discovery','Age of Settlement','Age of Commerce','Age of Prosperity'];
export const AGE_REQUIREMENTS = [null,null,{population:36,coins:600,knowledge:0},{population:90,coins:2200,knowledge:180},{population:180,coins:6500,knowledge:700}];
export const TECHS = [
 {id:'forestry',name:'Sustainable forestry',description:'+25% timber production',cost:50,age:1},
 {id:'agriculture',name:'Crop rotation',description:'+30% food production',cost:75,age:2},
 {id:'masonry',name:'Master masonry',description:'+25% stone production',cost:100,age:2},
 {id:'education',name:'Enlightenment',description:'+40% knowledge production',cost:160,age:2},
 {id:'trade',name:'Merchant guilds',description:'+35% tax income · better selling prices',cost:240,age:3},
 {id:'steel',name:'Tempered steel',description:'+50% military strength',cost:300,age:3},
 {id:'navigation',name:'Celestial navigation',description:'Expeditions take half the time',cost:400,age:3},
 {id:'industry',name:'Industrial ingenuity',description:'+35% all production',cost:800,age:4},
];
export const PALETTES = ['#bd6246','#487f76','#557e9a','#c69c50','#737aaa','#8b9855','#ad7791','#5c636d','#d4c1a0','#41624b'];
export const VARIANT_NAMES = ['Terracotta','Sea glass','Harbor blue','Golden ochre','Heather','Olive grove','Wild rose','Slate','Limestone','Pine'];
export const FLAG_PRESETS = [
 {name:'The Petunya Isles',primary:'#286c65',secondary:'#ebcb84',pattern:'cross',symbol:'compass'},
 {name:'The Golden Fleet',primary:'#233e59',secondary:'#e9bb58',pattern:'stripe',symbol:'anchor'},
 {name:'Crimson Crown',primary:'#943f3e',secondary:'#f4dfb2',pattern:'split',symbol:'crown'},
 {name:'Verdant Republic',primary:'#456549',secondary:'#e7dcb6',pattern:'diagonal',symbol:'tree'},
 {name:'The Silver Coast',primary:'#657e94',secondary:'#e7e8e1',pattern:'cross',symbol:'moon'},
 {name:'Sunward Company',primary:'#d79a48',secondary:'#783f40',pattern:'stripe',symbol:'sun'},
] as const;
export interface FlagConfig {name:string;primary:string;secondary:string;pattern:string;symbol:string;}
export const QUESTS = [
 {title:'A place to call home',description:'Build a thriving village of 36 settlers.',type:'population',target:36,reward:150},
 {title:'A new chapter',description:'Advance to the Age of Settlement.',type:'age',target:2,reward:250},
 {title:'Made on the island',description:'Stockpile 40 tools from your blacksmith.',type:'tools',target:40,reward:350},
 {title:'A curious mind',description:'Complete your first 3 research projects.',type:'research',target:3,reward:500},
 {title:'Beyond the horizon',description:'Successfully finish 3 expeditions.',type:'expeditions',target:3,reward:600},
 {title:'The merchant’s life',description:'Welcome 90 citizens to your island.',type:'population',target:90,reward:800},
 {title:'A prosperous people',description:'Reach the Age of Prosperity.',type:'age',target:4,reward:1500},
 {title:'Leave a great legacy',description:'Complete the Grand Monument.',type:'monument',target:1,reward:10000},
];
