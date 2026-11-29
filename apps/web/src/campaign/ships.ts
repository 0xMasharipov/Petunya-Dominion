import * as THREE from 'three';
import {Assembly} from './kit.ts';
import {animatedFlag,flagWind} from './heraldry.ts';
import {defaultHeraldry,type Heraldry} from '../../../../packages/content/src/heraldry.ts';
export interface ShipAppearance{length:number;width:number;masts:number;rig:'gaff'|'square'|'barge'|'steam'|'armored';guns:number;cargo:boolean;funnels:number}
export const SHIP_APPEARANCES:Record<string,ShipAppearance>={
 merchant_schooner:{length:8.6,width:2.7,masts:2,rig:'gaff',guns:0,cargo:true,funnels:0},
 merchant_clipper:{length:11,width:2.8,masts:3,rig:'square',guns:0,cargo:true,funnels:0},
 transport_barge:{length:8.5,width:4,masts:1,rig:'barge',guns:0,cargo:true,funnels:0},
 patrol_cutter:{length:6.8,width:2.25,masts:1,rig:'gaff',guns:2,cargo:false,funnels:0},
 frigate:{length:12.6,width:3.65,masts:3,rig:'square',guns:12,cargo:false,funnels:0},
 steam_freighter:{length:13,width:3.8,masts:0,rig:'steam',guns:0,cargo:true,funnels:2},
 ironclad:{length:11,width:4.1,masts:0,rig:'armored',guns:4,cargo:false,funnels:1},
 fast_clipper:{length:13.5,width:2.65,masts:3,rig:'square',guns:0,cargo:true,funnels:0}
};
function hullGeometry(length:number,width:number,barge:boolean){
 const vertices:number[]=[],indices:number[]=[],stations=18,sections=10;
 for(let row=0;row<=stations;row++){
  const t=row/stations,z=(t-.5)*length,full=barge?.35+.65*Math.pow(Math.sin(Math.PI*t),.24):Math.pow(Math.sin(Math.PI*t),.54)*(t<.5?.95:1.02);
  for(let segment=0;segment<=sections;segment++){const angle=segment/sections*Math.PI,x=Math.cos(angle)*width*.5*full,y=.98-Math.sin(angle)*(barge?.85:1.36)+Math.pow(Math.abs(t-.5)*2,5)*.3;vertices.push(x,y,z)}
 }
 for(let r=0;r<stations;r++)for(let s=0;s<sections;s++){const a=r*(sections+1)+s,b=a+sections+1;indices.push(a,b,a+1,b,b+1,a+1)}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}
