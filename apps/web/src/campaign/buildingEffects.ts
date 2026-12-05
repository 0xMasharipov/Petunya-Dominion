// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import * as THREE from 'three';
/**
 * Fountain spray and chimney smoke. Every emitter shares one geometry and one material per effect and is animated wholly in the
 * vertex shader from a shared clock, so a town full of fountains and factories costs one draw call each and no per-frame work.
 */
const clock={value:0},pixels={value:900};
/** Buildings whose model has a fountain at its centre. */
export const FOUNTAIN_KINDS=new Set(['fountain','arcade_plaza']);
/** Workshops that burn fuel while they work. */
export const SMOKING_KINDS=new Set(['brick_kiln','iron_furnace','steelworks','copper_smelter','bakery','brewery','glassworks','toolmaker','arms_factory','machine_works','refinery','power_station','paper_mill']);
function seeds(count:number,start:number){
 const values=new Float32Array(count*3);let n=start;const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};for(let i=0;i<values.length;i++)values[i]=random();
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(values,3));return geometry;
}
const fragment=(colour:string)=>`
varying float vAlpha;varying float vAge;
void main(){
 float d=length(gl_PointCoord-.5);float alpha=vAlpha*smoothstep(.5,.1,d);if(alpha<.01)discard;
 gl_FragColor=vec4(${colour},alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
let spray:{geometry:THREE.BufferGeometry;material:THREE.ShaderMaterial}|null=null,smoke:{geometry:THREE.BufferGeometry;material:THREE.ShaderMaterial}|null=null;
function sprayParts(){
 if(spray)return spray;const geometry=seeds(110,48611);geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,-.3,0),1.6);
 // The emitter sits on the fountain's top. Its x and z scale are the basin radius and its y scale is the fall to the water.
 const material=new THREE.ShaderMaterial({uniforms:{time:clock,pixels},transparent:true,depthWrite:false,vertexShader:`
uniform float time;uniform float pixels;varying float vAlpha;varying float vAge;
void main(){
 vec3 seed=position;vec3 origin=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
 float t=fract(time*(.5+seed.x*.22)+seed.y+fract(origin.x*.37+origin.z*.73));
 float angle=seed.z*6.2832,reach=.08+seed.x*seed.x*.82;
 // Each drop leaves the spout, rises a little and falls into the basin on its own arc.
 vec3 p=vec3(cos(angle)*reach*t,(.55+seed.y*.5)*t*(1.-t)-t*t,sin(angle)*reach*t);
 vec4 view=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*view;
 float unit=length(modelMatrix[0].xyz);
 gl_PointSize=max(1.5,(.07+unit*.13)*(.7+seed.z*.6)*projectionMatrix[1][1]*pixels*.5/max(.1,-view.z));
 vAge=t;vAlpha=smoothstep(0.,.06,t)*smoothstep(1.,.86,t)*.85;
}`,fragmentShader:fragment('mix(vec3(.93,.98,1.),vec3(.62,.84,.93),vAge)')});
 return spray={geometry,material};
}
function smokeParts(){
 if(smoke)return smoke;const geometry=seeds(14,90533);geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(1,2,.5),4.5);
 // Offsets are applied in world space so that every chimney leans with the same wind however its building is turned.
 const material=new THREE.ShaderMaterial({uniforms:{time:clock,pixels},transparent:true,depthWrite:false,vertexShader:`
