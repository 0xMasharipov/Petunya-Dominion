import * as THREE from 'three';
import {SHIP_APPEARANCES} from './ships.ts';

/** Authoritative unit movement owns X/Z; keep imported walking clips in place. */
export function inPlaceClip(source:THREE.AnimationClip){
 const clip=source.clone();for(const track of clip.tracks)if(/(?:^|\/)(?:Root|root|Hips|hips|Armature|mixamorigHips|pelvis)\.position$/.test(track.name)&&track.getValueSize()===3){const x=track.values[0],z=track.values[2];for(let i=0;i<track.values.length;i+=3){track.values[i]=x;track.values[i+2]=z}}return clip;
}
export function fitGeneratedUnit(model:THREE.Group,kind:string){
 // Attached skins update their inverse bind transform during updateMatrixWorld.
 // Box3's updateWorldMatrix alone leaves imported centimeter rigs 100x too small.
 model.updateMatrixWorld(true);model.traverse(node=>{if(node instanceof THREE.SkinnedMesh)node.computeBoundingBox()});
 let bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());const ship=SHIP_APPEARANCES[kind],artillery=['field_guns','siege_battery','armored_howitzer'].includes(kind);
 if((ship||kind==='caravan'||artillery)&&size.x>size.z){model.rotation.y+=Math.PI/2;bounds=new THREE.Box3().setFromObject(model);size=bounds.getSize(new THREE.Vector3())}
 const center=bounds.getCenter(new THREE.Vector3());model.position.set(-center.x,-bounds.min.y,-center.z);const group=new THREE.Group();group.add(model);
 let scale=1;
 if(ship)scale=Math.min(ship.width*1.8/Math.max(.01,size.x),ship.length/Math.max(.01,size.z));
 else if(kind==='caravan')scale=Math.min(3/Math.max(.01,size.x),6/Math.max(.01,size.z));
 else if(artillery)scale=Math.min(1.8/Math.max(.01,size.x),2.8/Math.max(.01,size.z));
 else scale=(['dragoons','mounted_guard'].includes(kind)?2.6:1.6)/Math.max(.01,size.y);
 group.scale.setScalar(scale);if(ship)group.position.y=-.55;group.name='meshy-unit';return group;
}
