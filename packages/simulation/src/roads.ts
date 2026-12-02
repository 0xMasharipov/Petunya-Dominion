import type {Point} from '../../content/src/maps.ts';
export const ROAD_KINDS=['dirt_road','paved_road','cobblestone_road','concrete_road','railway','bridge'];
export const isRoad=(kind:string)=>ROAD_KINDS.includes(kind);
/** A connected, orthogonal stroke; each preview tile is exactly one server tile. */
export function roadLine(from:Point,to:Point,limit=192):Point[]{
 const p={x:Math.floor(from.x),y:Math.floor(from.y)},end={x:Math.floor(to.x),y:Math.floor(to.y)},points=[{...p}];
 const axes:('x'|'y')[]=Math.abs(end.x-p.x)>=Math.abs(end.y-p.y)?['x','y']:['y','x'];
 for(const axis of axes)while(p[axis]!==end[axis]&&points.length<limit){p[axis]+=Math.sign(end[axis]-p[axis]);points.push({...p})}
 return points;
}
export function connectedStroke(points:Point[]){return points.length>0&&points.length<=192&&new Set(points.map(p=>p.x+','+p.y)).size===points.length&&points.every((p,i)=>i===0||Math.abs(p.x-points[i-1].x)+Math.abs(p.y-points[i-1].y)===1)}
