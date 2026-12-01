import * as THREE from 'three';
export const WELL_VISUAL_SCALE=.45;

/** Four separate sails rotate around the fixed tower's axle, never its architecture. */
export function windmillSails(radius:number){
 const rotor=new THREE.Group();rotor.name='windmill';
 const wood=new THREE.MeshStandardMaterial({color:'#775436',roughness:.9}),cloth=new THREE.MeshStandardMaterial({color:'#dfcfaa',roughness:1,side:THREE.DoubleSide}),iron=new THREE.MeshStandardMaterial({color:'#625444',metalness:.35,roughness:.65});
 const add=(parent:THREE.Group,w:number,h:number,d:number,x:number,y:number,z:number,material:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh)};
 for(let i=0;i<4;i++){
  const arm=new THREE.Group();arm.rotation.z=i*Math.PI/2;rotor.add(arm);add(arm,radius*.045,radius,radius*.045,0,radius*.5,0,wood);
  const width=radius*.24,length=radius*.66;add(arm,width,length,radius*.018,width*.47,radius*.64,.01,cloth);
  for(const x of [-.025,width])add(arm,radius*.025,length+.06,radius*.035,x,radius*.64,.025,wood);
  for(let rib=0;rib<6;rib++)add(arm,width+.04,radius*.022,radius*.035,width*.47,radius*.32+rib*radius*.13,.03,wood);
 }
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(radius*.09,radius*.09,radius*.16,12),iron);hub.rotation.x=Math.PI/2;rotor.add(hub);return rotor;
}

/** Fit the body by height, then locate the protruding axle in its upper wall. */
export function articulatedWindmill(model:THREE.Group,width:number,depth:number){
 const original=new THREE.Box3().setFromObject(model),size=original.getSize(new THREE.Vector3()),center=original.getCenter(new THREE.Vector3()),height=Math.min(width,depth)*1.15;
 model.position.set(-center.x,-original.min.y,-center.z);const body=new THREE.Group();body.name='windmill-tower';body.add(model);body.scale.setScalar(height/Math.max(size.y,.01));
 const content=new THREE.Group();content.add(body);content.updateMatrixWorld(true);
 const points:THREE.Vector3[]=[],point=new THREE.Vector3();body.traverse(node=>{if(!(node instanceof THREE.Mesh))return;const positions=node.geometry.getAttribute('position');for(let i=0;i<positions.count;i++){point.fromBufferAttribute(positions,i).applyMatrix4(node.matrixWorld);if(point.y>height*.56&&point.y<height*.75)points.push(point.clone())}});
 points.sort((a,b)=>b.x*b.x+b.z*b.z-a.x*a.x-a.z*a.z);
 const hub=points.length?points.slice(0,Math.min(18,points.length)).reduce((sum,p)=>sum.add(p),new THREE.Vector3()).multiplyScalar(1/Math.min(18,points.length)):new THREE.Vector3(0,height*.66,size.z*body.scale.x/2);
 const direction=new THREE.Vector3(hub.x,0,hub.z).normalize();if(direction.lengthSq()===0)direction.z=1;
 const mount=new THREE.Group();mount.name='windmill-axle';mount.position.copy(hub).addScaledVector(direction,.06);mount.rotation.y=Math.atan2(direction.x,direction.z);mount.add(windmillSails(Math.min(width,depth)*.43));content.add(mount);
 content.userData={styled:true,modular:true,meshy:true,articulated:true};return content;
}
