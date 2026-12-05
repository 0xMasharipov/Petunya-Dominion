import {mountainImpassable} from '../../content/src/mountains.ts';
import {isLand,MAP_WIDTH,MAP_HEIGHT,mapWidth,mapHeight,type MapId,type Point} from '../../content/src/maps.ts';
// One grid serves every chart: it spans the largest world, and cells beyond a smaller chart's edge are neither land nor open sea.
const STEP=8, W=MAP_WIDTH/STEP, H=MAP_HEIGHT/STEP;
const masks=new Map<string,Uint8Array>();
function mask(map:MapId,ship:boolean) {const key=map+ship;let m=masks.get(key);if(!m){m=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const px=x*STEP+4,py=y*STEP+4;m[y*W+x]=Number(px>=mapWidth(map)||py>=mapHeight(map)?false:ship?!isLand(map,px,py)&&[[5,0],[-5,0],[0,5],[0,-5],[-2,-4],[2,-4],[-2,4],[2,4]].every(([dx,dy])=>!isLand(map,px+dx,py+dy)):isLand(map,px,py)&&!mountainImpassable(map,{x:px,y:py},2));}masks.set(key,m)}return m}
export function pathfind(map:MapId,from:Point,to:Point,ship:boolean,blocked=new Set<number>()):Point[]|null {
 const m=mask(map,ship),sx=Math.floor(from.x/STEP),sy=Math.floor(from.y/STEP),tx=Math.floor(to.x/STEP),ty=Math.floor(to.y/STEP),start=sy*W+sx,goal=ty*W+tx;
 if(!m[start]||!m[goal])return null;if(start===goal)return [to];
 const queue=[start],prev=new Int32Array(W*H).fill(-1);prev[start]=start;
 for(let at=0;at<queue.length&&at<W*H;at++) {const cur=queue[at];if(cur===goal)break;const x=cur%W,y=Math.floor(cur/W);
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]].sort((a,b)=>Math.abs(x+a[0]-tx)+Math.abs(y+a[1]-ty)-Math.abs(x+b[0]-tx)-Math.abs(y+b[1]-ty));
 for(const [dx,dy] of dirs){const nx=x+dx,ny=y+dy,n=ny*W+nx;if(nx<0||ny<0||nx>=W||ny>=H||!m[n]||blocked.has(n)||prev[n]!==-1)continue;prev[n]=cur;queue.push(n)}}
 if(prev[goal]===-1)return null;const out:Point[]=[];for(let n=goal;n!==start;n=prev[n])out.push({x:n%W*STEP+4,y:Math.floor(n/W)*STEP+4});out.reverse();out.push(to);return out;
}
