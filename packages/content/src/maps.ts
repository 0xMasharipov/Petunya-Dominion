import type {Text} from './index.ts';
export const MAP_WIDTH=1024, MAP_HEIGHT=768, CHUNK_SIZE=32;
export type MapId='verdant_strait'|'iron_crescent';
export interface Point {x:number;y:number}
export interface MapDefinition {id:MapId;version:number;name:Text;description:Text;spawns:Point[]}
export const MAPS: Record<MapId, MapDefinition> = {
 verdant_strait:{id:'verdant_strait',version:2,name:{en:'Verdant Strait',tr:'Yeşil Boğaz'},description:{en:'Two spacious homelands and two resource islands along a navigable strait.',tr:'Geçilebilir bir boğazda iki geniş ana ada ve iki kaynak adası.'},spawns:[{x:260,y:200},{x:260,y:568},{x:764,y:200},{x:764,y:568}]},
 iron_crescent:{id:'iron_crescent',version:2,name:{en:'Iron Crescent',tr:'Demir Hilal'},description:{en:'Two industrial crescent islands and two strategic resource outposts.',tr:'İki sanayi hilal adası ve iki stratejik kaynak adası.'},spawns:[{x:220,y:190},{x:804,y:190},{x:220,y:578},{x:804,y:578}]}
};
function ellipse(x:number,y:number,cx:number,cy:number,rx:number,ry:number) {return ((x-cx)/rx)**2+((y-cy)/ry)**2<=1}
export function islandAt(map:MapId,x:number,y:number):number {
 if(x<0||y<0||x>=MAP_WIDTH||y>=MAP_HEIGHT)return -1;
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
 return map==='verdant_strait'?[{id:2,x:512,y:130,resource:'copper'},{id:3,x:512,y:638,resource:'oil'}]:[{id:2,x:160,y:384,resource:'copper'},{id:3,x:864,y:384,resource:'oil'}];
}
export function settlementAnchor(map:MapId,port:Point):Point {
 const island=islandAt(map,port.x,port.y);
 const centers=map==='verdant_strait'?[{x:260,y:384},{x:764,y:384},...resourceIslands(map)]:[{x:512,y:208},{x:512,y:560},...resourceIslands(map)];
 const center=centers[island];if(!center)throw new Error('Invalid port island');
 const distance=Math.hypot(center.x-port.x,center.y-port.y)||1,bearing=Math.atan2(center.y-port.y,center.x-port.x);
 for(const reach of (island<2?[48,40,32]:[32,24,16]))for(const offset of [0,15,-15,30,-30,45,-45,60,-60,90,-90,180]){
  const angle=bearing+offset*Math.PI/180,step=island<2?reach:Math.min(reach,distance),point={x:Math.round(port.x+Math.cos(angle)*step),y:Math.round(port.y+Math.sin(angle)*step)};
  if([[0,0],[7,0],[0,7],[7,7]].every(([dx,dy])=>islandAt(map,point.x+dx,point.y+dy)===island))return point;
 }

 return {...center};
}
const depositCache=new Map<MapId,Deposit[]>();
export function deposits(map:MapId):Deposit[] {
 const cached=depositCache.get(map);if(cached)return cached;
 const essential=MAPS[map].spawns.flatMap(spawn=>{const p=settlementAnchor(map,harborPoint(map,spawn));return ['forest','stone','clay','coal','iron','fertile','sand'].map((kind,i)=>({kind,x:p.x+Math.round(Math.cos(i*Math.PI*2/7)*24),y:p.y+Math.round(Math.sin(i*Math.PI*2/7)*24),radius:18}))});
 const special=resourceIslands(map).flatMap(p=>[{kind:p.resource,x:p.x,y:p.y,radius:25},{kind:p.resource==='copper'?'stone':'sand',x:p.x-12,y:p.y+8,radius:14},{kind:'forest',x:p.x+12,y:p.y-8,radius:14}]);
 for(const deposit of essential)if(!isLand(map,deposit.x,deposit.y)){const nearest=MAPS[map].spawns.map(spawn=>settlementAnchor(map,harborPoint(map,spawn))).sort((a,b)=>Math.hypot(a.x-deposit.x,a.y-deposit.y)-Math.hypot(b.x-deposit.x,b.y-deposit.y))[0];deposit.x=nearest.x;deposit.y=nearest.y}const result=[...essential,...special];depositCache.set(map,result);return result;
}
export function allocated(map:MapId,kind:string,p:Point) {return kind==='fish'?isCoast(map,p.x,p.y,12):deposits(map).some(d=>d.kind===kind&&Math.hypot(d.x-p.x,d.y-p.y)<=d.radius)}
