import * as THREE from 'three';
export type Surface='plaster'|'stone'|'brick'|'timber'|'roof'|'metal'|'rock'|'grass'|'sand'|'snow'|'paving';
const textures=new Map<Surface,THREE.Texture>();let worlds=0;let loadingManager:THREE.LoadingManager|undefined;
/** Neutral detail maps are linear: authored mid-grey must remain 0.5 in terrain and surface shaders.
 * One shared texture per surface per live world; pure simulation tests need no browser globals. */
export function surfaceTexture(surface:Surface){
 if(typeof document==='undefined')return null;let texture=textures.get(surface);if(texture)return texture;
 texture=new THREE.TextureLoader(loadingManager).load(surface==='paving'?'/assets/city-polish/v1/textures/stone.webp':`/assets/realm/v1/texture-${surface}.webp`);texture.colorSpace=surface==='paving'?THREE.SRGBColorSpace:THREE.NoColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;texture.name='realm-'+surface;textures.set(surface,texture);return texture;
}
/** Seasons run on campaign time: fifteen minutes each, spring first. The same clock drives crop yields in the simulation. */
export const SEASON_SECONDS=900;
export interface Season {index:number;snow:number;snowfall:number;tint:readonly [number,number,number]}
const TINTS=[[.97,1.05,.93],[1,1,1],[1.13,.98,.76],[.9,.94,.95]] as const;
const ease=(a:number,b:number,v:number)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
/** Snow settles through the first part of winter and thaws early in spring; foliage colours drift into the next season near its end. */
export function seasonAt(time:number):Season {
 const phase=Math.max(0,time)/SEASON_SECONDS,index=Math.floor(phase)%4,f=phase-Math.floor(phase),next=TINTS[(index+1)%4],now=TINTS[index],blend=ease(.88,1,f);
 const snow=index===3?ease(.02,.16,f):index===0?1-ease(0,.14,f):0;
 // Flurries come and go: steady light snow all winter with heavier spells, and a last shower as spring begins.
 const spell=.5+.5*Math.sin(time*.021)*Math.sin(time*.0057+1.3),snowfall=index===3?ease(0,.04,f)*(.35+.65*spell):index===0?(1-ease(0,.06,f))*.4:index===2?ease(.94,1,f)*.5:0;
 return {index,snow,snowfall,tint:[now[0]+(next[0]-now[0])*blend,now[1]+(next[1]-now[1])*blend,now[2]+(next[2]-now[2])*blend]};
}
/** One set of uniforms is shared by the terrain, scenery and buildings, so a season change costs no recompilation. */
export const seasonUniforms={seasonSnow:{value:0},seasonTint:{value:new THREE.Color(1,1,1)}};
export function applySeason(season:Season){seasonUniforms.seasonSnow.value=season.snow;seasonUniforms.seasonTint.value.setRGB(season.tint[0],season.tint[1],season.tint[2])}
const SNOW_FRAGMENT=`
{vec3 seasonUp=inverseTransformDirection(normal,viewMatrix);float seasonCover=seasonSnow*smoothstep(.15,.75,seasonUp.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.67,.72),seasonCover*SNOW_HOLD);}`;
/** Upward faces of this material whiten as snow settles. hold is how much of a full cover it keeps (roofs more than walls of leaves). */
export function snowCapped<T extends THREE.Material>(material:T,hold=.85):T {
 if(material.userData.snowCapped)return material;material.userData.snowCapped=true;
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey?.()??'';
 material.onBeforeCompile=(shader,renderer)=>{previous?.call(material,shader,renderer);shader.uniforms.seasonSnow=seasonUniforms.seasonSnow;
  shader.fragmentShader='uniform float seasonSnow;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>'+SNOW_FRAGMENT.replace('SNOW_HOLD',hold.toFixed(2)))};
 material.customProgramCacheKey=()=>`${key}|snow-${hold.toFixed(2)}`;return material;
}
export function retainSurfaceTextures(manager?:THREE.LoadingManager){worlds++;if(manager)loadingManager=manager;let released=false;return()=>{if(released)return;released=true;if(--worlds===0){for(const texture of textures.values())texture.dispose();textures.clear()}}}
export function surfaceFor(color:string,piece=''):Surface{
 if(piece==='cone')return 'roof';if(['#c5b99d','#b0ab96','#d4c8ad'].includes(color))return 'stone';
 if(['#424b50','#8a8f88','#c5a45c','#6b7576','#636c70'].includes(color))return 'metal';
 if(['#a67858','#ae765b','#bc805a','#a75e4c'].includes(color))return 'brick';
 if(['#73513a','#a17e50','#ac8758','#a27f53','#b98b58','#a8834e','#b79660'].includes(color))return 'timber';return 'plaster';
}
/** Project every triangle onto its dominant plane, so all source meshes receive correctly scaled UVs. */
export function surfaceUVs(geometry:THREE.BufferGeometry){
 const positions=geometry.attributes.position,normals=geometry.attributes.normal,uv=new Float32Array(positions.count*2);
 for(let i=0;i<positions.count;i+=3){const n=[0,0,0];for(let k=0;k<3;k++){n[0]+=normals.getX(i+k);n[1]+=normals.getY(i+k);n[2]+=normals.getZ(i+k)}const axis=Math.abs(n[1])>=Math.max(Math.abs(n[0]),Math.abs(n[2]))?1:Math.abs(n[0])>Math.abs(n[2])?0:2;
  for(let k=0;k<3;k++){const j=i+k,x=positions.getX(j),y=positions.getY(j),z=positions.getZ(j);uv[j*2]=(axis===0?z:x)*.8;uv[j*2+1]=(axis===1?z:y)*.8}
 }geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return geometry;
}
export function constructionMaterial(color:string,surface:Surface){const emissive=color==='#ffc977'||color==='#eb8c43',texture=emissive?null:surfaceTexture(surface);const material=new THREE.MeshStandardMaterial({color,map:texture,roughness:surface==='metal'?.6:.9,metalness:surface==='metal'?.35:.02,...(emissive?{emissive:color,emissiveIntensity:.45}:{})});
 material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
vec4 surfaceSample=texture2D(map,vMapUv);
diffuseColor*=vec4(mix(vec3(1.),surfaceSample.rgb*2.,.72),surfaceSample.a);
#endif`)};material.customProgramCacheKey=()=> 'realm-painterly-surfaces-r2';return snowCapped(material,surface==='roof'?.95:.8)}
