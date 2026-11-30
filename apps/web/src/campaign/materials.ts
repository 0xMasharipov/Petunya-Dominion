import * as THREE from 'three';
export type Surface='plaster'|'stone'|'brick'|'timber'|'roof'|'metal'|'rock';
const textures=new Map<Surface,THREE.Texture>();let worlds=0;let loadingManager:THREE.LoadingManager|undefined;
/** One shared texture per surface per live world; pure simulation tests need no browser globals. */
export function surfaceTexture(surface:Surface){
 if(typeof document==='undefined')return null;let texture=textures.get(surface);if(texture)return texture;
 texture=new THREE.TextureLoader(loadingManager).load(`/assets/realm/v1/texture-${surface}.webp`);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;texture.name='realm-'+surface;textures.set(surface,texture);return texture;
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
diffuseColor*=vec4(mix(vec3(1.),surfaceSample.rgb,.38),surfaceSample.a);
#endif`)};material.customProgramCacheKey=()=> 'realm-painterly-surfaces-r1';return material}
