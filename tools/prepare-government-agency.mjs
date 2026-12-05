// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
// Exports coloured runtime copies of the three Government Agency masters. Offline only: no paid operation runs here.
// The detailed masters are read, never changed. See docs/GOVERNMENT-AGENCY-MODELS.rst.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';
import {MeshoptSimplifier} from 'meshoptimizer';
const out='apps/web/public/assets/government-agency/v1',sources='artifacts/government-agency/models-v1/models';await mkdir(out,{recursive:true});await MeshoptSimplifier.ready;
const plan=[
 {id:'level-1',name:'Veiled Registry',target:45000,textureSize:2048},
 {id:'level-2',name:'Inner Council',target:55000,textureSize:2048},
 {id:'level-3',name:'Grand Veiled Council',target:65000,textureSize:2048},
];
// Models that are already prepared from the same source keep their exact bytes, so published hashes stay valid.
const previous=await readFile(path.join(out,'manifest.json'),'utf8').then(text=>JSON.parse(text).models,()=>[]);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex'),records=[];
for(const item of plan){
 const source=path.join(sources,item.id+'-detailed.glb'),raw=await readFile(source);
 const kept=previous.find(record=>record.id===item.id&&record.sourceSha256===hash(raw)&&record.triangleTarget===item.target);if(kept&&await readFile(path.join(out,item.id+'.glb')).then(bytes=>hash(bytes)===kept.sha256,()=>false)){records.push(kept);await writeFile(path.join(out,'manifest.json'),JSON.stringify({version:1,models:records},null,2)+'\n');console.log(JSON.stringify({id:item.id,kept:true}));continue}assert.equal(raw.toString('ascii',0,4),'glTF');const jsonLength=raw.readUInt32LE(12),document=JSON.parse(raw.toString('utf8',20,20+jsonLength)),binStart=20+jsonLength+8;
 assert.ok(!document.animations?.length&&!document.skins?.length,'This exporter is for static supplied props');assert.equal(document.buffers.length,1);assert.ok(document.images.every(image=>image.bufferView!==undefined&&!image.uri));
 const textureDir=path.resolve('.local-authoring/government-agency/runtime-textures',item.id),converted=spawnSync('python3',['tools/prepare-imported-meshy-textures.py',source,textureDir,'--size',String(item.textureSize)],{encoding:'utf8'});if(converted.status!==0)throw new Error(converted.stderr);
 const views=[],accessors=[],chunks=[];let binaryLength=0,triangles=0,sourceTriangles=0,maximumError=0;
 function append(data,target){const buffer=Buffer.from(data.buffer??data,data.byteOffset??0,data.byteLength??data.length),offset=binaryLength;chunks.push(buffer);binaryLength+=buffer.length;const pad=(4-binaryLength%4)%4;if(pad){chunks.push(Buffer.alloc(pad));binaryLength+=pad}const index=views.length;views.push({buffer:0,byteOffset:offset,byteLength:buffer.length,...(target?{target}:{})});return index}
 function attribute(index){const a=document.accessors[index],view=document.bufferViews[a.bufferView],components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],Ctor={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType];assert.ok(components&&Ctor&&!a.sparse);assert.ok(!view.byteStride||view.byteStride===components*Ctor.BYTES_PER_ELEMENT);return {a,components,array:new Ctor(raw.buffer,raw.byteOffset+binStart+(view.byteOffset??0)+(a.byteOffset??0),a.count*components)}}
 function outputAccessor(array,template,target,bounds=false){const accessor={bufferView:append(array,target),componentType:array instanceof Float32Array?5126:5125,count:array.length/({SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[template.type]),type:template.type,...(template.normalized?{normalized:true}:{})};if(bounds){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<array.length;i++)if(Number.isFinite(array[i])){min[i%3]=Math.min(min[i%3],array[i]);max[i%3]=Math.max(max[i%3],array[i])}else throw new Error('Nonfinite model position');accessor.min=min;accessor.max=max}const id=accessors.length;accessors.push(accessor);return id}
 const totalTriangles=document.meshes.reduce((sum,mesh)=>sum+mesh.primitives.reduce((n,primitive)=>n+document.accessors[primitive.indices].count/3,0),0);
 for(const mesh of document.meshes)for(const primitive of mesh.primitives){
  assert.equal(primitive.mode??4,4);const position=attribute(primitive.attributes.POSITION),sourceIndices=Uint32Array.from(attribute(primitive.indices).array);sourceTriangles+=sourceIndices.length/3;
  // Keep attribute seams: permissive collapses smear these source texture atlases.
  // A model split into many parts shares one budget between them in proportion to their size.
  const share=Math.max(48,Math.round(item.target*sourceIndices.length/3/totalTriangles));
  // Some exports are so fragmented that edge collapses stall; those are rebuilt on a vertex grid instead.
  const [indices,error]=item.sloppy?MeshoptSimplifier.simplifySloppy(sourceIndices,position.array,3,null,share*3,item.error??.025):MeshoptSimplifier.simplify(sourceIndices,position.array,3,share*3,item.error??.025);triangles+=indices.length/3;maximumError=Math.max(maximumError,error);
  const [remap,vertices]=MeshoptSimplifier.compactMesh(indices),attributes={};for(const [semantic,index]of Object.entries(primitive.attributes)){const {a,array,components}=attribute(index);assert.equal(a.componentType,5126);const compact=new Float32Array(vertices*components);for(let old=0;old<remap.length;old++)if(remap[old]!==0xffffffff)for(let c=0;c<components;c++)compact[remap[old]*components+c]=array[old*components+c];attributes[semantic]=outputAccessor(compact,a,34962,semantic==='POSITION')}
  primitive.attributes=attributes;primitive.indices=outputAccessor(indices,{type:'SCALAR'},34963);
 }
 for(const [index,image]of document.images.entries()){image.bufferView=append(await readFile(path.join(textureDir,index+'.jpg')));image.mimeType='image/jpeg';delete image.uri}
 document.bufferViews=views;document.accessors=accessors;document.buffers=[{byteLength:binaryLength}];document.asset.generator='Petunya runtime export with meshoptimizer; detailed Meshy master preserved';
 const json=Buffer.from(JSON.stringify(document)),jsonPadded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,0x20)]),binary=Buffer.concat(chunks),header=Buffer.alloc(20),binHeader=Buffer.alloc(8);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+jsonPadded.length+binary.length,8);header.writeUInt32LE(jsonPadded.length,12);header.writeUInt32LE(0x4e4f534a,16);binHeader.writeUInt32LE(binary.length);binHeader.writeUInt32LE(0x004e4942,4);const bytes=Buffer.concat([header,jsonPadded,binHeader,binary]),file=path.join(out,item.id+'.glb');await writeFile(file,bytes);
 const record={id:item.id,name:item.name,source:item.id+'-detailed.glb',sourceSha256:hash(raw),sourceBytes:raw.length,sourceTriangles,path:'/assets/government-agency/v1/'+item.id+'.glb',sha256:hash(bytes),bytes:bytes.length,triangles,simplificationError:maximumError,errorMetric:'Relative position error; UV seams retained; meshoptimizer 1.1.1',textureSize:item.textureSize,triangleTarget:item.target,provider:'Meshy',provenance:'Owner-commissioned Meshy 7.5 multi-image model; detailed master retained locally; offline geometry simplification and texture resizing; no additional generation'};records.push(record);await writeFile(path.join(out,'manifest.json'),JSON.stringify({version:1,models:records},null,2)+'\n');console.log(JSON.stringify({id:item.id,sourceTriangles,triangles,sourceBytes:raw.length,bytes:bytes.length,error:maximumError}));
}
