import * as THREE from 'three';
import {dominionBazaarStalls} from './dominionAssets.ts';
const AWNINGS=['#b5533c','#d9b25a','#4f7f8c','#8a5a8c','#c9703c','#5d8a5a'];
/** Striped canvas on four poles: the cloth sags in the middle and its stripes are painted per vertex, so every awning shares one material. */
function awning(width:number,depth:number,height:number,color:string,cloth:THREE.Material,wood:THREE.Material){
 const group=new THREE.Group();group.name='bazaar-awning';const geometry=new THREE.PlaneGeometry(width,depth,8,3);geometry.rotateX(-Math.PI/2);
 const position=geometry.attributes.position,colors=new Float32Array(position.count*3),main=new THREE.Color(color),pale=new THREE.Color('#efe3c6');
 for(let i=0;i<position.count;i++){const x=position.getX(i)/width,z=position.getZ(i)/depth;position.setY(i,-.09*(1-4*x*x)*(1-4*z*z)-z*.12);const tone=Math.floor((x+.5)*7.99)%2?pale:main;colors.set([tone.r,tone.g,tone.b],i*3)}
 geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));geometry.computeVertexNormals();
 const canvas=new THREE.Mesh(geometry,cloth);canvas.position.y=height;canvas.castShadow=true;canvas.name='bazaar-cloth';group.add(canvas);
 for(const sx of [-1,1])for(const sz of [-1,1]){const h=height-sz*.06,pole=new THREE.Mesh(new THREE.CylinderGeometry(.018,.022,h,5),wood);pole.position.set(sx*width*.48,h/2,sz*depth*.48);pole.castShadow=true;group.add(pole)}
 return group;
}
/** Sacks, baskets of produce, jars, crates and barrels are instanced: a whole market of goods costs four draw calls. */
function goods(places:[number,number,number][],random:()=>number){
 const group=new THREE.Group();group.name='bazaar-goods';const pose=new THREE.Object3D(),tone=new THREE.Color();
 const kinds=[
  {geometry:new THREE.CylinderGeometry(.075,.06,.07,10),colors:['#c9a15c','#b98a4a','#d1b06c'],y:.035},
  {geometry:new THREE.SphereGeometry(.07,8,5,0,Math.PI*2,0,Math.PI/2),colors:['#c8452e','#e0a52c','#7d9a3a','#8c3f6e','#d97a2b','#e6d08a'],y:.07},
  {geometry:new THREE.BoxGeometry(.15,.11,.12),colors:['#8a6a48','#77583c','#9a7a55'],y:.055},
  {geometry:new THREE.CylinderGeometry(.065,.058,.17,10),colors:['#6e5238','#7c5d3f','#b0623f','#a8754d'],y:.085},
 ];
 const meshes=kinds.map(kind=>{const mesh=new THREE.InstancedMesh(kind.geometry,new THREE.MeshStandardMaterial({roughness:.95}),places.length*4);mesh.castShadow=mesh.receiveShadow=true;mesh.count=0;group.add(mesh);return mesh});
 const put=(k:number,x:number,z:number,scale=1,lift=0,pick=Math.floor(random()*kinds[k].colors.length))=>{const mesh=meshes[k];if(mesh.count>=places.length*4)return;pose.position.set(x,kinds[k].y*scale+lift,z);pose.rotation.set(0,random()*Math.PI,0);pose.scale.setScalar(scale);pose.updateMatrix();mesh.setMatrixAt(mesh.count,pose.matrix);mesh.setColorAt(mesh.count++,tone.set(kinds[k].colors[pick]))};
 for(const [x,z,spread]of places){
  // A row of baskets heaped with one kind of produce each, backed by crates, sacks and jars.
  const count=3+Math.floor(random()*3);
  for(let i=0;i<count;i++){const bx=x+(i-(count-1)/2)*.19,bz=z+(random()-.5)*.08,pick=Math.floor(random()*6);put(0,bx,bz);put(1,bx,bz,.92,.045,pick)}
  put(2,x-spread,z+.2*(random()-.5));if(random()>.4)put(2,x-spread+.02,z+.03,.8,.11);put(3,x+spread,z+.16*(random()-.5),.9+random()*.3);if(random()>.5)put(3,x+spread+.17,z+.1,.8);
 }
 for(const mesh of meshes){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
 return group;
}
/** Woven rugs laid out for sale, each a small painted cloth. */
function rug(width:number,depth:number,colors:[string,string,string]){
 const geometry=new THREE.PlaneGeometry(width,depth,6,4);geometry.rotateX(-Math.PI/2);const position=geometry.attributes.position,paint=new Float32Array(position.count*3),tones=colors.map(c=>new THREE.Color(c));
 for(let i=0;i<position.count;i++){const x=Math.abs(position.getX(i)/width)*2,z=Math.abs(position.getZ(i)/depth)*2,edge=Math.max(x,z),tone=edge>.85?tones[0]:edge>.5?tones[1]:(Math.round(x*3)+Math.round(z*2))%2?tones[2]:tones[0];paint.set([tone.r,tone.g,tone.b],i*3)}
 geometry.setAttribute('color',new THREE.BufferAttribute(paint,3));return geometry;
}
/** Five independent stalls face a clear central aisle. Awnings, heaped goods, rugs, lantern lines and a cook fire fill the square around them;
 * the paving has no kerb and breaks up into the worn ground beneath it. */
/** Width, depth and height allowed to the supplied market cluster: its pitches then stand about as large as the five stalls. */
export const MARKET_CLUSTER=[4.6,3.4,1.9] as const;
/** Paved lanes of the bazaar as [centre x, centre z, width, depth] on its 10 × 8 square. */
export const BAZAAR_LANES:readonly [number,number,number,number][]=[[0,0,9.6,1.1],[0,2.1,.66,3.4],[1.15,-2.1,.75,3.4]];
export async function bazaarSquare(load:(id:string)=>Promise<THREE.Group|null>,loadPaving=()=>new THREE.TextureLoader().loadAsync('/assets/dominion-extras/v1/bazaar-cobblestone.webp'),loadProp:(id:string)=>Promise<THREE.Group|null>=async()=>null,loadLane:()=>Promise<THREE.Texture|null>=()=>new THREE.TextureLoader().loadAsync('/assets/city-polish/v1/textures/stone.webp')){
 const group=new THREE.Group();group.name='bazaar-square';
 const pavingJob=loadPaving(),propJobs=Promise.all(['market-bounty','campfire-kitchen','market-square'].map(id=>loadProp(id).catch(()=>null)));
 const pavingMap=await pavingJob;pavingMap.colorSpace=THREE.SRGBColorSpace;pavingMap.wrapS=pavingMap.wrapT=THREE.RepeatWrapping;pavingMap.repeat.set(10,8);pavingMap.anisotropy=8;
 const surface=new THREE.Mesh(new THREE.PlaneGeometry(9.9,7.9),new THREE.MeshStandardMaterial({map:pavingMap,bumpMap:pavingMap,bumpScale:.018,roughness:.96,alphaMap:raggedEdge(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));surface.rotation.x=-Math.PI/2;surface.position.y=.061;surface.renderOrder=2;surface.receiveShadow=true;surface.name='bazaar-paving';group.add(surface);
 // Worn flagstone lanes: the main aisle from end to end and a cross lane to each long side.
 // They are laid in the same stone as the town's paved roads; without that texture they stay plain pale stone.
 const laneMap=await (async()=>loadLane())().catch(()=>null);if(laneMap){laneMap.colorSpace=THREE.SRGBColorSpace;laneMap.wrapS=laneMap.wrapT=THREE.RepeatWrapping;laneMap.repeat.set(9.9,7.9);laneMap.anisotropy=8}
 const laneMaterial=new THREE.MeshStandardMaterial({color:laneMap?'#ffffff':'#d2bf93',map:laneMap,roughness:.95,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
 for(const [x,z,w,d]of BAZAAR_LANES){const lane=new THREE.Mesh(new THREE.PlaneGeometry(w,d),laneMaterial);const uv=lane.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)*w+x)/9.9+.5,(uv.getY(i)*d-z)/7.9+.5);lane.rotation.x=-Math.PI/2;lane.position.set(x,.064,z);lane.renderOrder=3;lane.receiveShadow=true;lane.name='bazaar-lane';group.add(lane)}
 let seed=91;const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 const cloth=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}),wood=new THREE.MeshStandardMaterial({color:'#6f5238',roughness:1});
 const places=[[-3.7,-2.6,0],[-1.9,-2.6,0],[-.1,-2.6,0],[-3.1,2.6,Math.PI],[-1.1,2.6,Math.PI]];
 const models=await Promise.all(dominionBazaarStalls.map(load));
 models.forEach((model,i)=>{if(!model)throw new Error('Missing bazaar stall '+dominionBazaarStalls[i]);const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());model.position.sub(new THREE.Vector3(center.x,box.min.y,center.z));const stall=new THREE.Group(),[x,z,yaw]=places[i];stall.name='bazaar-stall-'+dominionBazaarStalls[i];stall.add(model);stall.scale.setScalar(Math.min(1.55/size.x,1.45/size.z,.94/size.y));stall.position.set(x,.072,z);stall.rotation.y=yaw;group.add(stall)});
 // Dressing is a separate layer, so the stall rules above stay exactly as they were.
 const dressing=new THREE.Group();dressing.name='bazaar-dressing';dressing.position.y=.066;group.add(dressing);
 const sway:THREE.Object3D[]=[];
 // Each stall shades its customers with a canvas stretched over the aisle side.
 places.forEach(([x,z],i)=>{const side=z<0?1:-1,shade=awning(1.5,.78,1.02+(i%2)*.07,AWNINGS[i],cloth,wood);shade.position.set(x,0,z+side*1.02);shade.rotation.y=side>0?0:Math.PI;dressing.add(shade);sway.push(shade.getObjectByName('bazaar-cloth')!)});
 // A free-standing food pitch stands beside the cook fire in the north-east corner.
 for(const [x,z,yaw,color]of [[2.2,-2.75,0,AWNINGS[5]]] as [number,number,number,string][]){const shade=awning(1.25,.8,.96,color,cloth,wood);shade.position.set(x,0,z);shade.rotation.y=yaw;dressing.add(shade);sway.push(shade.getObjectByName('bazaar-cloth')!)}
 dressing.add(goods([[-3.7,-1.6,.62],[-1.9,-1.6,.6],[-.1,-1.6,.62],[-3.1,1.6,.6],[-1.1,1.6,.6],[2.2,-2.75,.5],[-4.45,2.5,.3]],random));
 const rugMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide});
 for(const [x,z,yaw,colors]of [[-4.25,.9,.2,['#7d2f2a','#d9b25a','#2f4f6a']],[-2,3.4,-.1,['#2f4f6a','#e6d7b0','#a84a32']],[4.3,-1.35,1.45,['#5a3a5f','#d6a34c','#8a2e2e']]] as [number,number,number,[string,string,string]][]){const mesh=new THREE.Mesh(rug(.62,.4,colors),rugMaterial);mesh.position.set(x,.008,z);mesh.rotation.y=yaw;mesh.receiveShadow=true;mesh.name='bazaar-rug';dressing.add(mesh)}
 // Lantern lines cross the aisle between tall poles; pennants hang between the lamps.
 const glow=new THREE.MeshStandardMaterial({color:'#ffe2a6',emissive:'#ffb85c',emissiveIntensity:1.5}),lamps=new THREE.InstancedMesh(new THREE.SphereGeometry(.035,6,5),glow,12),pennants:THREE.Mesh[]=[],pose=new THREE.Object3D();let lamp=0;
 const flag=new THREE.BufferGeometry();flag.setAttribute('position',new THREE.Float32BufferAttribute([-.045,0,0,.045,0,0,0,-.11,0],3));flag.computeVertexNormals();
 for(const x of [-4,-1.3,1.3,4]){for(const z of [-.72,.72]){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.02,.026,1.5,5),wood);pole.position.set(x,.75,z);pole.castShadow=true;dressing.add(pole)}
  const points=[];for(let i=0;i<=10;i++){const t=i/10,z=-.72+t*1.44,y=1.48-.14*(1-(2*t-1)**2);points.push(new THREE.Vector3(x,y,z));if(i%4===2&&lamp<12){pose.position.set(x,y-.05,z);pose.updateMatrix();lamps.setMatrixAt(lamp++,pose.matrix)}else if(i%2===1){const pennant=new THREE.Mesh(flag,new THREE.MeshStandardMaterial({color:AWNINGS[(i+Math.round(x*2+6)+12)%6],roughness:1,side:THREE.DoubleSide}));pennant.position.set(x,y,z);pennant.rotation.y=Math.PI/2;pennant.userData.phase=x*3+i;pennant.name='bazaar-pennant';pennants.push(pennant);dressing.add(pennant)}}
  dressing.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:'#5d4a36'})))}
 lamps.count=lamp;lamps.instanceMatrix.needsUpdate=true;lamps.name='bazaar-lamps';dressing.add(lamps);
 // Supplied models: baskets of produce in the aisle mouth and a cook fire with a rising thread of smoke.
 const [bounty,fire,market]=await propJobs,fit=(model:THREE.Group,width:number)=>{const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());model.position.sub(new THREE.Vector3(center.x,box.min.y,center.z));const holder=new THREE.Group();holder.add(model);holder.scale.setScalar(width/Math.max(size.x,size.z,.01));return holder};
 // The supplied market is a cluster of small pitches. It fills the south-east quarter, enlarged until its pitches match the stalls beside it.
 if(market){const holder=fit(market,MARKET_CLUSTER[0]);holder.name='bazaar-market-square';holder.position.set(2.62,0,2.25);const size=new THREE.Box3().setFromObject(holder).getSize(new THREE.Vector3());holder.scale.multiplyScalar(Math.min(1,MARKET_CLUSTER[1]/size.z,MARKET_CLUSTER[2]/size.y));dressing.add(holder)}
 if(bounty){const holder=fit(bounty,.95);holder.name='bazaar-bounty';holder.position.set(3.25,0,-1.75);dressing.add(holder)}
 const hearth=new THREE.Group();hearth.name='bazaar-cookfire';hearth.position.set(4.05,0,-2.85);dressing.add(hearth);
 if(fire)hearth.add(fit(fire,.8));else{const ring=new THREE.Mesh(new THREE.TorusGeometry(.13,.04,5,10),new THREE.MeshStandardMaterial({color:'#77736a',roughness:1}));ring.rotation.x=Math.PI/2;ring.position.y=.04;const pot=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6,0,Math.PI*2,Math.PI/3),new THREE.MeshStandardMaterial({color:'#2f2c2a',roughness:.7,metalness:.3}));pot.position.y=.22;hearth.add(ring,pot)}
 const ember=new THREE.Mesh(new THREE.ConeGeometry(.06,.16,6),new THREE.MeshStandardMaterial({color:'#ffb347',emissive:'#ff7a1f',emissiveIntensity:2,transparent:true,opacity:.9}));ember.position.y=.1;ember.name='bazaar-flame';hearth.add(ember);
 const smoke:THREE.Mesh[]=[],smokeGeometry=new THREE.SphereGeometry(.07,6,5);for(let i=0;i<5;i++){const puff=new THREE.Mesh(smokeGeometry,new THREE.MeshBasicMaterial({color:'#cfc9bd',transparent:true,opacity:.3,depthWrite:false}));puff.userData.phase=i/5;puff.name='bazaar-smoke';hearth.add(puff);smoke.push(puff)}
 glow.name='bazaar-glow';
 group.userData.bazaarStalls=[...dominionBazaarStalls];group.userData.fittedSquare=true;group.userData.squareSize=[10,8];return group;
}
/** The square's paving fades and breaks at the rim instead of ending in a ruled line. */
function raggedEdge(){
 if(typeof document==='undefined')return null;const size=128,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const context=canvas.getContext('2d')!,image=context.createImageData(size,size);
 const noise=(x:number,y:number)=>{const v=Math.sin(x*12.9898+y*78.233)*43758.5453;return v-Math.floor(v)},soft=(x:number,y:number)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;return (noise(ix,iy)*(1-fx)+noise(ix+1,iy)*fx)*(1-fy)+(noise(ix,iy+1)*(1-fx)+noise(ix+1,iy+1)*fx)*fy};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const u=Math.abs(x/size*2-1),v=Math.abs(y/size*2-1),rim=Math.pow(Math.pow(u,6)+Math.pow(v,6),1/6)+(soft(x/9,y/9)-.5)*.16,cobble=noise(Math.floor(x/5),Math.floor(y/5));let alpha=Math.max(0,Math.min(1,(1-rim)/.12));if(alpha<.8&&cobble>alpha*1.2)alpha=0;const i=(y*size+x)*4,value=Math.round(alpha*255);image.data[i]=image.data[i+1]=image.data[i+2]=value;image.data[i+3]=255}
 context.putImageData(image,0,0);const texture=new THREE.CanvasTexture(canvas);texture.name='bazaar-edge';return texture;
}
interface BazaarMotion {cloths:THREE.Object3D[];pennants:THREE.Object3D[];smoke:THREE.Mesh[];flame?:THREE.Object3D;glow?:THREE.MeshStandardMaterial}
const motions=new WeakMap<THREE.Object3D,BazaarMotion>();
/** Cloth breathes, pennants flutter, lamps and the fire flicker and smoke climbs. Parts are found by name once per placed square, so clones animate independently. */
export function animateBazaar(root:THREE.Object3D,time:number){
 let motion=motions.get(root);
 if(!motion){motion={cloths:[],pennants:[],smoke:[]};const found=motion;root.traverse(node=>{if(node.name==='bazaar-cloth')found.cloths.push(node);else if(node.name==='bazaar-pennant')found.pennants.push(node);else if(node.name==='bazaar-smoke')found.smoke.push(node as THREE.Mesh);else if(node.name==='bazaar-flame')found.flame=node;else if(node.name==='bazaar-lamps')found.glow=(node as THREE.Mesh).material as THREE.MeshStandardMaterial});motions.set(root,motion)}
 motion.cloths.forEach((mesh,i)=>{mesh.rotation.x=Math.sin(time*1.3+i*1.7)*.035;mesh.scale.y=1+Math.sin(time*1.9+i)*.18});
 for(const pennant of motion.pennants)pennant.rotation.x=Math.sin(time*3.1+pennant.userData.phase)*.45;
 if(motion.glow)motion.glow.emissiveIntensity=1.35+Math.sin(time*7.3)*.18+Math.sin(time*13.1)*.1;
 motion.flame?.scale.set(1+Math.sin(time*11)*.12,1+Math.sin(time*8.3)*.22,1+Math.cos(time*9.7)*.12);
 for(const puff of motion.smoke){const t=(time*.22+puff.userData.phase)%1;puff.position.set(Math.sin(t*5+puff.userData.phase*9)*.07+t*.16,.28+t*1.25,t*.09);puff.scale.setScalar(.5+t*1.9);(puff.material as THREE.MeshBasicMaterial).opacity=.32*(1-t)}
}
export function fitRoadLantern(model:THREE.Group){
 const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());model.position.sub(new THREE.Vector3(center.x,box.min.y,center.z));
 const group=new THREE.Group();group.name='roadside-lantern';const wrapper=new THREE.Group();wrapper.add(model);wrapper.scale.setScalar(1.6/Math.max(.01,size.y));group.add(wrapper);
 const flame=new THREE.Mesh(new THREE.SphereGeometry(.035,6,4),new THREE.MeshStandardMaterial({color:'#ffe6ad',emissive:'#ffcc77',emissiveIntensity:1.6}));flame.position.set(-.23,1.18,0);group.add(flame);return group;
}
