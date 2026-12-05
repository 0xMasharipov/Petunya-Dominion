import * as THREE from 'three';
import {shoreFacing,type MapId} from '../../../../packages/content/src/maps.ts';
import {buildingTransform} from '../../../../packages/simulation/src/planning.ts';
/** The blue awning and the villa's little boats are on the supplied models' +Z side. */
/** The harbour yard is drawn this much larger than its plot so that it holds its own beside piers and ships. Placement rules are unchanged. */
export const HARBOR_YARD_OVERFLOW=1.35;
export function fitImportedWaterfront(model:THREE.Group,map:MapId,b:{kind:string;x:number;y:number;orientation:number}){
 const transform=buildingTransform(b),facing=shoreFacing(map,b.x,b.y,transform.width,transform.depth,9);
 const yaw=facing?Math.atan2(facing.x,facing.y):transform.rotationY;
 // A composed harbour yard is measured before it is turned to the shore. Measured afterwards, its diagonal would count as its width and the yard would shrink to about half of its plot.
 const yard=model.userData.dominionModel==='working-harbor';model.rotation.y=0;model.updateMatrixWorld(true);const own=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
 model.rotation.y=yaw;model.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 model.position.set(-center.x,-bounds.min.y,-center.z);
 const fitted=new THREE.Group();fitted.add(model);const long=Math.max(transform.width,transform.depth)*.94,short=Math.min(transform.width,transform.depth)*.94;
 fitted.scale.setScalar(yard?HARBOR_YARD_OVERFLOW*Math.min(long/Math.max(.01,own.x,own.z),short/Math.max(.01,Math.min(own.x,own.z)),(model.userData.maxHeight??Infinity)/Math.max(.01,own.y)):Math.min(transform.width*.94/Math.max(.01,size.x),transform.depth*.94/Math.max(.01,size.z),(model.userData.maxHeight??Infinity)/Math.max(.01,size.y)));
 // The building root still owns its saved placement rotation; undo it for this shoreline-facing visual.
 const visual=new THREE.Group();visual.rotation.y=-transform.rotationY;visual.add(fitted);visual.userData.styled=true;visual.userData.meshy=true;visual.userData.modular=true;visual.userData.seawardYaw=yaw;visual.name='imported-waterfront';return visual;
}
/** The supplied "Harbor Lantern" asset is a rowboat; fit its long axis to a jetty. */
export function fitImportedFishingBoat(model:THREE.Group){
 let bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());if(size.x>size.z){model.rotation.y+=Math.PI/2;bounds=new THREE.Box3().setFromObject(model);size=bounds.getSize(new THREE.Vector3())}
 const center=bounds.getCenter(new THREE.Vector3());model.position.set(-center.x,-bounds.min.y,-center.z);const boat=new THREE.Group();boat.name='imported-moored-boat';boat.add(model);boat.scale.setScalar(Math.min(1.25/Math.max(.01,size.x),3.6/Math.max(.01,size.z)));boat.userData.importedMeshy=true;return boat;
}
