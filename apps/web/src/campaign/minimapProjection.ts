import {MAP_WIDTH,MAP_HEIGHT,type Point} from '../../../../packages/content/src/maps.ts';
/** Inscribe the complete world rectangle within the circle, preserving its geographic aspect. */
export function minimapBounds(circular=true){return circular?{x:28,y:53,width:200,height:150}:{x:0,y:0,width:256,height:192}}
export function minimapPoint(point:Point,circular=true){const b=minimapBounds(circular);return {x:b.x+point.x/MAP_WIDTH*b.width,y:b.y+point.y/MAP_HEIGHT*b.height}}
export function minimapWorld(point:Point,circular=true):Point|null{const b=minimapBounds(circular);if(point.x<b.x||point.y<b.y||point.x>b.x+b.width||point.y>b.y+b.height)return null;return {x:(point.x-b.x)/b.width*MAP_WIDTH,y:(point.y-b.y)/b.height*MAP_HEIGHT}}
