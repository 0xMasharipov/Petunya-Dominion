import {mountainDeposits,mountainFootprintBlocked} from './mountains.ts';
import type {Text} from './index.ts';
/** The largest world any chart uses. A chart's own extent comes from mapWidth and mapHeight. */
export const MAP_WIDTH=2304, MAP_HEIGHT=1728, CHUNK_SIZE=32;
/** The extent of every chart drawn before the wide world. Campaigns founded on them keep it. */
export const CLASSIC_MAP_WIDTH=1536, CLASSIC_MAP_HEIGHT=1152;
/** Wide charts are the classic charts drawn this much larger on each side. */
export const WIDE_SCALE=MAP_WIDTH/CLASSIC_MAP_WIDTH;
/** The classic charts. Existing campaigns keep playing on them unchanged; they are no longer offered for creation. */
export const CLASSIC_MAP_IDS=['crown_seas','twin_empires','shattered_coast','lagoon_ring','windward_chain','five_sails','emperors_cross','sunward_keys','stormbound','compass_rose','long_reach'] as const;
export type WideMapId=`${typeof CLASSIC_MAP_IDS[number]}_wide`;
/** The charts offered for new campaigns: each classic chart redrawn on the wide world, with a buildable plateau on every homeland mountain. */
export const NEW_MAP_IDS=CLASSIC_MAP_IDS.map(id=>id+'_wide') as unknown as readonly [WideMapId,...WideMapId[]];
// Retired maps remain readable for existing campaigns; only NEW_MAP_IDS are offered for creation.
export const LEGACY_MAP_IDS=['verdant_strait','iron_crescent','emerald_reach'] as const;
export const MAP_IDS=[...LEGACY_MAP_IDS,...CLASSIC_MAP_IDS,...NEW_MAP_IDS] as const;
export type MapId=typeof MAP_IDS[number];
export interface Point {x:number;y:number}
export interface MapDefinition {id:MapId;version:number;name:Text;description:Text;spawns:Point[];players:4|5;retired?:boolean;wide?:boolean;islands?:IslandShape[]}
export interface IslandShape extends Point {rx:number;ry:number;phase?:number}
export const MAPS: Record<MapId, MapDefinition> = {
 verdant_strait:{id:'verdant_strait',version:2,players:4,retired:true,name:{en:'Verdant Strait',tr:'Yeşil Boğaz'},description:{en:'Two spacious homelands and two resource islands along a navigable strait.',tr:'Geçilebilir bir boğazda iki geniş ana ada ve iki kaynak adası.'},spawns:[{x:260,y:200},{x:260,y:568},{x:764,y:200},{x:764,y:568}]},
 emerald_reach:{id:'emerald_reach',version:1,players:4,retired:true,name:{en:'Emerald Reach',tr:'Zümrüt Kıyıları'},description:{en:'Sheltered coves, forested ridges and golden beaches around a deep-water passage.',tr:'Derin su geçidi çevresinde korunaklı koylar, ormanlık sırtlar ve altın kumsallar.'},spawns:[{x:260,y:200},{x:260,y:568},{x:764,y:200},{x:764,y:568}]},
 iron_crescent:{id:'iron_crescent',version:2,players:4,retired:true,name:{en:'Iron Crescent',tr:'Demir Hilal'},description:{en:'Two industrial crescent islands and two strategic resource outposts.',tr:'İki sanayi hilal adası ve iki stratejik kaynak adası.'},spawns:[{x:220,y:190},{x:804,y:190},{x:220,y:578},{x:804,y:578}]}
} as Record<MapId,MapDefinition>;
const shape=(x:number,y:number,rx:number,ry:number,phase=0):IslandShape=>({x,y,rx,ry,phase});
function chart(id:typeof CLASSIC_MAP_IDS[number],en:string,tr:string,description:Text,players:4|5,islands:IslandShape[],spawns?:Point[]){
 MAPS[id]={id,version:3,name:{en,tr},description,players,islands,spawns:spawns??islands.slice(0,players).map(({x,y})=>({x,y}))};
 const grow=(v:number)=>Math.round(v*WIDE_SCALE),wide=islands.map(p=>({...p,x:grow(p.x),y:grow(p.y),rx:grow(p.rx),ry:grow(p.ry)}));
 MAPS[`${id}_wide`]={id:`${id}_wide`,version:1,wide:true,name:{en,tr},description,players,islands:wide,spawns:(spawns??islands.slice(0,players)).map(({x,y})=>({x:grow(x),y:grow(y)}))};
}
export function mapWidth(map:MapId){return MAPS[map].wide?MAP_WIDTH:CLASSIC_MAP_WIDTH}
export function mapHeight(map:MapId){return MAPS[map].wide?MAP_HEIGHT:CLASSIC_MAP_HEIGHT}
chart('crown_seas','Crown Seas','Taç Denizleri',{en:'Four broad homelands surround a copper-and-oil strait. Build inland, then contest the imperial sea.',tr:'Dört geniş anayurt, bakır ve petrol boğazını çevreler. İç kesimlerde büyüyün ve denizi ele geçirin.'},4,[shape(325,280,245,220,.2),shape(1211,280,245,220,1.1),shape(325,872,245,220,2.4),shape(1211,872,245,220,3.2),shape(768,360,65,70),shape(768,792,65,70,1)]);
chart('twin_empires','Twin Empires','İkiz İmparatorluklar',{en:'Two immense continents, two rivals on each, and a long shipping channel between them.',tr:'İki dev kıta, her kıtada iki rakip ve aralarında uzun bir deniz ticaret yolu.'},4,[shape(360,576,280,490,.7),shape(1176,576,280,490,2.1),shape(768,310,65,70),shape(768,842,65,70,1)],[{x:360,y:290},{x:360,y:862},{x:1176,y:290},{x:1176,y:862}]);
chart('shattered_coast','Shattered Coast','Parçalı Kıyılar',{en:'Staggered, rugged islands guard diagonal trade routes and remote resource havens.',tr:'Engebeli adalar çapraz ticaret yollarını ve uzak kaynak limanlarını korur.'},4,[shape(300,330,220,270,2.2),shape(1050,240,290,180,4),shape(486,900,290,180,1.3),shape(1236,822,220,265,5),shape(640,530,55,65,2),shape(900,650,55,65,3)]);
chart('five_sails','Five Sails','Beş Yelken',{en:'Five sprawling island nations form a maritime ring around two contested resource islands.',tr:'Beş geniş ada ülkesi, iki çekişmeli kaynak adasının çevresinde deniz çemberi kurar.'},5,[shape(768,205,215,160,.1),shape(1260,460,205,200,1.2),shape(1075,920,220,165,2.3),shape(461,920,220,165,3.4),shape(276,460,205,200,4.5),shape(680,575,52,60),shape(865,575,52,60,1)]);
chart('emperors_cross',"Emperor's Cross",'İmparator Haçı',{en:'A central homeland faces four outer kingdoms. Diplomacy determines who controls the crossing.',tr:'Ortadaki anayurt dört dış krallıkla karşı karşıya. Geçidin hâkimini diplomasi belirler.'},5,[shape(280,260,205,185,1),shape(1256,260,205,185,2),shape(280,892,205,185,3),shape(1256,892,205,185,4),shape(768,576,190,190,5),shape(768,140,55,60),shape(768,1012,55,60,1)]);
chart('sunward_keys','Sunward Keys','Güneş Adaları',{en:'Three northern kingdoms and two southern powers overlook a wide central sea with sheltered coves.',tr:'Üç kuzey krallığı ve iki güney gücü, korunaklı koyları olan geniş bir iç denize bakar.'},5,[shape(260,240,190,175,.5),shape(768,220,200,155,1.7),shape(1276,240,190,175,2.9),shape(430,900,300,185,4.1),shape(1106,900,300,185,5.3),shape(530,540,60,65),shape(1006,540,60,65,1)]);
chart('stormbound','Stormbound','Fırtına Kuşağı',{en:'Tall western and eastern islands flank a northern crown. Long sea routes reward a strong merchant fleet.',tr:'Uzun batı ve doğu adaları kuzeydeki tacı çevreler. Uzun deniz yolları güçlü ticaret filolarını ödüllendirir.'},5,[shape(768,185,270,135,4),shape(270,380,180,250,.6),shape(1266,380,180,250,2),shape(370,930,245,155,3.2),shape(1166,930,245,155,5),shape(675,650,55,65,2),shape(865,510,55,65,3)]);
chart('lagoon_ring','Lagoon Ring','Lagün Halkası',{en:'Four long homelands enclose a calm lagoon. Its two resource isles sit within reach of every harbor.',tr:'Dört uzun anayurt sakin bir lagünü çevreler. İki kaynak adası her limanın erişimindedir.'},4,[shape(768,215,300,150,.6),shape(1286,576,165,270,1.9),shape(768,937,300,150,3.3),shape(250,576,165,270,4.7),shape(676,576,58,62,1.2),shape(860,576,58,62,2.8)]);
chart('windward_chain','Windward Chain','Rüzgârüstü Zinciri',{en:'Four tall islands zigzag from west to east. Copper and oil lie at opposite ends of the chain.',tr:'Dört yüksek ada batıdan doğuya zikzak çizer. Bakır ve petrol zincirin iki ucundadır.'},4,[shape(250,330,170,240,.4),shape(610,800,185,240,1.9),shape(930,340,185,240,3.1),shape(1290,810,170,240,4.6),shape(1300,240,58,62,2.2),shape(236,905,58,62,5.1)]);
chart('compass_rose','Compass Rose','Pusula Gülü',{en:'North, east, south and west kingdoms ring a central crossroads island. Every sea lane passes the middle.',tr:'Kuzey, doğu, güney ve batı krallıkları merkezdeki kavşak adasını çevreler. Tüm deniz yolları ortadan geçer.'},5,[shape(768,180,250,125,.3),shape(1296,576,185,230,1.5),shape(768,972,250,125,2.7),shape(240,576,185,230,3.9),shape(768,576,168,168,5.2),shape(440,345,50,55,1.1),shape(1096,807,50,55,4.2)]);
chart('long_reach','The Long Reach','Uzun Erim',{en:'Five tall islands alternate north and south across the whole sea. Neighbors are close; the far end is a long voyage.',tr:'Beş yüksek ada tüm deniz boyunca kuzey ve güneye dizilir. Komşular yakın, karşı uç ise uzun bir yolculuktur.'},5,[shape(200,330,145,250,.8),shape(484,820,145,250,2.0),shape(768,330,145,250,3.4),shape(1052,820,145,250,4.4),shape(1336,330,145,250,5.7),shape(484,215,50,55,1.6),shape(768,935,50,55,3.0)]);
export const PLAYABLE_MAPS=NEW_MAP_IDS.map(id=>MAPS[id]);
function ellipse(x:number,y:number,cx:number,cy:number,rx:number,ry:number) {return ((x-cx)/rx)**2+((y-cy)/ry)**2<=1}
function naturalIsland(x:number,y:number,cx:number,cy:number,rx:number,ry:number,mirror=1,phase=0){
 const dx=(x-cx)*mirror/rx,dy=(y-cy)/ry,a=Math.atan2(dy,dx);
 const bay=.11*Math.exp(-(((a-.23-phase*.3)/.22)**2))+.065*Math.exp(-(((a+2.1)/.3)**2));
 const coast=1+.075*Math.sin(a*3+.7+phase)+.045*Math.sin(a*5-1.1+phase*.6)+.025*Math.sin(a*9+.4-phase)-bay;
 return dx*dx+dy*dy<=coast*coast;
}
const wrapAngle=(a:number)=>a-Math.PI*2*Math.round(a/(Math.PI*2));
/** Charted coast: broad lobes, one deep bay, a second cove and a headland, plus fine inlets scaled to the island's size. */
function chartedIsland(x:number,y:number,p:IslandShape){
 const dx=(x-p.x)/p.rx,dy=(y-p.y)/p.ry,r2=dx*dx+dy*dy;if(r2>1.6)return false;if(r2<.3)return true;
 const a=Math.atan2(dy,dx),phase=p.phase??0,detail=Math.max(.25,Math.min(1,(Math.min(p.rx,p.ry)-40)/120));
 const bay=.11*Math.exp(-(((a-.23-phase*.3)/.22)**2))+.065*Math.exp(-(((a+2.1)/.3)**2));
 const cove=.085*Math.exp(-((wrapAngle(a-1.9-phase*1.3)/.17)**2)),headland=.07*Math.exp(-((wrapAngle(a+.9-phase*.7)/.21)**2));
 const fine=.034*Math.sin(a*7+phase*2.1)+.02*Math.sin(a*13-phase*1.7)+.012*Math.sin(a*21+phase*3.3);
 const coast=1+.075*Math.sin(a*3+.7+phase)+.045*Math.sin(a*5-1.1+phase*.6)+.025*Math.sin(a*9+.4-phase)-bay+(fine+headland-cove)*detail;
 return r2<=coast*coast;
}
function baseIslandAt(map:MapId,x:number,y:number):number {
 if(x<0||y<0||x>=mapWidth(map)||y>=mapHeight(map))return -1;
 const islands=MAPS[map].islands;if(islands)return islands.findIndex(p=>chartedIsland(x,y,p));
 if(map==='emerald_reach')return naturalIsland(x,y,260,384,181,298)?0:naturalIsland(x,y,764,384,182,300,-1,.35)?1:naturalIsland(x,y,512,124,34,40)?2:naturalIsland(x,y,512,644,34,40,-1,.8)?3:-1;
 if(map==='verdant_strait')return ellipse(x,y,260,384,198,326)?0:ellipse(x,y,764,384,198,326)?1:ellipse(x,y,512,130,42,44)?2:ellipse(x,y,512,638,42,44)?3:-1;
 const upper=ellipse(x,y,512,208,448,148)&&!ellipse(x,y,512,363,270,130);
 const lower=ellipse(x,y,512,560,448,148)&&!ellipse(x,y,512,405,270,130);
 return upper?0:lower?1:ellipse(x,y,160,384,45,36)?2:ellipse(x,y,864,384,45,36)?3:-1;
}
export const PIRATE_ISLAND_ID=100;
const pirateIslands=new Map<MapId,Point>();
/** A small separate island in open water; homeland and resource island IDs stay stable. */
export function pirateIsland(map:MapId):Point {
 const cached=pirateIslands.get(map);if(cached)return cached;
 const candidates:Point[]=[];
 const width=mapWidth(map),height=mapHeight(map);
 for(let y=64;y<height-48;y+=64)for(let x=64;x<width-48;x+=64){
  if(MAPS[map].spawns.some(p=>Math.hypot(p.x-x,p.y-y)<220))continue;
  if(Array.from({length:16},(_,i)=>i*Math.PI/8).some(a=>baseIslandAt(map,x+Math.cos(a)*55,y+Math.sin(a)*55)>=0)||baseIslandAt(map,x,y)>=0)continue;
  candidates.push({x,y});
 }
 candidates.sort((a,b)=>Math.hypot(a.x-width/2,a.y-height/2)-Math.hypot(b.x-width/2,b.y-height/2));
 const point=candidates[0];if(!point)throw new Error('No safe pirate island');pirateIslands.set(map,point);return point;
}
export function islandAt(map:MapId,x:number,y:number):number {
 const base=baseIslandAt(map,x,y);if(base>=0||MAPS[map].retired)return base;
 const p=pirateIsland(map);return Math.hypot(x-p.x,y-p.y)<=20?PIRATE_ISLAND_ID:-1;
}
export function isLand(map:MapId,x:number,y:number) {return islandAt(map,x,y)>=0}
export function isCoast(map:MapId,x:number,y:number,range=8) {return isLand(map,x,y)&&[[range,0],[-range,0],[0,range],[0,-range]].some(([dx,dy])=>!isLand(map,x+dx,y+dy))}
/** Waterfront buildings stand on land with open water at most this many tiles from their footprint. */
export const SHORE_REACH=3;
export function isShore(map:MapId,x:number,y:number,width:number,depth:number,reach=SHORE_REACH) {
 for(let r=1;r<=reach;r++){
  for(let i=-r;i<width+r;i++)if(!isLand(map,x+i,y-r)||!isLand(map,x+i,y+depth-1+r))return true;
  for(let i=0;i<depth;i++)if(!isLand(map,x-r,y+i)||!isLand(map,x+width-1+r,y+i))return true;
 }
 return false;
}
/** Unit vector from a waterfront footprint towards its nearest open water, or null when the sea is out of reach. */
export function shoreFacing(map:MapId,x:number,y:number,width:number,depth:number,reach=SHORE_REACH+4):Point|null {
 const cx=x+width/2,cy=y+depth/2;let best:Point|null=null,distance=Infinity;
 // Eight headings only: neighbours along one shore then share a heading and their jetties run parallel instead of crossing.
 for(let step=0;step<8;step++){const angle=step*Math.PI/4,dx=Math.cos(angle),dy=Math.sin(angle),edge=Math.min(Math.abs(width/2/(dx||1e-9)),Math.abs(depth/2/(dy||1e-9)));
  for(let d=edge;d<=edge+reach;d+=.5)if(!isLand(map,Math.floor(cx+dx*d),Math.floor(cy+dy*d))){
   // Jetties look and work best square to the building, so a diagonal must be clearly closer to win.
   const score=d-edge+(1-Math.max(Math.abs(dx),Math.abs(dy)))*10;if(score<distance){distance=score;best={x:Math.abs(dx)<1e-9?0:dx,y:Math.abs(dy)<1e-9?0:dy}}break}}
 return best;
}
const harborCache=new Map<string,Point>(),legacyHarborCache=new Map<string,Point>();
/** The nearest site where a 6 × 4 trading harbour fits on the same island, with the water at its doorstep wherever the coast allows. */
export function harborPoint(map:MapId,point:Point):Point {
 const key=`${map}:${point.x}:${point.y}`,cached=harborCache.get(key);if(cached)return {...cached};
 const island=islandAt(map,point.x,point.y);let best={x:point.x,y:point.y};
 for(const reach of [1,SHORE_REACH]){
  let distance=Infinity;
  for(let y=4;y<mapHeight(map)-8;y+=2)for(let x=4;x<mapWidth(map)-8;x+=2){
   const d=(point.x-x)**2+(point.y-y)**2;if(d>=distance||!isLand(map,x,y)||island>=0&&islandAt(map,x,y)!==island)continue;
   let fits=true;for(let dy=0;dy<4&&fits;dy++)for(let dx=0;dx<6;dx++)if(!isLand(map,x+dx,y+dy)){fits=false;break}
   if(fits&&isShore(map,x,y,6,4,reach)){distance=d;best={x,y}}
  }
  if(distance<Infinity)break;
 }
 if(harborCache.size>=1024)harborCache.clear();harborCache.set(key,best);return {...best};
}
/** The coarse coastal reference that fixes where each homeland's deposits and relief are laid out. It never moves with harbour rules. */
export function layoutHarborPoint(map:MapId,point:Point):Point {
 const key=`${map}:${point.x}:${point.y}`,cached=legacyHarborCache.get(key);if(cached)return {...cached};
 let best={x:point.x,y:point.y},distance=Infinity;
 const island=islandAt(map,point.x,point.y);
 for(let y=4;y<mapHeight(map)-8;y+=4)for(let x=4;x<mapWidth(map)-8;x+=4)if((island<0||islandAt(map,x,y)===island)&&isCoast(map,x,y,10)&&[[0,0],[5,0],[0,3],[5,3]].every(([dx,dy])=>isLand(map,x+dx,y+dy))){
  const d=(point.x-x)**2+(point.y-y)**2;if(d<distance){distance=d;best={x,y}}}
 if(legacyHarborCache.size>=1024)legacyHarborCache.clear();legacyHarborCache.set(key,best);return {...best};
}
export function seaPoint(map:MapId,p:Point):Point {
 let best:Point|null=null,bestDistance=Infinity;
 for(let y=Math.floor(p.y/8)-8;y<=Math.floor(p.y/8)+8;y++)for(let x=Math.floor(p.x/8)-8;x<=Math.floor(p.x/8)+8;x++) {
  const q={x:x*8+4,y:y*8+4};if(q.x<4||q.y<4||q.x>=mapWidth(map)-4||q.y>=mapHeight(map)-4)continue;
  if([[0,0],[5,0],[-5,0],[0,5],[0,-5],[-2,-4],[2,-4],[-2,4],[2,4]].some(([dx,dy])=>isLand(map,q.x+dx,q.y+dy)))continue;
  const d=(q.x-p.x)**2+(q.y-p.y)**2;if(d<bestDistance){best=q;bestDistance=d}
 }
 if(best)return best;throw new Error('Harbor has no water clearance');
}
export interface Deposit extends Point {kind:string;radius:number}
/** Deterministic per-campaign randomness. Seed 0 keeps the charted reference layout. */
function seededRandom(map:MapId,seed:number,salt:number){let n=(Array.from(map).reduce((v,c)=>Math.imul(v,31)+c.charCodeAt(0),seed|0)^Math.imul(salt+1,0x9e3779b1))>>>0;return ()=>{n=(n+0x6d2b79f5)>>>0;let t=Math.imul(n^(n>>>15),1|n);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}}
function shuffled<T>(items:readonly T[],random:()=>number){const list=[...items];for(let i=list.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
export function resourceIslands(map:MapId,seed=0) {
 const m=MAPS[map],swap=seed!==0&&seededRandom(map,seed,11)()<.5,kinds=swap?['oil','copper']:['copper','oil'];if(m.islands)return m.islands.slice(-2).map((p,i)=>({id:m.islands!.length-2+i,x:p.x,y:p.y,resource:kinds[i]}));
 if(map==='emerald_reach')return [{id:2,x:512,y:124,resource:kinds[0]},{id:3,x:512,y:644,resource:kinds[1]}];
 return map==='verdant_strait'?[{id:2,x:512,y:130,resource:kinds[0]},{id:3,x:512,y:638,resource:kinds[1]}]:[{id:2,x:160,y:384,resource:kinds[0]},{id:3,x:864,y:384,resource:kinds[1]}];
}
export function settlementAnchor(map:MapId,port:Point):Point {
 const island=islandAt(map,port.x,port.y);
 const centers=MAPS[map].islands??(map!=='iron_crescent'?[{x:260,y:384},{x:764,y:384},...resourceIslands(map)]:[{x:512,y:208},{x:512,y:560},...resourceIslands(map)]);
 const center=centers[island];if(!center)throw new Error('Invalid port island');
 const homeland=!resourceIslands(map).some(p=>p.id===island);
 const distance=Math.hypot(center.x-port.x,center.y-port.y)||1,bearing=Math.atan2(center.y-port.y,center.x-port.x);
 for(const reach of (homeland?[48,40,32]:[32,24,16]))for(const offset of [0,15,-15,30,-30,45,-45,60,-60,90,-90,180]){
  const angle=bearing+offset*Math.PI/180,step=homeland?reach:Math.min(reach,distance),point={x:Math.round(port.x+Math.cos(angle)*step),y:Math.round(port.y+Math.sin(angle)*step)};
  if([[0,0],[7,0],[0,7],[7,7]].every(([dx,dy])=>islandAt(map,point.x+dx,point.y+dy)===island))return point;
 }

 return {...center};
}
const depositCache=new Map<string,Deposit[]>();
/** Every homeland receives the same kinds of deposit; a campaign seed decides where each one lies. */
export function deposits(map:MapId,seed=0):Deposit[] {
 const key=`${map}:${seed}`,cached=depositCache.get(key);if(cached)return cached;
 const charted=!!MAPS[map].islands,kinds=charted?['forest','clay','fertile','sand']:['forest','stone','clay','coal','iron','fertile','sand'];
 const anchors=MAPS[map].spawns.map(spawn=>settlementAnchor(map,layoutHarborPoint(map,spawn)));
 const essential=anchors.flatMap((p,home)=>{
  if(!seed)return kinds.map((kind,i)=>({kind,x:p.x+Math.round(Math.cos(i*Math.PI*2/7)*24),y:p.y+Math.round(Math.sin(i*Math.PI*2/7)*24),radius:18}));
  const random=seededRandom(map,seed,100+home),island=islandAt(map,p.x,p.y),usable=(x:number,y:number,margin:number)=>[[0,0],[margin,0],[-margin,0],[0,margin],[0,-margin]].every(([dx,dy])=>islandAt(map,x+dx,y+dy)===island)&&!mountainFootprintBlocked(map,{x:x-4,y:y-4},8,8);
  const slots=shuffled([0,1,2,3,4,5,6],random),turn=random()*Math.PI*2,ring:Deposit[]=kinds.map((kind,i)=>{
   for(let attempt=0;attempt<10;attempt++){const angle=turn+slots[i]*Math.PI*2/7+(random()-.5)*.5+attempt*.9,reach=21+random()*9,x=p.x+Math.round(Math.cos(angle)*reach),y=p.y+Math.round(Math.sin(angle)*reach);if(usable(x,y,6))return {kind,x,y,radius:18}}
   return {kind,x:p.x,y:p.y,radius:18};
  });
  // A second woodland and a second field lie farther out, so no two campaigns expand the same way.
  for(const kind of ['forest','fertile'])for(let attempt=0;attempt<24;attempt++){const angle=random()*Math.PI*2,reach=46+random()*38,x=p.x+Math.round(Math.cos(angle)*reach),y=p.y+Math.round(Math.sin(angle)*reach);if(usable(x,y,12)&&ring.every(d=>Math.hypot(d.x-x,d.y-y)>26)){ring.push({kind,x,y,radius:15});break}}
  return ring;
 });
 const flip=seed?seededRandom(map,seed,12):()=>1;
 const special=resourceIslands(map,seed).flatMap(p=>{const side=flip()<.5?-1:1;return [{kind:p.resource,x:p.x,y:p.y,radius:25},{kind:p.resource==='copper'?'stone':'sand',x:p.x-12*side,y:p.y+8*side,radius:14},{kind:'forest',x:p.x+12*side,y:p.y-8*side,radius:14}]});
 if(charted)for(let i=special.length-1;i>=0;i--)if(special[i].kind==='stone')special.splice(i,1);
 for(const deposit of essential)if(!isLand(map,deposit.x,deposit.y)){const nearest=[...anchors].sort((a,b)=>Math.hypot(a.x-deposit.x,a.y-deposit.y)-Math.hypot(b.x-deposit.x,b.y-deposit.y))[0];deposit.x=nearest.x;deposit.y=nearest.y}
 const mountains=mountainDeposits(map,seed);for(const d of special)if(charted&&['copper','oil'].includes(d.kind)){const source=mountains.find(p=>p.kind==='gold'&&islandAt(map,p.x,p.y)===islandAt(map,d.x,d.y));if(source){d.x=source.x;d.y=source.y;d.radius=12}}
 const result=[...essential,...special,...mountains];if(depositCache.size>=64)depositCache.clear();depositCache.set(key,result);return result;
}
export function allocated(map:MapId,kind:string,p:Point,seed=0) {return kind==='fish'?isCoast(map,p.x,p.y,12):deposits(map,seed).some(d=>d.kind===kind&&Math.hypot(d.x-p.x,d.y-p.y)<=d.radius)}
