// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
// Offline export of the six generated pirates. Each runtime file is the provider's rigged walking model with 1024px JPEG
// textures and the provider's "Stand and Drink" clip added as a second animation. No paid operation runs here.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const base='.local-authoring/pirates',out='apps/web/public/assets/pirates/v1',plan=JSON.parse(await readFile(base+'/plan.json','utf8')),records=[];
await mkdir(out,{recursive:true});const hash=b=>createHash('sha256').update(b).digest('hex');
const parse=raw=>{assert.equal(raw.toString('ascii',0,4),'glTF');const jsonLength=raw.readUInt32LE(12);return {doc:JSON.parse(raw.toString('utf8',20,20+jsonLength)),binStart:20+jsonLength+8}};
for(const asset of plan.assets){
 const raw=await readFile(`${base}/${asset.id}/walking.glb`),{doc,binStart}=parse(raw),drinkRaw=await readFile(`${base}/${asset.id}/drink.glb`),drink=parse(drinkRaw);
 assert.equal(doc.animations?.length,1);assert.equal(drink.doc.animations?.length,1);assert.equal(doc.skins?.length,1);
 const chunks=[];let length=0;const push=bytes=>{const offset=length;chunks.push(bytes);length+=bytes.length;const pad=(4-length%4)%4;if(pad){chunks.push(Buffer.alloc(pad));length+=pad}return offset};
 const imageViews=new Map((doc.images??[]).map((image,i)=>[image.bufferView,i]));
 for(const [index,view]of doc.bufferViews.entries()){
  let bytes=raw.subarray(binStart+(view.byteOffset??0),binStart+(view.byteOffset??0)+view.byteLength);
  if(imageViews.has(index)){
   const image=doc.images[imageViews.get(index)],input=`${base}/${asset.id}/export-image-${index}.bin`,output=input+'.jpg';await writeFile(input,bytes);
   const converted=spawnSync('python3',['-c',"from PIL import Image;import sys;im=Image.open(sys.argv[1]).convert('RGB');im.thumbnail((1024,1024),Image.Resampling.LANCZOS);im.save(sys.argv[2],format='JPEG',quality=92,subsampling=0)",input,output],{encoding:'utf8'});if(converted.status!==0)throw Error(converted.stderr);bytes=await readFile(output);image.mimeType='image/jpeg';delete image.uri;
  }
  view.byteOffset=push(bytes);view.byteLength=bytes.length;
 }
 // The drinking clip drives the same rig, so its channels are re-pointed at the walking file's bones by name.
 const byName=new Map(doc.nodes.map((node,i)=>[node.name,i])),clip=drink.doc.animations[0],accessors=new Map();
 const accessor=index=>{let moved=accessors.get(index);if(moved!==undefined)return moved;const a={...drink.doc.accessors[index]},view=drink.doc.bufferViews[a.bufferView];assert.ok(!a.sparse&&!view.byteStride);const bytes=drinkRaw.subarray(drink.binStart+(view.byteOffset??0),drink.binStart+(view.byteOffset??0)+view.byteLength);a.bufferView=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:push(bytes),byteLength:bytes.length});moved=doc.accessors.length;doc.accessors.push(a);accessors.set(index,moved);return moved};
 const samplers=clip.samplers.map(s=>({...s,input:accessor(s.input),output:accessor(s.output)})),channels=clip.channels.map(c=>{const name=drink.doc.nodes[c.target.node].name,node=byName.get(name);assert.ok(node!==undefined,`${asset.id}: the drinking clip moves an unknown bone ${name}`);return {...c,target:{...c.target,node}}});
 doc.animations[0].name='walking';doc.animations.push({name:'drinking',samplers,channels});
 doc.buffers=[{byteLength:length}];doc.asset.generator='Petunya offline export; original Meshy geometry, skin and animation clips retained';
 const text=Buffer.from(JSON.stringify(doc)),padding=(4-text.length%4)%4,json=Buffer.concat([text,Buffer.alloc(padding,32)]),bin=Buffer.concat(chunks),bytes=Buffer.alloc(12+8+json.length+8+bin.length);bytes.write('glTF');bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(bytes.length,8);bytes.writeUInt32LE(json.length,12);bytes.writeUInt32LE(0x4e4f534a,16);json.copy(bytes,20);bytes.writeUInt32LE(bin.length,20+json.length);bytes.writeUInt32LE(0x004e4942,24+json.length);bin.copy(bytes,28+json.length);
 await writeFile(`${out}/${asset.id}.glb`,bytes);
 const triangles=doc.meshes.reduce((sum,mesh)=>sum+mesh.primitives.reduce((n,p)=>n+doc.accessors[p.indices??p.attributes.POSITION].count/3,0),0),trail=[];
 for(const stage of ['preview','refine','rig','drink']){const task=JSON.parse(await readFile(`${base}/${asset.id}/${stage}-task.json`,'utf8')),done=JSON.parse(await readFile(`${base}/${asset.id}/${stage}-complete.json`,'utf8'));trail.push({stage,resource:task.resource,taskId:task.taskId,consumedCredits:done.result?.task?.consumed_credits??null})}
 records.push({id:asset.id,path:`/assets/pirates/v1/${asset.id}.glb`,provider:'Meshy',newGeneration:true,sourceSha256:hash(raw),sourceBytes:raw.length,drinkingSourceSha256:hash(drinkRaw),sha256:hash(bytes),bytes:bytes.length,triangles,textured:(doc.images??[]).length>0,skins:doc.skins.length,animations:doc.animations.map(a=>a.name),stages:trail,processing:'Offline 1024px JPEG textures. The library clip "Stand and Drink" (action 342) was appended from the provider animation of the same rig. Skin, clips, UVs, hierarchy and geometry retained.',rights:'Generated output; source and provider task records retained locally. No independent determination of human authorship or exclusive copyright.'});
 console.log('Prepared',asset.id,triangles,'triangles',bytes.length,'bytes',doc.animations.map(a=>a.name).join('+'));
}
await writeFile(out+'/manifest.json',JSON.stringify({version:1,generatedAt:'2026-12-05',estimatedCredits:plan.estimatedCredits,consumedCredits:records.reduce((sum,r)=>sum+r.stages.reduce((n,s)=>n+(s.consumedCredits??0),0),0),models:records},null,2)+'\n');
