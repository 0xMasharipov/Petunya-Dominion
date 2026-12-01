import * as THREE from 'three';
/** Diagonal pairs step together, as in a walking quadruped. */
const LEGS=[['Front','L',0],['Back','R',.04],['Front','R',.5],['Back','L',.54]] as const;
const SWING=.5,KNEE=.62;
export interface Gait {clip:THREE.AnimationClip;/** Ground covered by one cycle, in the units of the model. */stride:number}
/**
 * The supplied animal files only move their hoof targets: the constraint that made the legs follow them was not exported,
 * so their walk slides on rigid legs, and three of the five species have no walk at all.
 * This bakes a real one from the rig: thighs swing from the hip, the shank folds while a leg travels forward,
 * and each hoof is kept on the end of its own leg.
 */
export function walkCycle(model:THREE.Object3D,frames=20,duration=1):Gait|null{
 model.updateMatrixWorld(true);
 const find=(name:string)=>model.getObjectByName(name)??null;
 const legs=LEGS.map(([end,side,phase])=>({upper:find(`${end}UpLeg${side}`),lower:find(`${end}LowLeg${side}`),tip:find(`${end}LowLeg${side}_end`),foot:find(`${end}Foot${side}`),phase}));
 if(legs.some(leg=>!leg.upper?.parent||!leg.lower||!leg.tip||!leg.foot?.parent))return null;
 const world=(node:THREE.Object3D)=>node.getWorldPosition(new THREE.Vector3()),turn=(node:THREE.Object3D)=>node.getWorldQuaternion(new THREE.Quaternion());
 const middle=(a:THREE.Object3D,b:THREE.Object3D)=>world(a).add(world(b)).multiplyScalar(.5);
 const forward=middle(legs[0].foot!,legs[2].foot!).sub(middle(legs[1].foot!,legs[3].foot!)).setY(0);if(forward.lengthSq()<1e-8)return null;forward.normalize();
 // A positive turn about this axis carries a hanging leg forward.
 const axis=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0)).normalize();
 const body=find('Body'),neck=find('Neck'),moved=[...legs.flatMap(leg=>[leg.upper!,leg.lower!,leg.foot!]),...(body?[body]:[]),...(neck?[neck]:[])];
 const rest=new Map(moved.map(node=>[node,{position:node.position.clone(),quaternion:node.quaternion.clone()}]));
 const about=(node:THREE.Object3D,angle:number)=>{
  // A turn about a world axis, expressed in the frame of the bone's parent.
  const parent=turn(node.parent!),local=parent.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(axis,angle)).multiply(parent);
  node.quaternion.copy(local.multiply(rest.get(node)!.quaternion));
 };
 const reach=legs.map(leg=>({tip:world(leg.tip!),foot:world(leg.foot!),length:world(leg.upper!).distanceTo(world(leg.tip!))}));
 const bodyRest=body&&world(body),lift=reach[0].length*.018;
 const times:number[]=[],values=new Map<THREE.Object3D,{position:number[];quaternion:number[]}>(moved.map(node=>[node,{position:[],quaternion:[]}]));
 for(let frame=0;frame<=frames;frame++){
  const t=frame/frames;times.push(t*duration);
  for(const [node,pose]of rest){node.position.copy(pose.position);node.quaternion.copy(pose.quaternion)}
  // The trunk rises twice per cycle, once over each diagonal pair, and the neck nods against it.
  if(body&&bodyRest){body.position.copy(body.parent!.worldToLocal(bodyRest.clone().setY(bodyRest.y+Math.cos(t*Math.PI*4)*lift)))}
  if(neck){model.updateMatrixWorld(true);about(neck,Math.sin(t*Math.PI*4)*.035)}
  model.updateMatrixWorld(true);
  for(const [index,leg]of legs.entries()){
   const phase=(t+leg.phase)*Math.PI*2,swinging=Math.max(0,Math.cos(phase));
   about(leg.upper!,Math.sin(phase)*SWING+swinging*.12);leg.upper!.updateMatrixWorld(true);
   about(leg.lower!,-swinging*KNEE);leg.upper!.updateMatrixWorld(true);
   const travelled=world(leg.tip!).sub(reach[index].tip);leg.foot!.position.copy(leg.foot!.parent!.worldToLocal(reach[index].foot.clone().add(travelled)));
  }
  for(const node of moved){const entry=values.get(node)!;entry.position.push(...node.position.toArray());entry.quaternion.push(...node.quaternion.toArray())}
 }
 for(const [node,pose]of rest){node.position.copy(pose.position);node.quaternion.copy(pose.quaternion)}model.updateMatrixWorld(true);
 const tracks:THREE.KeyframeTrack[]=[];
 for(const leg of legs){tracks.push(new THREE.QuaternionKeyframeTrack(leg.upper!.name+'.quaternion',times,values.get(leg.upper!)!.quaternion),new THREE.QuaternionKeyframeTrack(leg.lower!.name+'.quaternion',times,values.get(leg.lower!)!.quaternion),new THREE.VectorKeyframeTrack(leg.foot!.name+'.position',times,values.get(leg.foot!)!.position))}
 if(body)tracks.push(new THREE.VectorKeyframeTrack(body.name+'.position',times,values.get(body)!.position));
 if(neck)tracks.push(new THREE.QuaternionKeyframeTrack(neck.name+'.quaternion',times,values.get(neck)!.quaternion));
 // A planted hoof travels from full reach forward to full reach back in half a cycle.
 const stride=reach.reduce((sum,leg)=>sum+leg.length,0)/reach.length*Math.sin(SWING)*2*2;
 return {clip:new THREE.AnimationClip('Walk',duration,tracks),stride};
}
