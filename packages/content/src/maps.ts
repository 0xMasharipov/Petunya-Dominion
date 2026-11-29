import {mountainDeposits} from './mountains.ts';
import type {Text} from './index.ts';
export const MAP_WIDTH=1536, MAP_HEIGHT=1152, CHUNK_SIZE=32;
export const NEW_MAP_IDS=['crown_seas','twin_empires','shattered_coast','five_sails','emperors_cross','sunward_keys','stormbound'] as const;
// Retired maps remain readable for existing campaigns; only NEW_MAP_IDS are offered for creation.
export const LEGACY_MAP_IDS=['verdant_strait','iron_crescent','emerald_reach'] as const;
export const MAP_IDS=[...LEGACY_MAP_IDS,...NEW_MAP_IDS] as const;
export type MapId=typeof MAP_IDS[number];
export interface Point {x:number;y:number}
export interface MapDefinition {id:MapId;version:number;name:Text;description:Text;spawns:Point[];players:4|5;retired?:boolean;islands?:IslandShape[]}
export interface IslandShape extends Point {rx:number;ry:number;phase?:number}
export const MAPS: Record<MapId, MapDefinition> = {
 verdant_strait:{id:'verdant_strait',version:2,players:4,retired:true,name:{en:'Verdant Strait',tr:'Yeşil Boğaz'},description:{en:'Two spacious homelands and two resource islands along a navigable strait.',tr:'Geçilebilir bir boğazda iki geniş ana ada ve iki kaynak adası.'},spawns:[{x:260,y:200},{x:260,y:568},{x:764,y:200},{x:764,y:568}]},
 emerald_reach:{id:'emerald_reach',version:1,players:4,retired:true,name:{en:'Emerald Reach',tr:'Zümrüt Kıyıları'},description:{en:'Sheltered coves, forested ridges and golden beaches around a deep-water passage.',tr:'Derin su geçidi çevresinde korunaklı koylar, ormanlık sırtlar ve altın kumsallar.'},spawns:[{x:260,y:200},{x:260,y:568},{x:764,y:200},{x:764,y:568}]},
 iron_crescent:{id:'iron_crescent',version:2,players:4,retired:true,name:{en:'Iron Crescent',tr:'Demir Hilal'},description:{en:'Two industrial crescent islands and two strategic resource outposts.',tr:'İki sanayi hilal adası ve iki stratejik kaynak adası.'},spawns:[{x:220,y:190},{x:804,y:190},{x:220,y:578},{x:804,y:578}]}
} as Record<MapId,MapDefinition>;
const shape=(x:number,y:number,rx:number,ry:number,phase=0):IslandShape=>({x,y,rx,ry,phase});
function chart(id:typeof NEW_MAP_IDS[number],en:string,tr:string,description:Text,players:4|5,islands:IslandShape[],spawns?:Point[]){
 MAPS[id]={id,version:2,name:{en,tr},description,players,islands,spawns:spawns??islands.slice(0,players).map(({x,y})=>({x,y}))};
}
chart('crown_seas','Crown Seas','Taç Denizleri',{en:'Four broad homelands surround a copper-and-oil strait. Build inland, then contest the imperial sea.',tr:'Dört geniş anayurt, bakır ve petrol boğazını çevreler. İç kesimlerde büyüyün ve denizi ele geçirin.'},4,[shape(325,280,245,220,.2),shape(1211,280,245,220,1.1),shape(325,872,245,220,2.4),shape(1211,872,245,220,3.2),shape(768,360,65,70),shape(768,792,65,70,1)]);
chart('twin_empires','Twin Empires','İkiz İmparatorluklar',{en:'Two immense continents, two rivals on each, and a long shipping channel between them.',tr:'İki dev kıta, her kıtada iki rakip ve aralarında uzun bir deniz ticaret yolu.'},4,[shape(360,576,280,490,.7),shape(1176,576,280,490,2.1),shape(768,310,65,70),shape(768,842,65,70,1)],[{x:360,y:290},{x:360,y:862},{x:1176,y:290},{x:1176,y:862}]);
chart('shattered_coast','Shattered Coast','Parçalı Kıyılar',{en:'Staggered, rugged islands guard diagonal trade routes and remote resource havens.',tr:'Engebeli adalar çapraz ticaret yollarını ve uzak kaynak limanlarını korur.'},4,[shape(300,330,220,270,2.2),shape(1050,240,290,180,4),shape(486,900,290,180,1.3),shape(1236,822,220,265,5),shape(640,530,55,65,2),shape(900,650,55,65,3)]);
chart('five_sails','Five Sails','Beş Yelken',{en:'Five sprawling island nations form a maritime ring around two contested resource islands.',tr:'Beş geniş ada ülkesi, iki çekişmeli kaynak adasının çevresinde deniz çemberi kurar.'},5,[shape(768,205,215,160,.1),shape(1260,460,205,200,1.2),shape(1075,920,220,165,2.3),shape(461,920,220,165,3.4),shape(276,460,205,200,4.5),shape(680,575,52,60),shape(865,575,52,60,1)]);
chart('emperors_cross',"Emperor's Cross",'İmparator Haçı',{en:'A central homeland faces four outer kingdoms. Diplomacy determines who controls the crossing.',tr:'Ortadaki anayurt dört dış krallıkla karşı karşıya. Geçidin hâkimini diplomasi belirler.'},5,[shape(280,260,205,185,1),shape(1256,260,205,185,2),shape(280,892,205,185,3),shape(1256,892,205,185,4),shape(768,576,190,190,5),shape(768,140,55,60),shape(768,1012,55,60,1)]);
chart('sunward_keys','Sunward Keys','Güneş Adaları',{en:'Three northern kingdoms and two southern powers overlook a wide central sea with sheltered coves.',tr:'Üç kuzey krallığı ve iki güney gücü, korunaklı koyları olan geniş bir iç denize bakar.'},5,[shape(260,240,190,175,.5),shape(768,220,200,155,1.7),shape(1276,240,190,175,2.9),shape(430,900,300,185,4.1),shape(1106,900,300,185,5.3),shape(530,540,60,65),shape(1006,540,60,65,1)]);
chart('stormbound','Stormbound','Fırtına Kuşağı',{en:'Tall western and eastern islands flank a northern crown. Long sea routes reward a strong merchant fleet.',tr:'Uzun batı ve doğu adaları kuzeydeki tacı çevreler. Uzun deniz yolları güçlü ticaret filolarını ödüllendirir.'},5,[shape(768,185,270,135,4),shape(270,380,180,250,.6),shape(1266,380,180,250,2),shape(370,930,245,155,3.2),shape(1166,930,245,155,5),shape(675,650,55,65,2),shape(865,510,55,65,3)]);
export const PLAYABLE_MAPS=NEW_MAP_IDS.map(id=>MAPS[id]);
function ellipse(x:number,y:number,cx:number,cy:number,rx:number,ry:number) {return ((x-cx)/rx)**2+((y-cy)/ry)**2<=1}
function naturalIsland(x:number,y:number,cx:number,cy:number,rx:number,ry:number,mirror=1,phase=0){
 const dx=(x-cx)*mirror/rx,dy=(y-cy)/ry,a=Math.atan2(dy,dx);
 const bay=.11*Math.exp(-(((a-.23-phase*.3)/.22)**2))+.065*Math.exp(-(((a+2.1)/.3)**2));
 const coast=1+.075*Math.sin(a*3+.7+phase)+.045*Math.sin(a*5-1.1+phase*.6)+.025*Math.sin(a*9+.4-phase)-bay;
 return dx*dx+dy*dy<=coast*coast;
}
export function islandAt(map:MapId,x:number,y:number):number {
 if(x<0||y<0||x>=MAP_WIDTH||y>=MAP_HEIGHT)return -1;
 const islands=MAPS[map].islands;if(islands)return islands.findIndex(p=>naturalIsland(x,y,p.x,p.y,p.rx,p.ry,1,p.phase));
 if(map==='emerald_reach')return naturalIsland(x,y,260,384,181,298)?0:naturalIsland(x,y,764,384,182,300,-1,.35)?1:naturalIsland(x,y,512,124,34,40)?2:naturalIsland(x,y,512,644,34,40,-1,.8)?3:-1;
 if(map==='verdant_strait')return ellipse(x,y,260,384,198,326)?0:ellipse(x,y,764,384,198,326)?1:ellipse(x,y,512,130,42,44)?2:ellipse(x,y,512,638,42,44)?3:-1;
 const upper=ellipse(x,y,512,208,448,148)&&!ellipse(x,y,512,363,270,130);
 const lower=ellipse(x,y,512,560,448,148)&&!ellipse(x,y,512,405,270,130);
 return upper?0:lower?1:ellipse(x,y,160,384,45,36)?2:ellipse(x,y,864,384,45,36)?3:-1;
}
export function isLand(map:MapId,x:number,y:number) {return islandAt(map,x,y)>=0}
export function isCoast(map:MapId,x:number,y:number,range=8) {return isLand(map,x,y)&&[[range,0],[-range,0],[0,range],[0,-range]].some(([dx,dy])=>!isLand(map,x+dx,y+dy))}
const harborCache=new Map<string,Point>();
export function harborPoint(map:MapId,point:Point):Point {
 const key=`${map}:${point.x}:${point.y}`,cached=harborCache.get(key);if(cached)return {...cached};
 let best={x:point.x,y:point.y},distance=Infinity;
 const island=islandAt(map,point.x,point.y);
 for(let y=4;y<MAP_HEIGHT-8;y+=4)for(let x=4;x<MAP_WIDTH-8;x+=4)if((island<0||islandAt(map,x,y)===island)&&isCoast(map,x,y,10)&&[[0,0],[5,0],[0,3],[5,3]].every(([dx,dy])=>isLand(map,x+dx,y+dy))){
  const d=(point.x-x)**2+(point.y-y)**2;if(d<distance){distance=d;best={x,y}}}
 if(harborCache.size>=1024)harborCache.clear();harborCache.set(key,best);return {...best};
}
export function seaPoint(map:MapId,p:Point):Point {
 let best:Point|null=null,bestDistance=Infinity;
 for(let y=Math.floor(p.y/8)-8;y<=Math.floor(p.y/8)+8;y++)for(let x=Math.floor(p.x/8)-8;x<=Math.floor(p.x/8)+8;x++) {
  const q={x:x*8+4,y:y*8+4};if(q.x<4||q.y<4||q.x>=MAP_WIDTH-4||q.y>=MAP_HEIGHT-4)continue;
  if([[0,0],[5,0],[-5,0],[0,5],[0,-5],[-2,-4],[2,-4],[-2,4],[2,4]].some(([dx,dy])=>isLand(map,q.x+dx,q.y+dy)))continue;
  const d=(q.x-p.x)**2+(q.y-p.y)**2;if(d<bestDistance){best=q;bestDistance=d}
 }
 if(best)return best;throw new Error('Harbor has no water clearance');
}
export interface Deposit extends Point {kind:string;radius:number}
export function resourceIslands(map:MapId) {
 const m=MAPS[map];if(m.islands)return m.islands.slice(-2).map((p,i)=>({id:m.islands!.length-2+i,x:p.x,y:p.y,resource:i===0?'copper':'oil'}));
 if(map==='emerald_reach')return [{id:2,x:512,y:124,resource:'copper'},{id:3,x:512,y:644,resource:'oil'}];
 return map==='verdant_strait'?[{id:2,x:512,y:130,resource:'copper'},{id:3,x:512,y:638,resource:'oil'}]:[{id:2,x:160,y:384,resource:'copper'},{id:3,x:864,y:384,resource:'oil'}];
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
const depositCache=new Map<MapId,Deposit[]>();
export function deposits(map:MapId):Deposit[] {
 const cached=depositCache.get(map);if(cached)return cached;
 const essential=MAPS[map].spawns.flatMap(spawn=>{const p=settlementAnchor(map,harborPoint(map,spawn));return (MAPS[map].islands?['forest','clay','fertile','sand']:['forest','stone','clay','coal','iron','fertile','sand']).map((kind,i)=>({kind,x:p.x+Math.round(Math.cos(i*Math.PI*2/7)*24),y:p.y+Math.round(Math.sin(i*Math.PI*2/7)*24),radius:18}))});
 const special=resourceIslands(map).flatMap(p=>[{kind:p.resource,x:p.x,y:p.y,radius:25},{kind:p.resource==='copper'?'stone':'sand',x:p.x-12,y:p.y+8,radius:14},{kind:'forest',x:p.x+12,y:p.y-8,radius:14}]);
 if(MAPS[map].islands)for(let i=special.length-1;i>=0;i--)if(special[i].kind==='stone')special.splice(i,1);
 for(const deposit of essential)if(!isLand(map,deposit.x,deposit.y)){const nearest=MAPS[map].spawns.map(spawn=>settlementAnchor(map,harborPoint(map,spawn))).sort((a,b)=>Math.hypot(a.x-deposit.x,a.y-deposit.y)-Math.hypot(b.x-deposit.x,b.y-deposit.y))[0];deposit.x=nearest.x;deposit.y=nearest.y}const mountains=mountainDeposits(map);for(const d of special)if(MAPS[map].islands&&['copper','oil'].includes(d.kind)){const source=mountains.find(p=>p.kind==='gold'&&islandAt(map,p.x,p.y)===islandAt(map,d.x,d.y));if(source){d.x=source.x;d.y=source.y;d.radius=12}}const result=[...essential,...special,...mountains];depositCache.set(map,result);return result;
}
export function allocated(map:MapId,kind:string,p:Point) {return kind==='fish'?isCoast(map,p.x,p.y,12):deposits(map).some(d=>d.kind===kind&&Math.hypot(d.x-p.x,d.y-p.y)<=d.radius)}
