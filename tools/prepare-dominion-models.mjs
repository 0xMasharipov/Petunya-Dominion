// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
// Preserve supplied source GLBs and export smaller, self-contained runtime copies.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';
import {BufferGeometry,BufferAttribute} from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {MeshoptSimplifier} from 'meshoptimizer';
const extra=process.argv.includes('--extras');
const out=extra?'.local-authoring/dominion-extra/prepared':'.local-authoring/dominion-v2/prepared';await mkdir(out,{recursive:true});await MeshoptSimplifier.ready;
const catalog=JSON.parse(await readFile('dominion-v2/model-catalog.json','utf8'));
const plan=extra?JSON.parse(await readFile('tools/dominion-extra-plan.json','utf8')):JSON.parse(await readFile('.local-authoring/dominion-v2/runtime-plan.json','utf8')).map(item=>{const model=catalog.models.find(m=>m.id===item.number);return {...item,id:model.file.slice(0,-4),dir:'dominion-v2',source:model.file}});
// Models that are already prepared from the same source keep their exact bytes, so published hashes stay valid.
const previous=await readFile(path.join(out,'manifest.json'),'utf8').then(text=>JSON.parse(text).models,()=>[]);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex'),records=[];
for(const item of plan){
 const source=path.join(item.dir??(extra?'dominion-v2/extra-assets':'models/imported-meshy/v1'),item.source),raw=await readFile(source),surfaceTextureSha256=item.surfaceTexture?hash(await readFile(item.surfaceTexture)):undefined;
 const kept=previous.find(record=>record.id===item.id&&record.sourceSha256===hash(raw)&&record.textureSize===item.textureSize&&(!extra||(record.requestedTarget===item.target&&record.surfaceTexture===item.surfaceTexture&&record.surfaceTextureSha256===surfaceTextureSha256&&(!item.surfaceTexture||record.surfaceBakeVersion===2)))&&!(item.number==='16'&&record.triangles>6000)&&record.triangles<=Math.max(item.target*1.2,180000)&&!(record.method??'').includes('clustering'));if(kept&&await readFile(kept.path).then(bytes=>hash(bytes)===kept.sha256,()=>false)){records.push(kept);await writeFile(path.join(out,'manifest.json'),JSON.stringify({version:1,models:records},null,2)+'\n');console.log(JSON.stringify({id:item.id,kept:true}));continue}assert.equal(raw.toString('ascii',0,4),'glTF');const jsonLength=raw.readUInt32LE(12),document=JSON.parse(raw.toString('utf8',20,20+jsonLength)),binStart=20+jsonLength+8;
 assert.ok(!document.animations?.length&&!document.skins?.length,'This exporter is for static supplied props');assert.equal(document.buffers.length,1);assert.ok(document.images.every(image=>image.bufferView!==undefined&&!image.uri));
 const textureDir=path.resolve(extra?'.local-authoring/dominion-extra/textures':'.local-authoring/dominion-v2/textures',item.id),converted=spawnSync('python3',['tools/prepare-imported-meshy-textures.py',source,textureDir,'--size',String(item.textureSize)],{encoding:'utf8'});if(converted.status!==0)throw new Error(converted.stderr);
 const bakedTexture=item.surfaceTexture?path.join(textureDir,'surface-bake.jpg'):undefined;if(bakedTexture){const baked=spawnSync('python3',['-c',"from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=92,subsampling=0)",item.surfaceTexture,bakedTexture],{encoding:'utf8'});if(baked.status!==0)throw new Error(baked.stderr)}
 const views=[],accessors=[],chunks=[];let binaryLength=0,triangles=0,sourceTriangles=0,maximumError=0;
 function append(data,target){const buffer=Buffer.from(data.buffer??data,data.byteOffset??0,data.byteLength??data.length),offset=binaryLength;chunks.push(buffer);binaryLength+=buffer.length;const pad=(4-binaryLength%4)%4;if(pad){chunks.push(Buffer.alloc(pad));binaryLength+=pad}const index=views.length;views.push({buffer:0,byteOffset:offset,byteLength:buffer.length,...(target?{target}:{})});return index}
 function attribute(index){const a=document.accessors[index],view=document.bufferViews[a.bufferView],components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],Ctor={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType];assert.ok(components&&Ctor&&!a.sparse);assert.ok(!view.byteStride||view.byteStride===components*Ctor.BYTES_PER_ELEMENT);const offset=raw.byteOffset+binStart+(view.byteOffset??0)+(a.byteOffset??0),count=a.count*components;return {a,components,array:offset%Ctor.BYTES_PER_ELEMENT?new Ctor(raw.buffer.slice(offset,offset+count*Ctor.BYTES_PER_ELEMENT)):new Ctor(raw.buffer,offset,count)}}
 function outputAccessor(array,template,target,bounds=false){const accessor={bufferView:append(array,target),componentType:array instanceof Float32Array?5126:5125,count:array.length/({SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[template.type]),type:template.type,...(template.normalized?{normalized:true}:{})};if(bounds){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<array.length;i++)if(Number.isFinite(array[i])){min[i%3]=Math.min(min[i%3],array[i]);max[i%3]=Math.max(max[i%3],array[i])}else throw new Error('Nonfinite model position');accessor.min=min;accessor.max=max}const id=accessors.length;accessors.push(accessor);return id}
 const totalTriangles=document.meshes.reduce((sum,mesh)=>sum+mesh.primitives.reduce((n,primitive)=>n+document.accessors[primitive.indices].count/3,0),0);
 for(const mesh of document.meshes)for(const primitive of mesh.primitives){
  assert.equal(primitive.mode??4,4);const position=attribute(primitive.attributes.POSITION),sourceIndices=Uint32Array.from(attribute(primitive.indices).array);sourceTriangles+=sourceIndices.length/3;
  // Keep attribute seams: permissive collapses smear these source texture atlases.
  // A model split into many parts shares one budget between them in proportion to their size.
  const share=Math.min(sourceIndices.length/3,Math.max(48,Math.round(item.target*sourceIndices.length/3/totalTriangles)));
  // Some exports are so fragmented that edge collapses stall; weld identical position/UV pairs before simplifying their topology.
  let [indices,error]=MeshoptSimplifier.simplify(sourceIndices,position.array,3,share*3,.025);let method='standard',overrides=null;
  if(indices.length>share*3*1.2){
   const uv=attribute(primitive.attributes.TEXCOORD_0),geometry=new BufferGeometry();geometry.setAttribute('position',new BufferAttribute(position.array,3));geometry.setAttribute('uv',new BufferAttribute(uv.array,2));geometry.setIndex(new BufferAttribute(sourceIndices,1));const welded=mergeVertices(geometry,1e-5);welded.computeVertexNormals();
   const wp=welded.attributes.position.array,wu=welded.attributes.uv.array,wn=welded.attributes.normal.array,wi=Uint32Array.from(welded.index.array);
   [indices,error]=MeshoptSimplifier.simplifyWithAttributes(wi,wp,3,wu,2,[.5,.5],null,Math.min(wi.length,Math.max(share,extra?item.target:item.number==='16'?3000:30000)*3),.015,['Permissive']);
   overrides={POSITION:{a:{type:'VEC3'},array:wp,components:3},TEXCOORD_0:{a:{type:'VEC2'},array:wu,components:2},NORMAL:{a:{type:'VEC3'},array:wn,components:3}};
   method='UV-preserving welded topology';geometry.dispose();welded.dispose();
  }
  if(extra&&indices.length>share*3*1.5){const pos=overrides?.POSITION.array??position.array;[indices,error]=MeshoptSimplifier.simplifySloppy(indices,pos,3,null,share*3,.08);method+='; bounded sloppy fallback'}
  triangles+=indices.length/3;maximumError=Math.max(maximumError,error);item.method=method;

  if(item.surfaceTexture){
   // Bake a tile from the original surface before this step. Box-project it onto the
   // small mesh so severe decimation cannot stretch the original triangle atlas.
   const source=overrides?.POSITION.array??position.array,normal=overrides?.NORMAL.array??attribute(primitive.attributes.NORMAL).array;
   const positions=new Float32Array(indices.length*3),normals=new Float32Array(indices.length*3),uvs=new Float32Array(indices.length*2);
   const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let j=0;j<source.length;j++){min[j%3]=Math.min(min[j%3],source[j]);max[j%3]=Math.max(max[j%3],source[j])}const tiling=1.8/Math.max(...max.map((v,i)=>v-min[i]));
   for(let j=0;j<indices.length;j++)for(let c=0;c<3;c++){positions[j*3+c]=source[indices[j]*3+c];normals[j*3+c]=normal[indices[j]*3+c]}
   for(let j=0;j<indices.length;j+=3){
    const ax=positions[(j+1)*3]-positions[j*3],ay=positions[(j+1)*3+1]-positions[j*3+1],az=positions[(j+1)*3+2]-positions[j*3+2],bx=positions[(j+2)*3]-positions[j*3],by=positions[(j+2)*3+1]-positions[j*3+1],bz=positions[(j+2)*3+2]-positions[j*3+2];
    const n=[Math.abs(ay*bz-az*by),Math.abs(az*bx-ax*bz),Math.abs(ax*by-ay*bx)],axis=n.indexOf(Math.max(...n));
    for(let k=0;k<3;k++){const v=j+k;uvs[v*2]=positions[v*3+(axis===0?2:0)]*tiling;uvs[v*2+1]=positions[v*3+(axis===1?2:1)]*tiling}
   }
   primitive.attributes={POSITION:outputAccessor(positions,{type:'VEC3'},34962,true),NORMAL:outputAccessor(normals,{type:'VEC3'},34962),TEXCOORD_0:outputAccessor(uvs,{type:'VEC2'},34962)};primitive.indices=outputAccessor(Uint32Array.from({length:indices.length},(_,i)=>i),{type:'SCALAR'},34963);item.method+='; box-projected supplied surface bake';
  }else{
  const [remap,vertices]=MeshoptSimplifier.compactMesh(indices),attributes={};for(const [semantic,index]of Object.entries(primitive.attributes)){if(overrides&&!overrides[semantic])continue;const {a,array,components}=overrides?.[semantic]??attribute(index);assert.ok(a.componentType===undefined||a.componentType===5126);const compact=new Float32Array(vertices*components);for(let old=0;old<remap.length;old++)if(remap[old]!==0xffffffff)for(let c=0;c<components;c++)compact[remap[old]*components+c]=array[old*components+c];attributes[semantic]=outputAccessor(compact,a,34962,semantic==='POSITION')}
  primitive.attributes=attributes;primitive.indices=outputAccessor(indices,{type:'SCALAR'},34963);
  }
 }
 if(item.surfaceTexture){document.images=document.images.slice(0,1);document.textures=[{sampler:0,source:0}];document.samplers=[{wrapS:10497,wrapT:10497}]}
 for(const [index,image]of document.images.entries()){image.bufferView=append(await readFile(bakedTexture??path.join(textureDir,index+'.jpg')));image.mimeType='image/jpeg';delete image.uri}
 if(item.surfaceTexture){for(const sampler of document.samplers??[]){sampler.wrapS=10497;sampler.wrapT=10497}for(const material of document.materials??[]){delete material.normalTexture;delete material.occlusionTexture;delete material.emissiveTexture;material.emissiveFactor=[0,0,0];material.pbrMetallicRoughness.baseColorTexture={index:0};material.pbrMetallicRoughness.metallicFactor=0;material.pbrMetallicRoughness.roughnessFactor=.94;delete material.pbrMetallicRoughness.metallicRoughnessTexture}}
 document.bufferViews=views;document.accessors=accessors;document.buffers=[{byteLength:binaryLength}];document.asset.generator='Petunya runtime export with meshoptimizer; original Meshy source preserved';
 const json=Buffer.from(JSON.stringify(document)),jsonPadded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,0x20)]),binary=Buffer.concat(chunks),header=Buffer.alloc(20),binHeader=Buffer.alloc(8);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+jsonPadded.length+binary.length,8);header.writeUInt32LE(jsonPadded.length,12);header.writeUInt32LE(0x4e4f534a,16);binHeader.writeUInt32LE(binary.length);binHeader.writeUInt32LE(0x004e4942,4);const bytes=Buffer.concat([header,jsonPadded,binHeader,binary]),file=path.join(out,item.id+'.glb');await writeFile(file,bytes);
 const record={id:item.id,number:item.number,surfaceTexture:item.surfaceTexture,surfaceTextureSha256,surfaceBakeVersion:item.surfaceTexture?2:undefined,method:item.method,triangleBudget:Math.max(item.target,Math.ceil(triangles/1.2)),requestedTarget:item.target,originalCatalog:item.originalCatalog??(extra?'dominion-v2/extra-assets/model-catalog.json':'dominion-v2/model-catalog.json'),originalFilename:item.originalFilename??item.source,sourcePath:source,sourceSha256:hash(raw),sourceBytes:raw.length,sourceTriangles,path:file,sha256:hash(bytes),bytes:bytes.length,triangles,simplificationError:maximumError,errorMetric:'Relative geometry and weighted UV error; normals rebuilt for welded topology; meshoptimizer 1.1.1',textureSize:item.textureSize,provenance:'User-supplied Meshy GLB; source retained; offline geometry simplification and texture resizing; no new generation'};records.push(record);await writeFile(path.join(out,'manifest.json'),JSON.stringify({version:1,models:records},null,2)+'\n');global.gc?.();console.log(JSON.stringify({id:item.id,sourceTriangles,triangles,sourceBytes:raw.length,bytes:bytes.length,error:maximumError}));
}
