import * as THREE from 'three';
import {lakeOutline,type Lake} from '../../../../packages/content/src/lakes.ts';
import type {Landscape} from './environment.ts';
import {seasonUniforms} from './materials.ts';
const RINGS=[0,.3,.55,.75,.9,1,1.08],BEARINGS=64;
interface Swan {body:THREE.Group;lake:Lake;level:number;offset:number;reach:number;pace:number}
function swan(){
 const group=new THREE.Group(),white=new THREE.MeshStandardMaterial({color:'#f4f1e8',roughness:.9,flatShading:true}),bill=new THREE.MeshStandardMaterial({color:'#d98a3c',roughness:.8});
 const body=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),white);body.scale.set(.12,.085,.2);body.position.y=.05;
 const tail=new THREE.Mesh(new THREE.ConeGeometry(.07,.16,5),white);tail.rotation.x=-1.25;tail.position.set(0,.09,-.19);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.022,.03,.22,5),white);neck.position.set(0,.19,.15);neck.rotation.x=.25;
 const head=new THREE.Mesh(new THREE.IcosahedronGeometry(.04,0),white);head.position.set(0,.3,.19);
 const beak=new THREE.Mesh(new THREE.ConeGeometry(.018,.07,4),bill);beak.rotation.x=Math.PI/2;beak.position.set(0,.295,.245);
 group.add(body,tail,neck,head,beak);for(const part of group.children)(part as THREE.Mesh).castShadow=true;group.name='swan';return group;
}
/** Still freshwater: clear over the sandy shallows, deep blue in the middle, with slow ripples, sky glints and winter ice. */
export class LakeWaters {
 readonly group=new THREE.Group();private material:THREE.ShaderMaterial;private swans:Swan[]=[];
 constructor(landscape:Landscape,detailed=true){
  this.group.name='lakes';
  this.material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},seasonSnow:seasonUniforms.seasonSnow},vertexShader:`attribute float aShore;varying float vShore;varying vec3 vWorld;void main(){vShore=aShore;vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`
 uniform float time;uniform float seasonSnow;varying float vShore;varying vec3 vWorld;
 float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
 float ripple(vec2 p){return noise(p*.55+vec2(time*.11,-time*.07))*.6+noise(p*1.5+vec2(-time*.16,time*.12))*.3+noise(p*3.7+vec2(time*.2,time*.15))*.1;}
 void main(){
  float depth=max(0.,-vShore);vec2 p=vWorld.xz;
  float h=ripple(p),e=.4;vec2 slope=vec2(ripple(p+vec2(e,0.))-h,ripple(p+vec2(0.,e))-h)/e;
  vec3 normal=normalize(vec3(-slope.x*.5,1.,-slope.y*.5)),eye=normalize(cameraPosition-vWorld),sun=normalize(vec3(-.48,1.,.32));
  // The bed shows through the first steps from the beach; then the water closes over it.
  vec3 water=mix(vec3(.30,.66,.62),vec3(.08,.38,.52),smoothstep(.4,3.2,depth));water=mix(water,vec3(.035,.20,.36),smoothstep(3.,9.,depth));
  water*=.9+h*.22;
  float fresnel=.03+.5*pow(1.-max(0.,dot(normal,eye)),4.);
  vec3 color=mix(water,mix(vec3(.80,.76,.66),vec3(.42,.60,.76),smoothstep(0.,.9,reflect(-eye,normal).y)),fresnel);
  float specular=max(0.,dot(normal,normalize(sun+eye)));color+=(pow(specular,220.)*1.1+pow(specular,40.)*.08)*vec3(1.,.92,.72);
  // A thin lapping line where the water meets the sand.
  float lap=(1.-smoothstep(.55,.95+sin(time*.6+p.x*.4+p.y*.3)*.12,depth))*smoothstep(.35,.7,noise(p*2.4+vec2(time*.1,time*.08)));
  color=mix(color,vec3(.92,.95,.93),lap*.5);
  float alpha=mix(.42,.95,smoothstep(.45,3.4,depth));
  // In deep winter the lake freezes: pale ice with darker windswept patches.
  float ice=smoothstep(.45,.85,seasonSnow)*(.72+.28*noise(p*.35));
  color=mix(color,vec3(.74,.82,.87)*(.9+noise(p*1.3)*.14),ice);alpha=mix(alpha,.96,ice);
  gl_FragColor=vec4(color,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
  for(const lake of landscape.lakes){
   const level=landscape.waterLevel(lake),positions:number[]=[],shore:number[]=[],indices:number[]=[];
   for(const ring of RINGS)for(let i=0;i<BEARINGS;i++){const bearing=i/BEARINGS*Math.PI*2,edge=lakeOutline(lake,bearing),r=edge*ring;positions.push(Math.cos(bearing)*r,0,Math.sin(bearing)*r);shore.push((ring-1)*edge)}
   for(let ring=0;ring<RINGS.length-1;ring++)for(let i=0;i<BEARINGS;i++){const a=ring*BEARINGS+i,b=ring*BEARINGS+(i+1)%BEARINGS,c=a+BEARINGS,d=b+BEARINGS;indices.push(a,b,c,b,d,c)}
   const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('aShore',new THREE.Float32BufferAttribute(shore,1));geometry.setIndex(indices);geometry.computeBoundingSphere();
   const mesh=new THREE.Mesh(geometry,this.material);mesh.position.set(lake.x,level,lake.y);mesh.renderOrder=2;mesh.name=lake.id;mesh.userData.lake=lake.id;this.group.add(mesh);
   for(let i=0;i<(detailed?3:1);i++){const body=swan();this.group.add(body);this.swans.push({body,lake,level,offset:i*2.1+lake.phase,reach:.2+i*.11,pace:(i%2?-1:1)*(.045+i*.012)})}
  }
  this.update(0);
 }
 /** Swans drift along slow loops well inside the waterline. */
 update(time:number){
  this.material.uniforms.time.value=time;const frozen=seasonUniforms.seasonSnow.value>.6;
  for(const swan of this.swans){
   const angle=swan.offset+time*swan.pace,ahead=angle+Math.sign(swan.pace)*.02,at=(a:number)=>{const r=lakeOutline(swan.lake,a)*swan.reach*(1+.18*Math.sin(a*2+swan.offset));return [swan.lake.x+Math.cos(a)*r,swan.lake.y+Math.sin(a)*r]};
   const [x,z]=at(angle),[nx,nz]=at(ahead);swan.body.visible=!frozen;swan.body.position.set(x,swan.level-.01+Math.sin(time*1.3+swan.offset)*.008,z);swan.body.rotation.y=Math.atan2(nx-x,nz-z);
  }
 }
}