uniform float time;uniform float pixels;varying float vAlpha;varying float vAge;
void main(){
 vec3 seed=position;vec3 origin=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;float unit=length(modelMatrix[1].xyz);
 float t=fract(time*(.1+seed.x*.05)+seed.y+fract(origin.x*.37+origin.z*.73));
 vec3 p=vec3((seed.x-.5)*.3+t*t*1.5+sin(time*.6+seed.z*20.)*.12*t,t*3.4,(seed.z-.5)*.3+t*.6);
 vec4 view=viewMatrix*vec4(origin+p*unit,1.);gl_Position=projectionMatrix*view;
 gl_PointSize=max(2.,(.45+t*1.5)*unit*projectionMatrix[1][1]*pixels*.5/max(.1,-view.z));
 vAge=t;vAlpha=smoothstep(0.,.1,t)*(1.-t)*.55;
}`,fragmentShader:fragment('mix(vec3(.27,.26,.25),vec3(.74,.74,.75),vAge)')});
 return smoke={geometry,material};
}
/** Advances every fountain and chimney at once. pixelHeight is the drawing-buffer height, which sizes the points. */
export function updateBuildingEffects(time:number,pixelHeight:number){clock.value=time;pixels.value=pixelHeight}
function emitter(parts:{geometry:THREE.BufferGeometry;material:THREE.ShaderMaterial},name:string){const points=new THREE.Points(parts.geometry,parts.material);points.name=name;points.renderOrder=850;points.userData.sharedResource=true;points.raycast=()=>{};return points}
const named=(node:THREE.Object3D,stop:THREE.Object3D,pattern:RegExp)=>{for(let at:THREE.Object3D|null=node;at&&at!==stop;at=at.parent)if(pattern.test(at.name))return true;return false};
/** The highest point of the model, which on a workshop is the mouth of its chimney. Flags and turning machinery are ignored. */
function summit(visual:THREE.Object3D){
 const best=new THREE.Vector3(0,-Infinity,0),p=new THREE.Vector3();
 visual.traverse(node=>{
  if(!(node instanceof THREE.Mesh)||node instanceof THREE.InstancedMesh||!node.visible||named(node,visual,/flag|banner|windmill|waterwheel|pumpjack|fence/i))return;
  const positions=node.geometry.attributes.position;if(!positions)return;
  for(let i=0;i<positions.count;i++){p.fromBufferAttribute(positions,i).applyMatrix4(node.matrixWorld);if(p.y>best.y)best.copy(p)}
 });
 return Number.isFinite(best.y)?best:null;
}
/**
 * Adds spray to a finished fountain and smoke to a finished workshop. `group` is the placed building and `visual` the model inside
 * it. Smoke is returned in group.userData.smoke so the caller can show it only while the workshop is working.
 */
export function attachBuildingEffects(group:THREE.Object3D,visual:THREE.Object3D,kind:string){
 const fountain=FOUNTAIN_KINDS.has(kind),smoking=SMOKING_KINDS.has(kind);if(!fountain&&!smoking)return;
 group.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(visual);if(box.isEmpty())return;
 const inverse=group.matrixWorld.clone().invert(),size=box.getSize(new THREE.Vector3()),centre=box.getCenter(new THREE.Vector3());
 if(fountain){
  // A ray dropped on the middle finds the spout even where arcades or lamps stand taller around it.
  let top=box.max.y;try{const hit=new THREE.Raycaster(new THREE.Vector3(centre.x,box.max.y+5,centre.z),new THREE.Vector3(0,-1,0)).intersectObject(visual,true)[0];if(hit)top=hit.point.y}catch{/* The model's full height is a fair spout. */}
  const height=top-box.min.y;if(height<.15)return;
  const radius=Math.min(Math.min(size.x,size.z)*.3,height*.9),points=emitter(sprayParts(),'fountain-spray');
  points.position.set(centre.x,top,centre.z).applyMatrix4(inverse);points.scale.set(radius,height*.7,radius);group.add(points);group.userData.fountainSpray=points;
 }
 if(smoking){
  const mouth=summit(visual);if(!mouth)return;
  const points=emitter(smokeParts(),'chimney-smoke');points.position.copy(mouth).applyMatrix4(inverse);points.scale.setScalar(THREE.MathUtils.clamp(size.y*.16,.35,1.1));group.add(points);group.userData.smoke=points;
 }
}