function lineGeometry(points:number[]){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));return geometry}
/** Distinct rigs and hulls for every playable vessel; no ship asset exists in the supplied packs. */
export function merchantShip(color:string,kind:string,flag:Heraldry=defaultHeraldry(color)){
 const spec=SHIP_APPEARANCES[kind]??SHIP_APPEARANCES.merchant_schooner,{length:l,width:w,masts,rig}=spec,a=new Assembly(),group=a.group,steam=rig==='steam'||rig==='armored',armored=rig==='armored',wood='#77563d',dark='#403b31',deck='#c3a878',metal='#424b50',rope:number[]=[],sails:number[]=[];
 a.geometry(hullGeometry(l,w,rig==='barge'),steam?metal:wood);
 const outline=new THREE.Shape();outline.moveTo(0,-l/2);outline.bezierCurveTo(w*.62,-l*.34,w*.62,l*.25,0,l/2);outline.bezierCurveTo(-w*.62,l*.25,-w*.62,-l*.34,0,-l/2);
 const surface=new THREE.ShapeGeometry(outline,24);surface.rotateX(-Math.PI/2);surface.translate(0,1.0,0);a.geometry(surface,deck);
 // Curved waterline bands, wooden strakes, sheer rails and evenly spaced deck planks.
 for(const side of [-1,1])for(let i=1;i<18;i++){
  const t=i/18,z=(t-.5)*l,full=Math.pow(Math.sin(Math.PI*t),.54),next=(i+1)/18,nz=(next-.5)*l,rx=side*w*.5*full,nx=side*w*.5*Math.pow(Math.sin(Math.PI*next),.54);
  const rail=new THREE.CylinderGeometry(.035,.035,Math.hypot(nx-rx,nz-z),5);rail.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(nx-rx,0,nz-z).normalize()));rail.translate((rx+nx)/2,1.27,(z+nz)/2);a.geometry(rail,armored?metal:color);
  if(i%2===0)a.box(rx,1.0,z,.055,.3,.055,dark);
  for(const yy of [.14,.5]){const band=rail.clone();band.translate(0,yy-1.27,0);a.geometry(band,armored?'#8a8f88':'#c5a45c')}
 }
 for(let i=1;i<28;i++){const t=i/28,z=(t-.5)*l,width=w*.86*Math.pow(Math.sin(Math.PI*t),.54);a.box(0,1.015,z,width,.022,.028,'#9f8158')}
 const segment=(x1:number,y1:number,z1:number,x2:number,y2:number,z2:number)=>rope.push(x1,y1,z1,x2,y2,z2);
 const sail=(corners:[number,number,number][],belly=.3)=>{
  // Triangulate a curved cloth grid, leaving its silhouette distinct for fore-and-aft and square rigs.
  if(corners.length===3){const [aa,bb,cc]=corners;sails.push(...aa,...bb,...cc);return}
  const [aa,bb,cc,dd]=corners,res=6,point=(u:number,v:number)=>{const x=(aa[0]*(1-u)+bb[0]*u)*(1-v)+(dd[0]*(1-u)+cc[0]*u)*v,y=(aa[1]*(1-u)+bb[1]*u)*(1-v)+(dd[1]*(1-u)+cc[1]*u)*v,z=(aa[2]*(1-u)+bb[2]*u)*(1-v)+(dd[2]*(1-u)+cc[2]*u)*v+Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*belly;return [x,y,z]};
  for(let y=0;y<res;y++)for(let x=0;x<res;x++){const p=point(x/res,y/res),q=point((x+1)/res,y/res),r=point((x+1)/res,(y+1)/res),s=point(x/res,(y+1)/res);sails.push(...p,...q,...s,...q,...r,...s)}
 };
 if(steam){
  a.box(0,1.08,-l*.14,w*.59,armored?.8:1.2,l*.4,armored?'#67716d':'#d9c9a6');a.piece('cone',0,armored?1.88:2.28,-l*.14,w*.7,.42,l*.43,armored?metal:color);
  a.box(0,2.24,-l*.25,w*.52,.16,1.45,deck);for(const side of [-1,1])for(let i=0;i<3;i++)a.box(side*w*.301,1.52,-l*.28+i*.46,.025,.32,.28,'#94b8b5');
  for(let i=0;i<spec.funnels;i++){const z=(i-(spec.funnels-1)/2)*1.25;a.piece('cylinder',0,2.0,z,.58,2.05,.58,armored?metal:'#a96042');a.piece('cylinder',0,3.85,z,.64,.18,.64,dark);
   const smoke=new THREE.Group();smoke.name='funnel-smoke';smoke.position.set(0,4.1,z);for(let puff=0;puff<4;puff++){const mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(.3,1),new THREE.MeshStandardMaterial({color:'#919b99',transparent:true,opacity:.2,depthWrite:false}));mesh.position.set(0,puff*.42,-puff*.2);mesh.userData.phase=puff*.25;smoke.add(mesh)}group.add(smoke);
  }
  if(armored)for(const z of [-l*.29,l*.29]){a.piece('cylinder',0,1.03,z,1.25,.5,1.25,'#5d686b');a.box(0,1.45,z+.6,.2,.2,1.5,metal)}
  else{for(const z of [-l*.32,l*.29]){a.box(0,1.05,z,w*.65,.25,l*.18,dark);a.box(0,1.31,z,w*.61,.07,l*.17,deck)}a.box(-w*.32,1.3,l*.17,.1,2.8,.1,dark);segment(-w*.32,3.9,l*.17,w*.25,3.6,l*.34)}
 }else{
  a.box(0,1.05,-l*.29,w*.55,.67,l*.15,dark);a.box(0,1.72,-l*.29,w*.62,.10,l*.17,color);
  for(let i=0;i<masts;i++){
   const z=(i-(masts-1)/2)*l*.25,height=kind==='fast_clipper'?9.2:kind==='frigate'?8.4:rig==='barge'?4.3:rig==='gaff'?6.9:8.0,mastY=1.1;
   a.piece('cylinder',0,mastY,z,.1,height,.1,dark);
   if(rig==='square'){
    for(let tier=0;tier<3;tier++){const yy=height*(.28+tier*.23)+1.1,sw=w*(1.18-tier*.22),sh=height*.19;a.box(0,yy+sh,z,sw+.18,.06,.06,dark);sail([[-sw/2,yy+sh,z],[sw/2,yy+sh,z],[sw*.43,yy,z+.08],[-sw*.43,yy,z+.08]],.36);for(const side of [-1,1])segment(side*sw/2,yy+sh,z,side*w*.43,1.1,z-.3)}
   }else{
    const reach=rig==='barge'?l*.23:l*.3;a.box(0,height*.31+1.1,z+reach/2,.07,.07,reach,dark);segment(0,height*.88+1.1,z,0,height*.74+1.1,z+reach);sail([[0,height*.86+1.1,z],[0,height*.72+1.1,z+reach],[0,height*.31+1.1,z+reach],[0,height*.31+1.1,z]],.2);
   }
   for(const side of [-1,1]){segment(0,height+1.1,z,side*w*.44,1.12,z-.75);segment(0,height+1.1,z,side*w*.42,1.12,z+.75)}
   a.piece('sphere',0,height+1.1,z,.16,.16,.16,'#c5a45c');
  }
  // A bowsprit and triangular staysails make the clippers readable from above.
  const bow=l*.48;a.box(0,1.2,bow,.07,.07,l*.27,dark);segment(0,1.2,l*.61,0,6.1,l*.16);if(rig!=='barge')sail([[0,1.35,l*.61],[0,5.8,l*.17],[0,1.4,l*.2]],.0);
 }
 if(spec.guns)for(const side of [-1,1])for(let i=0;i<spec.guns/2;i++){const z=(i-(spec.guns/2-1)/2)*Math.min(1.25,l*.09);a.box(side*w*.45,.73,z,.04,.3,.36,dark);a.box(side*w*.42,.96,z,.5,.15,.35,deck);a.piece('cylinder',side*w*.43,1.18,z,.12,.7,.12,metal,0,0,-side*Math.PI/2)}
 if(spec.cargo){for(const z of rig==='barge'?[-1.6,-.5,.6,1.7]:[-l*.08,l*.11])for(const side of [-1,1]){const x=side*w*.22;a.box(x,1.08,z,.58,.47,.55,'#a9895c');a.box(x,1.43,z,.6,.05,.58,wood)}}
 for(const side of [-1,1]){a.box(side*w*.3,1.2,-l*.36,.34,.13,.13,metal);a.piece('cylinder',side*w*.3,.72,l*.36,.1,.62,.1,metal,Math.PI/4)}
 a.finish();
 if(sails.length){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(sails,3));geometry.computeVertexNormals();const material=new THREE.MeshStandardMaterial({color:'#e9ddbc',roughness:.91,side:THREE.DoubleSide});material.onBeforeCompile=shader=>{shader.uniforms.sailTime=flagWind;shader.vertexShader='uniform float sailTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(position.y*1.4+position.z*.7-sailTime*1.3)*.055*smoothstep(1.4,3.,position.y);')};material.customProgramCacheKey=()=>kind+'-sail-billow';const cloth=new THREE.Mesh(geometry,material);cloth.castShadow=true;cloth.name='sails';group.add(cloth)}
 if(rope.length)group.add(new THREE.LineSegments(lineGeometry(rope),new THREE.LineBasicMaterial({color:'#9c9077',transparent:true,opacity:.8})));
 if(typeof document!=='undefined'){const standard=animatedFlag(flag,steam?2.2:1.5);standard.position.set(0,steam?2.3:6.6,-l*.3);group.add(standard)}
 const wake=new THREE.Mesh(new THREE.PlaneGeometry(w*2.3,l*1.7),new THREE.ShaderMaterial({uniforms:{time:flagWind},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float time;varying vec2 vUv;void main(){float along=1.-vUv.y;float edge=abs(abs(vUv.x-.5)-(.09+along*.34));float rim=exp(-edge*edge*1800.);float ripple=.65+.35*sin(vUv.y*90.-time*5.);float trail=exp(-pow((vUv.x-.5)*5.,2.))*.16;float alpha=(rim*ripple*.28+trail)*smoothstep(0.,.12,vUv.y)*(1.-vUv.y);gl_FragColor=vec4(.78,.87,.83,alpha);}`,transparent:true,depthWrite:false}));wake.rotation.x=-Math.PI/2;wake.position.set(0,.025,-l*.78);wake.name='wake';wake.visible=false;group.add(wake);
 group.userData={shipKind:kind,hullLength:l,masts,rig,gunCount:spec.guns,cargo:spec.cargo,funnels:spec.funnels,visualRevision:'dominion-fleet-r3'};return group;
}
