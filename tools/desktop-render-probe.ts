// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import * as THREE from 'three';
import {ModelLibrary} from '../apps/web/src/campaign/models.ts';
import modelProbeIds from '../apps/desktop/src/model-probe-catalog.json' with {type:'json'};

/** Exercise the actual model loader, embedded image decoding and GPU upload under desktop CSP. */
export async function verifyModelTextures(quality:'high'|'low'='high'){
 const library=new ModelLibrary(undefined,quality),renderer=new THREE.WebGLRenderer({antialias:false});
 renderer.setSize(96,96);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,.01,100);
 camera.position.set(6,5,8);camera.lookAt(0,1,0);scene.add(new THREE.HemisphereLight(0xffffff,0x555555,3));
 const entries:[string,()=>Promise<THREE.Group|null>][]=[
  ['fishing-boat',()=>library.importedProp('fishing-boat')],
  ['fishing-hut',()=>library.meshyBuilding('fishing_hut')],
  ['harbor',()=>library.meshyBuilding('trading_harbor')],
  ['civic-center',()=>library.meshyBuilding('town_hall')],
  ['warehouse',()=>library.meshyBuilding('warehouse')],
  ['monument',()=>library.meshyBuilding('statue')],
  ['fountain',()=>library.meshyBuilding('fountain')],
  ['town-square',()=>library.meshyBuilding('town_square')],
  ['flowering-bush',()=>library.meshyBuilding('flowering_bush')],
  ['arcade-plaza',()=>library.meshyBuilding('arcade_plaza')],
  ['pirate-ship',()=>library.importedProp('pirate-ship')],
  ['university',()=>library.meshyBuilding('university')],
  ['cathedral',()=>library.meshyBuilding('church')],
  ['mosque',()=>library.meshyBuilding('mosque')],
  ['bazaar',()=>library.meshyBuilding('bazaar_square')],
  ['house-level-2',()=>library.meshyBuilding('residence',2)],
  ['house-level-3',()=>library.meshyBuilding('residence',3)],
  ['road-lantern',()=>library.roadLantern()],
  ['citizen',async()=>((await library.citizen('citizen_man'))?.model??null)],
  ['government-agency-level-1',()=>library.meshyBuilding('government_agency',1)],
  ['government-agency-level-2',()=>library.meshyBuilding('government_agency',2)],
  ['government-agency-level-3',()=>library.meshyBuilding('government_agency',3)],
  ['festival-man',async()=>((await library.citizen('festival-man'))?.model??null)],
  ['festival-woman',async()=>((await library.citizen('festival-woman'))?.model??null)],
  ['child-boy',async()=>((await library.citizen('child-boy'))?.model??null)],
  ['child-girl',async()=>((await library.citizen('child-girl'))?.model??null)],
  ['parade-drum',()=>library.festivalPart('parade-drum')],
  ['parade-fiddle',()=>library.festivalPart('parade-fiddle')],
  ['parade-flute',()=>library.festivalPart('parade-flute')],
  ['festival-arch',()=>library.festivalPart('festival-arch')],
  ['pirate-fortress',()=>library.meshyWorld('pirate-cove')],
  ['pirate-captain',async()=>((await library.pirate('pirate-captain'))?.model??null)],
  ['pirate-bosun',async()=>((await library.pirate('pirate-bosun'))?.model??null)],
  ['pirate-gunner',async()=>((await library.pirate('pirate-gunner'))?.model??null)],
  ['pirate-lookout',async()=>((await library.pirate('pirate-lookout'))?.model??null)],
  ['pirate-cook',async()=>((await library.pirate('pirate-cook'))?.model??null)],
  ['pirate-deckhand',async()=>((await library.pirate('pirate-deckhand'))?.model??null)]
 ];
 if(entries.length!==modelProbeIds.length||entries.some(([id],i)=>id!==modelProbeIds[i]))throw new Error('Desktop model probe does not match its release catalog');
 const reports=[];
 try{
  for(const [id,load]of entries){
   const model=await load();if(!model)throw new Error(id+': model missing');
   const root=library.normalize(model,3,3);scene.add(root);
   let meshes=0,triangles=0;const maps=new Set<THREE.Texture>(),textures=new Set<THREE.Texture>();
   model.traverse(node=>{if(node instanceof THREE.Mesh){meshes++;triangles+=(node.geometry.index?.count??node.geometry.attributes.position.count)/3;
    for(const material of Array.isArray(node.material)?node.material:[node.material]){
     if(material instanceof THREE.MeshStandardMaterial&&material.map)maps.add(material.map);
     for(const value of Object.values(material))if(value instanceof THREE.Texture)textures.add(value);
    }
   }});
   if(!meshes||!maps.size)throw new Error(id+': embedded color textures failed to load');
   for(const texture of textures){const image=texture.image as ImageBitmap|undefined;if(!(image&&image.width>0&&image.height>0))throw new Error(id+': texture image did not decode')}
   renderer.render(scene,camera);
   for(const texture of textures)if(!(renderer.properties.get(texture) as {__webglTexture?:WebGLTexture}).__webglTexture)throw new Error(id+': texture did not upload to GPU');
   reports.push({id,meshes,triangles,colorMaps:maps.size,textures:textures.size,decoded:true,uploaded:true});
   scene.remove(root);
  }
  return {quality,models:reports};
 }finally{library.dispose();renderer.dispose()}
}
