import {cameraPan} from './camera.ts';
export interface TouchPoint{x:number;y:number}
export function touchMetrics(points:TouchPoint[]){
 const [a,b]=points;if(!a||!b)return null;
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),angle:Math.atan2(b.y-a.y,b.x-a.x)};
}
export type TouchMetrics=NonNullable<ReturnType<typeof touchMetrics>>;
export function zoomDistance(distance:number,factor:number){return Math.max(25,Math.min(850,distance*factor))}
export function touchCamera(start:TouchMetrics,current:TouchMetrics,distance:number,angle:number,height:number){
 const turn=Math.atan2(Math.sin(current.angle-start.angle),Math.cos(current.angle-start.angle));
 return {distance:zoomDistance(distance,start.distance/current.distance),angle:angle-turn,pan:cameraPan(current.x-start.x,current.y-start.y,distance,height,angle)};
}
