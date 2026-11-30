import {terrainChunks,refreshTerrainBounds} from './spatialRendering.ts';
import {mountains} from '../../../../packages/content/src/mountains.ts';
import {surfaceTexture} from './materials.ts';
import * as THREE from 'three';
import {isLand,MAP_WIDTH,MAP_HEIGHT,type MapId} from '../../../../packages/content/src/maps.ts';
import {FOG_WIDTH,FOG_HEIGHT,type FogMemory} from './fog.ts';
import {BUILDINGS} from '../../../../packages/content/src/index.ts';
import type {BuildingState} from '../../../../packages/simulation/src/types.ts';
import {isRoad} from '../../../../packages/simulation/src/roads.ts';
import {terrainFor,TERRAIN_WIDTH,TERRAIN_HEIGHT,TERRAIN_STEP,TERRAIN_REVISION,type TerrainProfile} from './terrain.ts';
interface Foundation {x:number;y:number;w:number;d:number;height:number}
/** Terrain and all grounded objects share one elevation sampler, including building foundations. */
export class Landscape {
 readonly shore:THREE.DataTexture;readonly terrain:THREE.Mesh;readonly renderedTerrain:THREE.Group;readonly profile:TerrainProfile;private foundations=new Map<string,Foundation[]>();private topology='';revision=0;private surfaceCells=new Map<string,number[]>();
 constructor(readonly map:MapId){
  this.profile=terrainFor(map);const data=new Uint8Array(TERRAIN_WIDTH*TERRAIN_HEIGHT*4);
  for(let i=0;i<this.profile.shore.length;i++){data[i*4]=Math.round((Math.max(-64,Math.min(64,this.profile.shore[i]))+64)/128*255);data[i*4+3]=255}
  this.shore=new THREE.DataTexture(data,TERRAIN_WIDTH,TERRAIN_HEIGHT);this.shore.minFilter=this.shore.magFilter=THREE.LinearFilter;this.shore.needsUpdate=true;
  const positions:number[]=[],colors:number[]=[],mountainWeights:number[]=[],indices:number[]=[],vertices=new Map<string,number>(),linear=new THREE.Color();
  type V={x:number;y:number;inside:boolean;coast?:boolean};
  const grid:V[]=[];for(let y=0;y<TERRAIN_HEIGHT;y++)for(let x=0;x<TERRAIN_WIDTH;x++)grid.push({x:x*TERRAIN_STEP,y:y*TERRAIN_STEP,inside:isLand(map,x*TERRAIN_STEP,y*TERRAIN_STEP)});
  const index=(p:V,land:V)=>{const key=`${Math.round(p.x*10000)},${Math.round(p.y*10000)}`;let i=vertices.get(key);if(i!==undefined)return i;i=positions.length/3;vertices.set(key,i);mountainWeights.push(Math.max(0,...mountains(map).map(m=>1-THREE.MathUtils.smoothstep(Math.hypot(p.x-m.x,p.y-m.y),m.radius*.7,m.radius*1.15))));positions.push(p.x,p.coast?.08:this.profile.height(p.x,p.y),p.y);const c=this.profile.colour(p.coast?land.x:p.x,p.coast?land.y:p.y);linear.setRGB(c[0],c[1],c[2],THREE.SRGBColorSpace);colors.push(linear.r,linear.g,linear.b);return i};
  const triangle=(vs:V[])=>{
   const land=vs.find(v=>v.inside);if(!land)return;const polygon:V[]=[];
   for(let i=0;i<3;i++){const a=vs[i],b=vs[(i+1)%3];if(a.inside)polygon.push(a);if(a.inside!==b.inside){let lo=0,hi=1;for(let step=0;step<9;step++){const t=(lo+hi)/2;if(isLand(map,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)===a.inside)lo=t;else hi=t}const t=(lo+hi)/2;polygon.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,inside:true,coast:true})}}
   for(let i=1;i<polygon.length-1;i++)indices.push(index(polygon[0],land),index(polygon[i],land),index(polygon[i+1],land));
  };
  for(let y=0;y<TERRAIN_HEIGHT-1;y++)for(let x=0;x<TERRAIN_WIDTH-1;x++){const i=y*TERRAIN_WIDTH+x,a=grid[i],b=grid[i+1],c=grid[i+TERRAIN_WIDTH],d=grid[i+TERRAIN_WIDTH+1];triangle([a,c,b]);triangle([b,c,d])}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('aMountain',new THREE.Float32BufferAttribute(mountainWeights,1));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});material.onBeforeCompile=shader=>{
   shader.uniforms.mountainRock={value:surfaceTexture('rock')};shader.vertexShader='attribute float aMountain;varying float vMountain;varying vec3 vTerrain;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTerrain=position;vMountain=aMountain;');
   shader.fragmentShader='uniform sampler2D mountainRock;varying float vMountain;varying vec3 vTerrain;\nfloat terrainGrain(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat grain=terrainGrain(floor(vTerrain.xz*4.));float fleck=terrainGrain(floor(vTerrain.xz*1.5));diffuseColor.rgb*=.955+grain*.07+fleck*.025;diffuseColor.rgb+=sin(vTerrain.y*5.+fleck*2.)*.006;vec3 rockTex=texture2D(mountainRock,vTerrain.xz*.13+vTerrain.y*.02).rgb;diffuseColor.rgb*=mix(vec3(1.),.65+rockTex*.65,vMountain);');
  };material.customProgramCacheKey=()=>TERRAIN_REVISION;
  for(let face=0;face<indices.length;face+=3){const vs=indices.slice(face,face+3),xs=vs.map(i=>positions[i*3]),zs=vs.map(i=>positions[i*3+2]);for(let y=Math.floor(Math.min(...zs)/4);y<=Math.floor(Math.max(...zs)/4);y++)for(let x=Math.floor(Math.min(...xs)/4);x<=Math.floor(Math.max(...xs)/4);x++){const key=`${x},${y}`,list=this.surfaceCells.get(key)??[];list.push(face);this.surfaceCells.set(key,list)}}
  this.terrain=new THREE.Mesh(geometry,material);this.terrain.receiveShadow=true;this.terrain.castShadow=true;this.renderedTerrain=terrainChunks(geometry,material);
 }
 distance(x:number,y:number){return this.profile.distance(x,y)}
 height(x:number,y:number){const base=this.profile.height(x,y);if(!isLand(this.map,x,y))return 0;let weight=0,target=base;for(const f of this.foundations.get(`${Math.floor(x/32)},${Math.floor(y/32)}`)??[]){const distance=Math.hypot(Math.max(0,Math.abs(x-f.x)-f.w/2),Math.max(0,Math.abs(y-f.y)-f.d/2));const blend=1-THREE.MathUtils.smoothstep(distance,0,2.5);if(blend>weight){weight=blend;target=f.height;if(weight===1)break}}return base+(target-base)*weight}
 /** Interpolate the actual rendered triangles, including foundation changes, rather than bilinear relief. */
 surfaceHeight(x:number,y:number){
  const position=this.terrain.geometry.attributes.position,index=this.terrain.geometry.index!;
  for(const face of this.surfaceCells.get(`${Math.floor(x/4)},${Math.floor(y/4)}`)??[]){
   const a=index.getX(face),b=index.getX(face+1),c=index.getX(face+2),ax=position.getX(a),az=position.getZ(a),bx=position.getX(b),bz=position.getZ(b),cx=position.getX(c),cz=position.getZ(c),den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
   if(Math.abs(den)<1e-10)continue;const u=((bz-cz)*(x-cx)+(cx-bx)*(y-cz))/den,v=((cz-az)*(x-cx)+(ax-cx)*(y-cz))/den,w=1-u-v;
   if(u>=-1e-6&&v>=-1e-6&&w>=-1e-6)return u*position.getY(a)+v*position.getY(b)+w*position.getY(c);
  }return this.height(x,y);
 }
 setBuildings(buildings:BuildingState[]){
  const relevant=buildings.filter(b=>!isRoad(b.kind)),topology=relevant.map(b=>`${b.id}:${b.x}:${b.y}:${b.orientation}`).join('|');if(topology===this.topology)return;this.topology=topology;this.revision++;this.foundations.clear();
  for(const b of relevant){const size=BUILDINGS[b.kind].size,w=size[b.orientation?1:0],d=size[b.orientation?0:1],f={x:b.x+w/2,y:b.y+d/2,w,d,height:this.profile.height(b.x+w/2,b.y+d/2)};for(let y=Math.floor((b.y-3)/32);y<=Math.floor((b.y+d+3)/32);y++)for(let x=Math.floor((b.x-3)/32);x<=Math.floor((b.x+w+3)/32);x++){const key=`${x},${y}`,list=this.foundations.get(key)??[];list.push(f);this.foundations.set(key,list)}}
  const positions=this.terrain.geometry.attributes.position;for(let i=0;i<positions.count;i++)positions.setY(i,Math.max(.08,this.height(positions.getX(i),positions.getZ(i))));positions.needsUpdate=true;this.terrain.geometry.computeVertexNormals();this.terrain.geometry.computeBoundingSphere();refreshTerrainBounds(this.renderedTerrain);
 }
}
export const SEA_LEVEL=-.55;
export const SEA_WAVES=[{x:.065,z:.04,speed:.7,amplitude:.14},{x:-.035,z:.085,speed:1.05,amplitude:.08},{x:.11,z:-.055,speed:.8,amplitude:.045}] as const;
export function oceanHeight(x:number,z:number,time:number){return SEA_LEVEL+SEA_WAVES.reduce((height,w)=>height+Math.sin(x*w.x+z*w.z+time*w.speed)*w.amplitude,0)}
/** Normal-mapped swells, depth colour, restrained foam and view-dependent sky reflections. */
export function oceanMesh(shore:THREE.Texture){
 const waveExpression=SEA_WAVES.map(w=>`sin(p.x*${w.x}+p.z*${w.z}+time*${w.speed})*${w.amplitude}`).join('+');
 const shader=`uniform float time;uniform sampler2D shore;varying vec3 vWorld;
 float coastDistance(vec2 p){vec2 uv=clamp(p/vec2(${MAP_WIDTH}.,${MAP_HEIGHT}.),0.,1.);return texture2D(shore,uv*vec2(${TERRAIN_WIDTH-1}./${TERRAIN_WIDTH}.,${TERRAIN_HEIGHT-1}./${TERRAIN_HEIGHT}.)+vec2(.5/${TERRAIN_WIDTH}.,.5/${TERRAIN_HEIGHT}.)).r*128.-64.;}
 `;
 const material=new THREE.ShaderMaterial({uniforms:{time:{value:0},shore:{value:shore}},vertexShader:shader+`void main(){vec4 p=modelMatrix*vec4(position,1.);float fade=smoothstep(.5,10.,max(0.,-coastDistance(p.xz)));p.y+=(${waveExpression})*fade;vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:shader+`
 void main(){
  float depth=max(0.,-coastDistance(vWorld.xz));vec2 p=vWorld.xz;
  float swellX=cos(p.x*.065+p.y*.04+time*.7)*.065*.14+cos(-p.x*.035+p.y*.085+time*1.05)*(-.035)*.08;
  float swellZ=cos(p.x*.065+p.y*.04+time*.7)*.04*.14+cos(-p.x*.035+p.y*.085+time*1.05)*.085*.08;
  vec2 ripple=vec2(sin(p.x*.7+p.y*.35+time*1.25)*.035+sin(p.y*1.6-time*1.1)*.016,cos(p.y*.85-p.x*.41+time)*.033+cos(p.x*1.9+time*.8)*.014);
  vec3 normal=normalize(vec3(-swellX+ripple.x,1.,-swellZ+ripple.y));vec3 eye=normalize(cameraPosition-vWorld),sun=normalize(vec3(-.48,1.,.32));
  float fresnel=.03+.5*pow(1.-max(0.,dot(normal,eye)),4.);vec3 water=mix(vec3(.25,.48,.47),vec3(.045,.17,.23),smoothstep(1.,58.,depth));
  float caustic=pow(max(0.,sin(p.x*.42+p.y*.29+time*.5)*sin(p.y*.49-p.x*.18-time*.4)),7.);water+=vec3(.10,.13,.09)*caustic*(1.-smoothstep(1.,18.,depth));
  float wind=sin(p.x*.78+p.y*.55+time*1.35+sin(p.y*.14)*.7),crossWind=sin(p.y*1.25-p.x*.41-time*1.1);float sparkle=pow(max(0.,wind*crossWind),8.);water*=.98+wind*.025;
  vec3 reflection=mix(vec3(.34,.48,.57),vec3(.69,.77,.78),max(0.,normal.y));vec3 color=mix(water,reflection,fresnel);
  vec3 halfVector=normalize(sun+eye);float glint=pow(max(0.,dot(normal,halfVector)),120.);float broad=pow(max(0.,dot(normal,halfVector)),28.);color+=(glint*.6+broad*.06)*vec3(1.,.88,.63)+sparkle*.035*vec3(.65,.82,.88);
  float irregular=sin(p.x*.23+p.y*.31+sin(p.y*.17)*1.4)*.55+sin(p.y*.63-p.x*.47)*.22;
  float surf=1.-smoothstep(.1,3.8,abs(depth-(1.7+sin(time*.65+irregular)*.7)));
  float broken=smoothstep(-.2,.75,sin(p.x*.47+p.y*.61+time*.9)+irregular);float foam=surf*broken*(1.-smoothstep(3.,7.,depth))*.48;
  color=mix(color,vec3(.78,.85,.78),foam);gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(MAP_WIDTH*2.4,MAP_HEIGHT*2.4,160,120),material);mesh.rotation.x=-Math.PI/2;mesh.position.set(MAP_WIDTH/2,SEA_LEVEL,MAP_HEIGHT/2);mesh.userData.effects=['swells','fresnel','sun_glints','caustics','broken_shore_foam'];return mesh;
}
function cloudTexture(){
 const size=128,bytes=new Uint8Array(size*size),hash=(x:number,y:number)=>{let n=Math.imul((x+32)%32,374761393)^Math.imul((y+32)%32,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
 const noise=(x:number,y:number,period:number)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),h=(a:number,b:number)=>hash((a+period)%period,(b+period)%period);return (h(ix,iy)*(1-sx)+h(ix+1,iy)*sx)*(1-sy)+(h(ix,iy+1)*(1-sx)+h(ix+1,iy+1)*sx)*sy};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)bytes[y*size+x]=Math.round(255*(noise(x/16,y/16,8)*.58+noise(x/8,y/8,16)*.28+noise(x/4,y/4,32)*.14));
 const texture=new THREE.DataTexture(bytes,size,size,THREE.RedFormat);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;return texture;
}
/** A screen-space cloud canopy projects the authoritative mask onto the ground, including after camera orbit. */
export class FogLayer {
 mesh:THREE.Mesh;texture:THREE.DataTexture;private heights:THREE.DataTexture;private revision=-1;private blur=new Uint8Array(FOG_WIDTH*FOG_HEIGHT);private noise=cloudTexture();
 constructor(private landscape?:Landscape){
  this.texture=new THREE.DataTexture(new Uint8Array(FOG_WIDTH*FOG_HEIGHT),FOG_WIDTH,FOG_HEIGHT,THREE.RedFormat);this.texture.minFilter=this.texture.magFilter=THREE.LinearFilter;this.texture.needsUpdate=true;
  this.heights=new THREE.DataTexture(new Uint8Array(TERRAIN_WIDTH*TERRAIN_HEIGHT),TERRAIN_WIDTH,TERRAIN_HEIGHT,THREE.RedFormat);this.heights.minFilter=this.heights.magFilter=THREE.LinearFilter;this.heights.needsUpdate=true;
  const material=new THREE.ShaderMaterial({uniforms:{mask:{value:this.texture},clouds:{value:this.noise},ground:{value:this.heights},time:{value:0},inverseProjection:{value:new THREE.Matrix4()},cameraWorld:{value:new THREE.Matrix4()},eye:{value:new THREE.Vector3()}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
 uniform sampler2D mask;uniform sampler2D clouds;uniform sampler2D ground;uniform float time;uniform mat4 inverseProjection;uniform mat4 cameraWorld;uniform vec3 eye;varying vec2 vUv;
 void main(){
  vec4 projected=inverseProjection*vec4(vUv*2.-1.,1.,1.);projected/=projected.w;vec3 ray=normalize((cameraWorld*vec4(projected.xyz,1.)).xyz-eye);float down=max(.01,-ray.y);vec3 point=eye+ray*(eye.y/down);
  for(int i=0;i<2;i++){float h=texture2D(ground,clamp(point.xz/vec2(${MAP_WIDTH}.,${MAP_HEIGHT}.),0.,1.)).r*128.;point=eye+ray*((eye.y-h)/down);}
  vec2 uv=point.xz/vec2(${MAP_WIDTH}.,${MAP_HEIGHT}.);float inside=step(0.,uv.x)*step(0.,uv.y)*step(uv.x,1.)*step(uv.y,1.);float sight=texture2D(mask,clamp(uv,0.,1.)).r*inside;if(sight>=.999){discard;}
  vec3 canopy=eye+ray*((eye.y-28.)/down);vec2 drift=vec2(time*.00009,-time*.000055),p=canopy.xz*.0016+drift;
  float broad=texture2D(clouds,p).r;float detail=texture2D(clouds,p*2.7+vec2(.31,.17)-drift*.4).r;float volume=broad*.7+detail*.3;
  float light=texture2D(clouds,p+vec2(-.012,.009)).r-volume;float ridge=smoothstep(.3,.7,volume);
  vec3 color=mix(vec3(.31,.38,.44),vec3(.79,.82,.81),ridge);color+=light*vec3(.72,.69,.61)+pow(max(0.,volume-.58)*2.,2.)*.12;
  float clear=smoothstep(.57,.98,sight+(volume-.5)*.075);float unexplored=1.-smoothstep(.02,.28,sight);float alpha=(1.-clear)*mix(.47+volume*.15,1.,unexplored);
  gl_FragColor=vec4(color,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,transparent:true,depthWrite:false,depthTest:false});
  this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);this.mesh.frustumCulled=false;this.mesh.renderOrder=1000;this.mesh.userData.ownedTextures=[this.texture,this.heights,this.noise];this.mesh.userData.cloudCanopy=true;
 }
 update(fog:FogMemory){
  const source=fog.mask,target=this.texture.image.data as Uint8Array;
  // Separable filtering softens only presentation; explored and authoritative visibility stay unchanged.
  for(let y=0;y<FOG_HEIGHT;y++)for(let x=0;x<FOG_WIDTH;x++){const i=y*FOG_WIDTH+x;this.blur[i]=(source[y*FOG_WIDTH+Math.max(0,x-1)]+source[i]*2+source[y*FOG_WIDTH+Math.min(FOG_WIDTH-1,x+1)])/4}
  for(let y=0;y<FOG_HEIGHT;y++)for(let x=0;x<FOG_WIDTH;x++){const i=y*FOG_WIDTH+x;target[i]=(this.blur[Math.max(0,y-1)*FOG_WIDTH+x]+this.blur[i]*2+this.blur[Math.min(FOG_HEIGHT-1,y+1)*FOG_WIDTH+x])/4}this.texture.needsUpdate=true;
  if(this.landscape&&this.landscape.revision!==this.revision){this.revision=this.landscape.revision;const data=this.heights.image.data as Uint8Array;for(let y=0;y<TERRAIN_HEIGHT;y++)for(let x=0;x<TERRAIN_WIDTH;x++)data[y*TERRAIN_WIDTH+x]=Math.round(this.landscape.height(x*TERRAIN_STEP,y*TERRAIN_STEP)/128*255);this.heights.needsUpdate=true;}
 }
 camera(camera:THREE.Camera){camera.updateMatrixWorld();const uniforms=(this.mesh.material as THREE.ShaderMaterial).uniforms;uniforms.inverseProjection.value.copy((camera as THREE.PerspectiveCamera).projectionMatrixInverse);uniforms.cameraWorld.value.copy(camera.matrixWorld);camera.getWorldPosition(uniforms.eye.value)}
}

export function roadTexture(stone:boolean){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d')!;let seed=18261;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 ctx.fillStyle=stone?'#756c5c':'#a08053';ctx.fillRect(0,0,128,128);
 if(stone){for(let row=0;row<9;row++)for(let col=-1;col<8;col++){const x=col*19+(row%2)*9,y=row*15;ctx.fillStyle=['#b7ae97','#c9c0ac','#a59c86','#beb7a1'][Math.floor(random()*4)];ctx.beginPath();ctx.roundRect(x+1,y+1,17,13,3);ctx.fill();ctx.fillStyle='#e0d5bc55';ctx.fillRect(x+4,y+2,10,1)}}
 else{for(let i=0;i<1600;i++){const shade=Math.floor(110+random()*65);ctx.fillStyle=`rgba(${shade+35},${shade+8},${shade-30},.32)`;ctx.fillRect(random()*128,random()*128,1+random()*3,1+random()*2)}ctx.strokeStyle='#79613e55';ctx.lineWidth=3;for(const x of [31,94]){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+2,128);ctx.stroke()}}
 const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
}

/** Local road coordinates share the exact triangle sampler used by the visible landscape. */
export function roadSurfaceGeometry(landscape:Landscape,x:number,y:number,width=1,depth=1){
 const geometry=new THREE.PlaneGeometry(width,depth,4,4),base=landscape.surfaceHeight(x,y),p=geometry.attributes.position;
 for(let i=0;i<p.count;i++)p.setZ(i,landscape.surfaceHeight(x+p.getX(i),y-p.getY(i))-base);
 geometry.computeVertexNormals();return geometry;
}
