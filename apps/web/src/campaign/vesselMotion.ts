// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import type {Point} from '../../../../packages/content/src/maps.ts';
export interface VesselPose extends Point {yaw:number;vx:number;vy:number}
/** A critically damped follower keeps velocity continuous between network snapshots. */
export function advanceVessel(pose:VesselPose,target:Point,seconds:number,running=true){
 if(!running||seconds<=0)return pose;
 const dx=target.x-pose.x,dy=target.y-pose.y;
 if(Math.hypot(dx,dy)>48){pose.x=target.x;pose.y=target.y;pose.vx=pose.vy=0;return pose}
 const dt=Math.min(.5,seconds),omega=9,decay=Math.exp(-omega*dt);
 for(const [axis,velocity]of [['x','vx'],['y','vy']] as const){const offset=pose[axis]-target[axis],step=(pose[velocity]+omega*offset)*dt;pose[velocity]=(pose[velocity]-omega*step)*decay;pose[axis]=target[axis]+(offset+step)*decay}
 if(Math.hypot(dx,dy)>.03){const desired=Math.atan2(dx,dy),delta=Math.atan2(Math.sin(desired-pose.yaw),Math.cos(desired-pose.yaw)),turn=delta*(1-Math.exp(-4*dt));pose.yaw+=Math.max(-Math.PI*.7*dt,Math.min(Math.PI*.7*dt,turn))}
 return pose;
}
