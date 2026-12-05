// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
// Offline export of owner-requested generated models. No paid operation runs here.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const base='.local-authoring/festival',out='apps/web/public/assets/festival/v1',plan=JSON.parse(await readFile(base+'/plan.json','utf8')),records=[];
await mkdir(out,{recursive:true});const hash=b=>createHash('sha256').update(b).digest('hex');
for(const asset of plan.assets){
 const source=`${base}/${asset.id}/${asset.character?'walking.glb':'refine-delivery/model.glb'}`,raw=await readFile(source),jsonLength=raw.readUInt32LE(12),doc=JSON.parse(raw.toString('utf8',20,20+jsonLength)),binStart=20+jsonLength+8;
 const chunks=[];let length=0;const imageViews=new Map((doc.images??[]).map((image,i)=>[image.bufferView,i]));
 for(const [index,view]of doc.bufferViews.entries()){
  let bytes=raw.subarray(binStart+(view.byteOffset??0),binStart+(view.byteOffset??0)+view.byteLength);
  if(imageViews.has(index)){
   const image=doc.images[imageViews.get(index)],input=`${base}/${asset.id}/export-image-${index}.bin`,output=input+'.jpg';await writeFile(input,bytes);
   const converted=spawnSync('python3',['-c',"from PIL import Image;import sys;im=Image.open(sys.argv[1]).convert('RGB');im.thumbnail((1024,1024),Image.Resampling.LANCZOS);im.save(sys.argv[2],format='JPEG',quality=94,subsampling=0)",input,output],{encoding:'utf8'});if(converted.status!==0)throw Error(converted.stderr);bytes=await readFile(output);image.mimeType='image/jpeg';delete image.uri;
  }
  view.byteOffset=length;view.byteLength=bytes.length;chunks.push(bytes);length+=bytes.length;const pad=(4-length%4)%4;if(pad){chunks.push(Buffer.alloc(pad));length+=pad}
 }
 doc.buffers=[{byteLength:length}];doc.asset.generator='Petunya offline texture export; original Meshy geometry, skins and animations retained';
 const text=Buffer.from(JSON.stringify(doc)),padding=(4-text.length%4)%4,json=Buffer.concat([text,Buffer.alloc(padding,32)]),bin=Buffer.concat(chunks),bytes=Buffer.alloc(12+8+json.length+8+bin.length);bytes.write('glTF');bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(bytes.length,8);bytes.writeUInt32LE(json.length,12);bytes.writeUInt32LE(0x4e4f534a,16);json.copy(bytes,20);bytes.writeUInt32LE(bin.length,20+json.length);bytes.writeUInt32LE(0x004e4942,24+json.length);bin.copy(bytes,28+json.length);
 const id=asset.id+(asset.character?'-walking':''),target=out+'/'+id+'.glb';await writeFile(target,bytes);
 const triangles=doc.meshes.reduce((sum,mesh)=>sum+mesh.primitives.reduce((n,p)=>n+doc.accessors[p.indices??p.attributes.POSITION].count/3,0),0),trail=[];
 for(const stage of ['preview','refine',...(asset.character?['rig']:[])]){const task=JSON.parse(await readFile(`${base}/${asset.id}/${stage}-task.json`,'utf8')),done=JSON.parse(await readFile(`${base}/${asset.id}/${stage}-complete.json`,'utf8'));trail.push({stage,resource:task.resource,taskId:task.taskId,consumedCredits:done.result?.task?.consumed_credits??null})}
 records.push({id,path:'/assets/festival/v1/'+id+'.glb',provider:'Meshy',newGeneration:true,sourceSha256:hash(raw),sourceBytes:raw.length,sha256:hash(bytes),bytes:bytes.length,triangles,textured:(doc.images??[]).length>0,skins:(doc.skins??[]).length,animations:(doc.animations??[]).map(a=>a.name??'walking'),stages:trail,processing:'Offline 1024px JPEG textures. Skins, animation clips, UVs, hierarchy and geometry retained byte for byte.',rights:'Generated output; source and provider task records retained locally. No independent determination of human authorship or exclusive copyright.'});
 console.log('Prepared',id,triangles,'triangles',bytes.length,'bytes');
}
await writeFile(out+'/manifest.json',JSON.stringify({version:1,generatedAt:'2026-12-05',estimatedCredits:140,consumedCredits:records.reduce((sum,r)=>sum+r.stages.reduce((n,s)=>n+(s.consumedCredits??0),0),0),models:records},null,2)+'\n');
