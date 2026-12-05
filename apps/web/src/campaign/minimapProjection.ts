import {mapWidth,mapHeight,CLASSIC_MAP_WIDTH,CLASSIC_MAP_HEIGHT,type MapId,type Point} from '../../../../packages/content/src/maps.ts';
/** Inscribe the complete world rectangle within the circle, preserving its geographic aspect. */
export function minimapBounds(circular=true){return circular?{x:28,y:53,width:200,height:150}:{x:0,y:0,width:256,height:192}}
/** Every chart has the same proportions, so one frame serves them all; `map` gives the extent, and the classic extent is assumed without it. */
export function minimapPoint(point:Point,circular=true,map?:MapId){const b=minimapBounds(circular),MAP_WIDTH=map?mapWidth(map):CLASSIC_MAP_WIDTH,MAP_HEIGHT=map?mapHeight(map):CLASSIC_MAP_HEIGHT;return {x:b.x+point.x/MAP_WIDTH*b.width,y:b.y+point.y/MAP_HEIGHT*b.height}}
export function minimapWorld(point:Point,circular=true,map?:MapId):Point|null{const b=minimapBounds(circular),MAP_WIDTH=map?mapWidth(map):CLASSIC_MAP_WIDTH,MAP_HEIGHT=map?mapHeight(map):CLASSIC_MAP_HEIGHT;if(point.x<b.x||point.y<b.y||point.x>b.x+b.width||point.y>b.y+b.height)return null;return {x:(point.x-b.x)/b.width*MAP_WIDTH,y:(point.y-b.y)/b.height*MAP_HEIGHT}}
