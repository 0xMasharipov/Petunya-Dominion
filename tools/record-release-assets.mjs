// Publish only stable provenance fields; raw provider responses and signed URLs remain private.
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const base='apps/web/public/assets/meshy/v2',privateBase='.local-authoring/release-v040',keys=['town_hall','harbor','citizen_man','citizen_woman','line_infantry','officer'];
const read=async p=>JSON.parse(await readFile(p,'utf8')),records=[];
for(const key of keys){
 const source=await read(`${privateBase}/${key}-preview.json`),textured=await read(`${privateBase}/${key}-refine.json`),done=await read(`${privateBase}/${key}-complete.json`);
 const person=!['town_hall','harbor'].includes(key),rig=person?await read(`${privateBase}/${key}-rig.json`):null,rigDone=person?await read(`${privateBase}/${key}-rig-complete.json`):null,files=[];
 for(const name of (await readdir(base)).filter(n=>n===key+'.glb'||n.startsWith(key+'-'))){
  const bytes=await readFile(base+'/'+name),file={path:'/assets/meshy/v2/'+name,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
  if(name.endsWith('.glb')){if(bytes.toString('utf8',0,4)!=='glTF'||bytes.readUInt32LE(8)!==bytes.length)throw new Error('Invalid GLB '+name);const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));Object.assign(file,{triangles:gltf.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+(p.indices===undefined?gltf.accessors[p.attributes.POSITION].count:gltf.accessors[p.indices].count)/3,0),textured:!!gltf.materials?.some(m=>m.pbrMetallicRoughness?.baseColorTexture),skins:gltf.skins?.length??0,animations:gltf.animations?.map(a=>a.name)??[]});}
  files.push(file);
 }
 records.push({id:key,provider:'Meshy',resource:'text-to-3d',previewTaskId:(source.result?.submission?.task_id??source.id),textureTaskId:textured.result.submission.task_id,previewConsumedCredits:source.consumed_credits??null,textureConsumedCredits:done.result.task.consumed_credits,...(rig?{rigResource:'rigging',rigTaskId:rig.result.submission.task_id,rigConsumedCredits:rigDone.result.task.consumed_credits}:{}),previewInspected:true,rights:'Generated output; provider provenance retained, no independent authorship or exclusive copyright determination.',files});
}
await writeFile(base+'/manifest.json',JSON.stringify({version:2,models:records},null,2)+'\n');
console.log('Recorded '+records.length+' generated models, four rigs, file hashes and reported charges.');
