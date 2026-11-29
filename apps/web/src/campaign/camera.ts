/** Preserve the original initial angle while allowing a full orbit around the focused point. */
export function cameraOffset(distance:number,angle:number){const s=Math.sin(angle),c=Math.cos(angle);return {x:distance*(.25*c+.9*s),y:distance,z:distance*(.9*c-.25*s)}}
export function cameraPan(dx:number,dy:number,distance:number,viewportHeight:number,angle:number){const offset=cameraOffset(1,angle),length=Math.hypot(offset.x,offset.z),factor=distance/Math.max(1,viewportHeight)*1.5;return {x:-(dx*offset.z/length+dy*offset.x/length*1.8)*factor,z:-(-dx*offset.x/length+dy*offset.z/length*1.8)*factor}}
export function orbitStep(current:number,target:number,dt:number){const delta=Math.atan2(Math.sin(target-current),Math.cos(target-current));return current+delta*(1-Math.exp(-12*dt))}
