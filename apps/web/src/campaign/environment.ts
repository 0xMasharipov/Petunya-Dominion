import {terrainChunks,refreshTerrainBounds} from './spatialRendering.ts';
import {mountains,mountainRelief,MOUNTAIN_FOOTHILLS,MOUNTAIN_RELIEF_SCALE} from '../../../../packages/content/src/mountains.ts';
import {surfaceTexture,seasonUniforms} from './materials.ts';
import * as THREE from 'three';
import {isLand,mapWidth,mapHeight,CLASSIC_MAP_WIDTH,CLASSIC_MAP_HEIGHT,type MapId} from '../../../../packages/content/src/maps.ts';
import {fogGrid,type FogMemory} from './fog.ts';
import {buildingSize} from '../../../../packages/content/src/index.ts';
import type {BuildingState} from '../../../../packages/simulation/src/types.ts';
import {isRoad} from '../../../../packages/simulation/src/roads.ts';
import {lakeDistance,type Lake} from '../../../../packages/content/src/lakes.ts';
import {smooth,terrainFor,dryLand,TERRAIN_STEP,TERRAIN_REVISION,type TerrainProfile} from './terrain.ts';
interface Foundation {x:number;y:number;w:number;d:number;height:number}
/** Width of the bank over which the land eases down to a lake's beach. */
export const LAKE_BANK=9;
/** Terrain and all grounded objects share one elevation sampler, including building foundations. */
export class Landscape {
 readonly shore:THREE.DataTexture;readonly terrain:THREE.Mesh;readonly renderedTerrain:THREE.Group;readonly profile:TerrainProfile;private foundations=new Map<string,Foundation[]>();private topology='';revision=0;private surfaceCells=new Map<string,number[]>();
 private levels=new Map<string,number>();
 constructor(readonly map:MapId,readonly seed=0,readonly lakes:Lake[]=[]){
  this.profile=terrainFor(map);
  // Still water lies just below the lowest ground around the lake, so it never spills over its own bank.
  for(const lake of lakes){let lowest=Infinity;for(let i=0;i<48;i++){const a=i*Math.PI/24;for(const reach of [1,1.25,1.5]){const r=lake.radius*reach;lowest=Math.min(lowest,this.profile.height(lake.x+Math.cos(a)*r,lake.y+Math.sin(a)*r))}}this.levels.set(lake.id,Math.max(.5,lowest-.3))}
  // Water shading needs a smoother coastline than the terrain grid: boundary cells measure the true shore by bisection.
  const w=this.profile.columns,h=this.profile.rows,landCell=new Uint8Array(w*h),coast=new Float32Array(w*h).fill(1e4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)landCell[y*w+x]=dryLand(map,x*TERRAIN_STEP,y*TERRAIN_STEP)?1:0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=w||ny>=h||landCell[ny*w+nx]===landCell[i])continue;let lo=0,hi=1;for(let step=0;step<7;step++){const t=(lo+hi)/2;if((dryLand(map,(x+dx*t)*TERRAIN_STEP,(y+dy*t)*TERRAIN_STEP)?1:0)===landCell[i])lo=t;else hi=t}coast[i]=Math.min(coast[i],(lo+hi)/2)}}
  const relax=(i:number,j:number,cost:number)=>{if(coast[j]+cost<coast[i])coast[i]=coast[j]+cost};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(x)relax(i,i-1,1);if(y)relax(i,i-w,1);if(x&&y)relax(i,i-w-1,Math.SQRT2);if(y&&x<w-1)relax(i,i-w+1,Math.SQRT2)}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(x<w-1)relax(i,i+1,1);if(y<h-1)relax(i,i+w,1);if(x<w-1&&y<h-1)relax(i,i+w+1,Math.SQRT2);if(x&&y<h-1)relax(i,i+w-1,Math.SQRT2)}
  const data=new Uint16Array(w*h);for(let i=0;i<data.length;i++){const d=Math.min(64,coast[i]*TERRAIN_STEP)*(landCell[i]?1:-1);data[i]=THREE.DataUtils.toHalfFloat((d+64)/128)}
  this.shore=new THREE.DataTexture(data,w,h,THREE.RedFormat,THREE.HalfFloatType);this.shore.minFilter=this.shore.magFilter=THREE.LinearFilter;this.shore.needsUpdate=true;
  const positions:number[]=[],colors:number[]=[],mountainWeights:number[]=[],sandWeights:number[]=[],indices:number[]=[],peaks=mountains(map),vertices=new Map<string,number>(),linear=new THREE.Color();
  type V={x:number;y:number;inside:boolean;coast?:boolean};
  const columns=this.profile.columns,rows=this.profile.rows,grid:V[]=[];for(let y=0;y<rows;y++)for(let x=0;x<columns;x++)grid.push({x:x*TERRAIN_STEP,y:y*TERRAIN_STEP,inside:dryLand(map,x*TERRAIN_STEP,y*TERRAIN_STEP)});
  const index=(p:V,land:V)=>{const key=`${Math.round(p.x*10000)},${Math.round(p.y*10000)}`;let i=vertices.get(key);if(i!==undefined)return i;i=positions.length/3;vertices.set(key,i);const peak=peaks.find(m=>Math.hypot(p.x-m.x,p.y-m.y)<m.radius+MOUNTAIN_FOOTHILLS);mountainWeights.push(peak?mountainRelief(map,p.x,p.y)/(peak.height*MOUNTAIN_RELIEF_SCALE):0);
   // A lake has a sand beach of its own, and its bed darkens from wet sand to silt as it deepens.
   const lakeside=this.lakeside(p.x,p.y),beach=1-smooth(1.5,6,lakeside),silt=smooth(0,4.5,-lakeside),sand=this.profile.sand;
   sandWeights.push(Math.max(beach,this.profile.sandiness(p.coast?land.x:p.x,p.coast?land.y:p.y)));positions.push(p.x,p.coast?.08:this.ground(p.x,p.y),p.y);const base=this.profile.colour(p.coast?land.x:p.x,p.coast?land.y:p.y),c=[0,1,2].map(i=>{const dry=base[i]+(sand[i]-base[i])*beach;return dry+([.33,.4,.34][i]-dry)*silt});linear.setRGB(c[0],c[1],c[2],THREE.SRGBColorSpace);colors.push(linear.r,linear.g,linear.b);return i};
  const triangle=(vs:V[])=>{
   const land=vs.find(v=>v.inside);if(!land)return;const polygon:V[]=[];
   for(let i=0;i<3;i++){const a=vs[i],b=vs[(i+1)%3];if(a.inside)polygon.push(a);if(a.inside!==b.inside){let lo=0,hi=1;for(let step=0;step<9;step++){const t=(lo+hi)/2;if(dryLand(map,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)===a.inside)lo=t;else hi=t}const t=(lo+hi)/2;polygon.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,inside:true,coast:true})}}
   for(let i=1;i<polygon.length-1;i++)indices.push(index(polygon[0],land),index(polygon[i],land),index(polygon[i+1],land));
  };
  // Mountains are meshed four times finer than rolling ground. Their relief is zero beyond the radius, so the seam with coarse cells is exact.
  const detailed=(v:V)=>peaks.some(m=>Math.hypot(v.x-m.x,v.y-m.y)<m.radius+MOUNTAIN_FOOTHILLS+TERRAIN_STEP*1.5)||lakes.some(lake=>Math.hypot(v.x-lake.x,v.y-lake.y)<lake.radius*1.4+LAKE_BANK+TERRAIN_STEP*1.5),point=(x:number,y:number):V=>({x,y,inside:true});
  for(let y=0;y<rows-1;y++)for(let x=0;x<columns-1;x++){
   const i=y*columns+x,a=grid[i],b=grid[i+1],c=grid[i+columns],d=grid[i+columns+1];
   if(a.inside&&b.inside&&c.inside&&d.inside&&(detailed(a)||detailed(b)||detailed(c)||detailed(d))){
    for(let sy=0;sy<TERRAIN_STEP;sy++)for(let sx=0;sx<TERRAIN_STEP;sx++){const p=point(a.x+sx,a.y+sy),q=point(a.x+sx+1,a.y+sy),r=point(a.x+sx,a.y+sy+1),t=point(a.x+sx+1,a.y+sy+1);
     // Alternating the diagonal avoids the combed look a regular grid gives to ridges.
     if((sx+sy)%2)indices.push(index(p,p),index(r,r),index(q,q),index(q,q),index(r,r),index(t,t));else indices.push(index(p,p),index(r,r),index(t,t),index(p,p),index(t,t),index(q,q))}
    continue;
   }
   triangle([a,c,b]);triangle([b,c,d]);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('aMountain',new THREE.Float32BufferAttribute(mountainWeights,1));geometry.setAttribute('aSand',new THREE.Float32BufferAttribute(sandWeights,1));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{mountainRock:{value:surfaceTexture('rock')},grassDetail:{value:surfaceTexture('grass')},sandDetail:{value:surfaceTexture('sand')},snowDetail:{value:surfaceTexture('snow')},...seasonUniforms});
   shader.vertexShader='attribute float aMountain;attribute float aSand;varying float vMountain;varying float vSand;varying vec3 vTerrain;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTerrain=position;vMountain=aMountain;vSand=aSand;');
   shader.fragmentShader=`uniform sampler2D mountainRock;uniform sampler2D grassDetail;uniform sampler2D sandDetail;uniform sampler2D snowDetail;uniform float seasonSnow;uniform vec3 seasonTint;varying float vMountain;varying float vSand;varying vec3 vTerrain;
float terrainHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float terrainNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(terrainHash(i),terrainHash(i+vec2(1.,0.)),f.x),mix(terrainHash(i+vec2(0.,1.)),terrainHash(i+vec2(1.,1.)),f.x),f.y);}
`+shader.fragmentShader;
   // Surface layers are chosen per pixel once the true normal is known: textured grass and sand, rock on cliffs and mountains, then snow.
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{
 vec3 terrainUp=inverseTransformDirection(normal,viewMatrix);float slope=1.-clamp(terrainUp.y,0.,1.);
 float broad=terrainNoise(vTerrain.xz*.035),fine=terrainNoise(vTerrain.xz*.6),patchy=broad*.6+terrainNoise(vTerrain.xz*.13)*.4;
 // Two scales of each detail texture hide its repetition; the textures are centred on mid grey, so their product is neutral.
 vec3 grassTone=texture2D(grassDetail,vTerrain.xz*.19).rgb*texture2D(grassDetail,vTerrain.xz*.027+.37).rgb*4.;
 vec3 sandTone=texture2D(sandDetail,vTerrain.xz*.23).rgb*texture2D(sandDetail,vTerrain.xz*.041+.11).rgb*4.;
 float sand=smoothstep(.34,.66,vSand+(broad-.5)*.28);
 vec3 ground=diffuseColor.rgb*mix(vec3(1.),mix(grassTone,sandTone,sand),mix(.62,.55,sand));
 // Meadows are not one green: broad drifts of lush, dry and clover-dark turf, with paler worn patches.
 float meadow=terrainNoise(vTerrain.xz*.011+7.3),dry=smoothstep(.55,.8,terrainNoise(vTerrain.xz*.023+19.));
 ground*=mix(vec3(1.),mix(mix(vec3(.86,.95,.8),vec3(1.08,1.05,.86),meadow),vec3(1.12,1.02,.78),dry*.55),1.-sand);
 ground*=mix(seasonTint,vec3(1.),sand);
 // Steep faces are sampled across their height as well as from above, so cliff texture does not smear.
 vec3 rockFlat=texture2D(mountainRock,vTerrain.xz*.11).rgb,rockWall=texture2D(mountainRock,vec2(vTerrain.x+vTerrain.z,vTerrain.y*1.5)*.11).rgb,rockTone=mix(rockFlat,rockWall,smoothstep(.3,.7,slope));
 float strata=sin(vTerrain.y*1.7+broad*5.)*.5+.5;
 vec3 rock=mix(vec3(.17,.16,.15),vec3(.4,.36,.31),rockTone.g*.8+strata*.25)*(.78+rockTone*.45);
 // Lichen and thin turf cling to the gentler rock faces, darker and bluer than the meadow below.
 rock=mix(rock,vec3(.2,.25,.16)*(.8+rockTone.g*.5),smoothstep(.55,.2,slope)*smoothstep(.75,.3,vMountain)*patchy*.75);
 // vMountain is the height within a massif, 0 at its foot and about 1 at the summit: grass gives way to scree, then bare rock.
 float alpine=vMountain+(patchy-.5)*.16;
 float cliff=smoothstep(.24,.5,slope+(fine-.5)*.1),massif=step(.0005,vMountain);
 // On a massif the foothills stay green even where they are steep; rock takes over with height.
 float rockiness=clamp(mix(cliff,smoothstep(.42,.66,slope+(fine-.5)*.12)*smoothstep(.22,.5,alpine)+smoothstep(.6,.84,alpine),massif),0.,1.)*(1.-sand*.85);
 vec3 scree=mix(ground*vec3(.8,.84,.74),rock,.45);
 // The foot of the massif is darker upland turf before it thins to scree.
 vec3 upland=mix(ground,ground*vec3(.72,.82,.68),smoothstep(.02,.22,alpine)*massif);
 vec3 surface=mix(mix(upland,scree,smoothstep(.4,.66,alpine)*massif*(.55+patchy*.6)),rock,rockiness);
 // Summits keep their snow all year; in winter it settles in patches on open ground, thinning on beaches and sliding off steep faces.
 float summit=smoothstep(.74,.9,alpine+(fine-.5)*.08)*smoothstep(.8,.42,slope);
 float settled=seasonSnow*smoothstep(.7-seasonSnow*.24,.82-seasonSnow*.24,patchy+vTerrain.y*.011+vMountain*.6-sand*.4+(fine-.5)*.1)*smoothstep(.76,.34,slope);
 float snow=clamp(max(summit,settled),0.,1.);
 // Snow is lit as strongly as everything else, so its albedo sits well below white to keep drifts and shadows readable.
 vec3 snowTone=vec3(.63,.66,.72)*(.84+texture2D(snowDetail,vTerrain.xz*.09).g*.34);
 diffuseColor.rgb=mix(surface,snowTone,snow);
}`);
  };material.customProgramCacheKey=()=>TERRAIN_REVISION;
  for(let face=0;face<indices.length;face+=3){const vs=indices.slice(face,face+3),xs=vs.map(i=>positions[i*3]),zs=vs.map(i=>positions[i*3+2]);for(let y=Math.floor(Math.min(...zs)/4);y<=Math.floor(Math.max(...zs)/4);y++)for(let x=Math.floor(Math.min(...xs)/4);x<=Math.floor(Math.max(...xs)/4);x++){const key=`${x},${y}`,list=this.surfaceCells.get(key)??[];list.push(face);this.surfaceCells.set(key,list)}}
  this.terrain=new THREE.Mesh(geometry,material);this.terrain.receiveShadow=true;this.terrain.castShadow=true;this.renderedTerrain=terrainChunks(geometry,material);
 }
 distance(x:number,y:number){return this.profile.distance(x,y)}
 /** Still water level of a lake. */
 waterLevel(lake:Lake){return this.levels.get(lake.id)??0}
 /** Tiles to the nearest lake's waterline, negative over water; Infinity away from every lake. */
 lakeside(x:number,y:number){let nearest=Infinity;for(const lake of this.lakes){const reach=lake.radius*1.4+LAKE_BANK;if(Math.abs(x-lake.x)<reach&&Math.abs(y-lake.y)<reach)nearest=Math.min(nearest,lakeDistance(lake,x,y))}return nearest}
 /** Natural ground: rolling relief and mountains, with each lake's basin and beach cut into it. */
 private ground(x:number,y:number){
  const base=this.profile.height(x,y);
  for(const lake of this.lakes){
   const reach=lake.radius*1.4+LAKE_BANK;if(Math.abs(x-lake.x)>=reach||Math.abs(y-lake.y)>=reach)continue;
   const d=lakeDistance(lake,x,y);if(d>=LAKE_BANK)continue;const beach=this.levels.get(lake.id)!+.14;
   // The bed shelves away from the waterline and levels out; the beach rises gently and merges with the land.
   if(d<0)return Math.max(.1,beach-Math.min(1.7,-d*.3));const t=smooth(0,LAKE_BANK,d);return (beach+d*.05)*(1-t)+base*t;
  }
  return base;
 }
 height(x:number,y:number){const base=this.ground(x,y);if(!isLand(this.map,x,y))return 0;let weight=0,target=base;for(const f of this.foundations.get(`${Math.floor(x/32)},${Math.floor(y/32)}`)??[]){const distance=Math.hypot(Math.max(0,Math.abs(x-f.x)-f.w/2),Math.max(0,Math.abs(y-f.y)-f.d/2));const blend=1-THREE.MathUtils.smoothstep(distance,0,2.5);if(blend>weight){weight=blend;target=f.height;if(weight===1)break}}return base+(target-base)*weight}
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
  const relevant=buildings.filter(b=>!isRoad(b.kind)),topology=relevant.map(b=>`${b.id}:${b.x}:${b.y}:${b.orientation}:${b.footprint}`).join('|');if(topology===this.topology)return;this.topology=topology;this.revision++;this.foundations.clear();
  for(const b of relevant){const size=buildingSize(b),w=size[b.orientation?1:0],d=size[b.orientation?0:1],f={x:b.x+w/2,y:b.y+d/2,w,d,height:this.ground(b.x+w/2,b.y+d/2)};for(let y=Math.floor((b.y-3)/32);y<=Math.floor((b.y+d+3)/32);y++)for(let x=Math.floor((b.x-3)/32);x<=Math.floor((b.x+w+3)/32);x++){const key=`${x},${y}`,list=this.foundations.get(key)??[];list.push(f);this.foundations.set(key,list)}}
  const positions=this.terrain.geometry.attributes.position;for(let i=0;i<positions.count;i++)positions.setY(i,Math.max(.08,this.height(positions.getX(i),positions.getZ(i))));positions.needsUpdate=true;this.terrain.geometry.computeVertexNormals();this.terrain.geometry.computeBoundingSphere();refreshTerrainBounds(this.renderedTerrain);
 }
}
export const SEA_LEVEL=-.55;
export const SEA_WAVES=[{x:.065,z:.04,speed:.7,amplitude:.14},{x:-.035,z:.085,speed:1.05,amplitude:.08},{x:.11,z:-.055,speed:.8,amplitude:.045}] as const;
export function oceanHeight(x:number,z:number,time:number){return SEA_LEVEL+SEA_WAVES.reduce((height,w)=>height+Math.sin(x*w.x+z*w.z+time*w.speed)*w.amplitude,0)}
/** Deep-water colour bands, wind chop with sharp crests, whitecaps, sun glitter and rolling surf at every coast. */
export function oceanMesh(shore:THREE.Texture,detailed=true,width=CLASSIC_MAP_WIDTH,height=CLASSIC_MAP_HEIGHT){
 const columns=width/TERRAIN_STEP+1,rows=height/TERRAIN_STEP+1;
 const waveExpression=SEA_WAVES.map(w=>`sin(p.x*${w.x}+p.z*${w.z}+time*${w.speed})*${w.amplitude}`).join('+');
 const swellSlope=(axis:'x'|'z')=>SEA_WAVES.map(w=>`cos(p.x*${w.x}+p.y*${w.z}+time*${w.speed})*${(w[axis]*w.amplitude).toFixed(6)}`).join('+');
 const shader=`uniform float time;uniform sampler2D shore;varying vec3 vWorld;
 float coastDistance(vec2 p){vec2 uv=clamp(p/vec2(${width}.,${height}.),0.,1.);return texture2D(shore,uv*vec2(${columns-1}./${columns}.,${rows-1}./${rows}.)+vec2(.5/${columns}.,.5/${rows}.)).r*128.-64.;}
 `;
 const material=new THREE.ShaderMaterial({defines:detailed?{DETAILED_SEA:1}:{},uniforms:{time:{value:0},shore:{value:shore}},vertexShader:shader+`void main(){vec4 p=modelMatrix*vec4(position,1.);float fade=smoothstep(.5,10.,max(0.,-coastDistance(p.xz)));p.y+=(${waveExpression})*fade;vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:shader+`
 float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
 // Wind chop: directional waves with peaked crests, bent by a slow drifting warp so rows never look ruled.
 float crest(float phase){float s=.5+.5*sin(phase);return s*s;}
 float chop(vec2 p,float t){
  vec2 w=p+vec2(noise(p*.021+vec2(t*.013,0.)),noise(p*.021+vec2(7.3,-t*.011)))*26.+vec2(noise(p*.13+vec2(0.,t*.05)),noise(p*.13+vec2(t*.04,3.7)))*3.4;
  float gust=noise(p*.034+vec2(-t*.02,t*.015)),ruffle=noise(p*.09+vec2(t*.03,5.1));
  float h=crest(dot(w,vec2(.172,.118))+t*.92)*(.30+.34*gust);
  h+=crest(dot(w,vec2(-.094,.268))+t*1.21)*(.14+.22*ruffle);
  h+=crest(dot(w,vec2(.39,-.21))+t*1.63)*(.07+.12*(1.-gust));
 #ifdef DETAILED_SEA
  h+=crest(dot(w,vec2(.61,.52))+t*2.1)*.07*ruffle;
  h+=(noise(w*.9+vec2(t*.4,-t*.3))-.5)*.12;
 #endif
  return h;
 }
 void main(){
  float depth=max(0.,-coastDistance(vWorld.xz));vec2 p=vWorld.xz;
  float open=smoothstep(1.,16.,depth);
  float h0=chop(p,time),e=.55;
  vec2 slope=vec2(chop(p+vec2(e,0.),time)-h0,chop(p+vec2(0.,e),time)-h0)/e;
  float swellX=${swellSlope('x')};float swellZ=${swellSlope('z')};
  vec3 normal=normalize(vec3(-swellX-slope.x*(.28+.5*open),1.,-swellZ-slope.y*(.28+.5*open)));
  vec3 eye=normalize(cameraPosition-vWorld),sun=normalize(vec3(-.48,1.,.32));
  // Water body: sand shows through the first steps, then turquoise shelf, then deep blue.
  vec3 water=mix(vec3(.13,.60,.60),vec3(.030,.335,.46),smoothstep(.5,15.,depth));
  water=mix(water,vec3(.012,.135,.265),smoothstep(11.,58.,depth));
  water=mix(vec3(.66,.63,.46),water,.38+.62*smoothstep(0.,3.2,depth));
  vec2 cp=p+vec2(noise(p*.11+time*.05),noise(p*.11+4.2-time*.04))*5.;float caustic=pow(max(0.,sin(cp.x*.42+cp.y*.29+time*.5)*sin(cp.y*.49-cp.x*.18-time*.4)),5.);water+=vec3(.09,.14,.10)*caustic*(1.-smoothstep(1.,13.,depth));
  // Crests catch light, troughs fall into shadow.
  water*=.86+h0*.36;water+=vec3(.02,.09,.10)*smoothstep(.55,.95,h0)*open;
  float fresnel=.025+.55*pow(1.-max(0.,dot(normal,eye)),4.);
  vec3 reflection=mix(vec3(.80,.74,.62),vec3(.36,.56,.74),smoothstep(0.,.9,reflect(-eye,normal).y));
  vec3 color=mix(water,reflection,fresnel);
  vec3 halfVector=normalize(sun+eye);float specular=max(0.,dot(normal,halfVector));
  color+=(pow(specular,260.)*1.5+pow(specular,48.)*.11)*vec3(1.,.90,.68);
  // Whitecaps break on the tallest open-water crests.
  float lace=noise(p*1.7+vec2(time*.25,-time*.18));
  float whitecap=smoothstep(.86,.99,h0+(lace-.5)*.22)*smoothstep(8.,30.,depth)*.4;
  // Surf: three wave fronts roll in over the shelf, break, and leave lacy wash at the waterline.
  float irregular=noise(p*.07)*2.6+noise(p*.21+3.1)*.9;
  float front=fract(depth*.115+time*.08+irregular*.33);
  float roller=smoothstep(0.,.05,front)*(1.-smoothstep(.05,.24,front));
  float shelf=(1.-smoothstep(3.5,12.,depth))*smoothstep(.6,2.2,depth);
  float surf=roller*shelf*smoothstep(.3,.72,lace);
  float swash=.75+sin(time*.7+irregular*2.)*.4;
  float wash=(1.-smoothstep(swash,swash+.85,depth))*(.62+.38*smoothstep(.2,.65,noise(p*2.6+vec2(time*.12,time*.09))));
  float foam=clamp(surf*.5+wash*.92+whitecap,0.,1.);
  color=mix(color,vec3(.93,.96,.94),foam);
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width*2.4,height*2.4,Math.round(width/9.6),Math.round(height/9.6)),material);mesh.rotation.x=-Math.PI/2;mesh.position.set(width/2,SEA_LEVEL,height/2);mesh.userData.effects=['swells','wind_chop','whitecaps','fresnel','sun_glints','caustics','rolling_surf','shore_wash'];return mesh;
}
function cloudTexture(){
 const size=128,bytes=new Uint8Array(size*size),hash=(x:number,y:number)=>{let n=Math.imul((x+32)%32,374761393)^Math.imul((y+32)%32,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
 const noise=(x:number,y:number,period:number)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),h=(a:number,b:number)=>hash((a+period)%period,(b+period)%period);return (h(ix,iy)*(1-sx)+h(ix+1,iy)*sx)*(1-sy)+(h(ix,iy+1)*(1-sx)+h(ix+1,iy+1)*sx)*sy};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)bytes[y*size+x]=Math.round(255*(noise(x/16,y/16,8)*.58+noise(x/8,y/8,16)*.28+noise(x/4,y/4,32)*.14));
 const texture=new THREE.DataTexture(bytes,size,size,THREE.RedFormat);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;return texture;
}
/** A screen-space cloud canopy projects the authoritative mask onto the ground, including after camera orbit. */
export class FogLayer {
 mesh:THREE.Mesh;texture:THREE.DataTexture;private heights:THREE.DataTexture;private revision=-1;private blur:Uint8Array;private noise=cloudTexture();private fogColumns:number;private fogRows:number;private columns:number;private rows:number;
 constructor(private landscape?:Landscape){
  const fog=fogGrid(landscape?.map),FOG_WIDTH=this.fogColumns=fog.columns,FOG_HEIGHT=this.fogRows=fog.rows,TERRAIN_WIDTH=this.columns=landscape?landscape.profile.columns:CLASSIC_MAP_WIDTH/TERRAIN_STEP+1,TERRAIN_HEIGHT=this.rows=landscape?landscape.profile.rows:CLASSIC_MAP_HEIGHT/TERRAIN_STEP+1,MAP_WIDTH=landscape?mapWidth(landscape.map):CLASSIC_MAP_WIDTH,MAP_HEIGHT=landscape?mapHeight(landscape.map):CLASSIC_MAP_HEIGHT;this.blur=new Uint8Array(FOG_WIDTH*FOG_HEIGHT);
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
  const FOG_WIDTH=this.fogColumns,FOG_HEIGHT=this.fogRows,TERRAIN_WIDTH=this.columns,TERRAIN_HEIGHT=this.rows;
  const source=fog.mask,target=this.texture.image.data as Uint8Array;
  // Separable filtering softens only presentation; explored and authoritative visibility stay unchanged.
  for(let y=0;y<FOG_HEIGHT;y++)for(let x=0;x<FOG_WIDTH;x++){const i=y*FOG_WIDTH+x;this.blur[i]=(source[y*FOG_WIDTH+Math.max(0,x-1)]+source[i]*2+source[y*FOG_WIDTH+Math.min(FOG_WIDTH-1,x+1)])/4}
  for(let y=0;y<FOG_HEIGHT;y++)for(let x=0;x<FOG_WIDTH;x++){const i=y*FOG_WIDTH+x;target[i]=(this.blur[Math.max(0,y-1)*FOG_WIDTH+x]+this.blur[i]*2+this.blur[Math.min(FOG_HEIGHT-1,y+1)*FOG_WIDTH+x])/4}this.texture.needsUpdate=true;
  if(this.landscape&&this.landscape.revision!==this.revision){this.revision=this.landscape.revision;const data=this.heights.image.data as Uint8Array;for(let y=0;y<TERRAIN_HEIGHT;y++)for(let x=0;x<TERRAIN_WIDTH;x++)data[y*TERRAIN_WIDTH+x]=Math.round(this.landscape.height(x*TERRAIN_STEP,y*TERRAIN_STEP)/128*255);this.heights.needsUpdate=true;}
 }
 camera(camera:THREE.Camera){camera.updateMatrixWorld();const uniforms=(this.mesh.material as THREE.ShaderMaterial).uniforms;uniforms.inverseProjection.value.copy((camera as THREE.PerspectiveCamera).projectionMatrixInverse);uniforms.cameraWorld.value.copy(camera.matrixWorld);camera.getWorldPosition(uniforms.eye.value)}
}

export function roadTexture(surface:'dirt'|'stone'|'concrete'|'cobblestone',manager?:THREE.LoadingManager){
 const texture=new THREE.TextureLoader(manager).load(surface==='cobblestone'?'/assets/dominion-models/v2/textures/cobblestone.webp':`/assets/city-polish/v1/textures/${surface}.webp`);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;texture.name='road-'+surface;if(surface==='cobblestone')texture.repeat.set(2,2);return texture;
}

/** Local road coordinates share the exact triangle sampler used by the visible landscape. */
export function roadSurfaceGeometry(landscape:Landscape,x:number,y:number,width=1,depth=1){
 const geometry=new THREE.PlaneGeometry(width,depth,4,4),base=landscape.surfaceHeight(x,y),p=geometry.attributes.position;
 for(let i=0;i<p.count;i++)p.setZ(i,landscape.surfaceHeight(x+p.getX(i),y-p.getY(i))-base);
 const uv=geometry.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(x+p.getX(i))/3,(y-p.getY(i))/3);geometry.computeVertexNormals();return geometry;
}
