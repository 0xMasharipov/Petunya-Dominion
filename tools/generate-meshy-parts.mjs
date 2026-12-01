// Resumable fixed machinery and flagpole bodies; moving parts remain engine-owned.
import {readFile,writeFile,mkdir,copyFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {meshy,waitMeshy} from './meshy-cli.mjs';
const root=process.cwd(),author=path.join(root,'.local-authoring/meshy/parts'),out=path.join(root,'apps/web/public/assets/meshy/v1/parts'),manifestFile=path.join(root,'apps/web/public/assets/meshy/v1/parts-manifest.json');
await mkdir(out,{recursive:true});
let manifest={version:1,provider:'Meshy',models:[]};try{manifest=JSON.parse(await readFile(manifestFile,'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
const plan=[{id:'windmill-body',budget:3500},{id:'flagpole-body',budget:1200}];
async function exists(file){try{return(await stat(file)).isFile()}catch{return false}}
async function save(file,value){await writeFile(file,JSON.stringify(value,null,2)+'\n')}
const balance=await meshy(['balance']);if(balance.result.balance<plan.filter(p=>!manifest.models.some(m=>m.id===p.id)).length*15)throw new Error('Insufficient balance for part models');
const jobs=[];
for(const part of plan){
 if(manifest.models.some(m=>m.id===part.id)&&await exists(path.join(out,part.id+'.glb'))){console.log('REUSED '+part.id);continue}
 const dir=path.join(author,part.id);await mkdir(dir,{recursive:true});let task;
 try{task=JSON.parse(await readFile(path.join(dir,'task.json'),'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
 if(!task){const reference=`docs/art-source/mechanical-parts/v1/${part.id}.png`,result=await meshy(['image-to-3d','create','--image-url',reference,'--model-type','smart-topology','--ai-model','meshy-t2','--target-polycount',String(part.budget),'--texture-model','meshy-n1','--should-texture','true','--target-formats','glb','--operation-id',`petunya-part-${part.id}-v1`,'--async']);const taskId=result.result?.submission?.task_id??result.result?.task_id;if(!taskId)throw new Error('Unknown submission; inspect CLI journal before recovery');task={resource:'image-to-3d',taskId,reference};await save(path.join(dir,'task.json'),task);console.log(`ACCEPTED ${part.id} ${taskId}`)}
 jobs.push({...part,dir,task});
}
for(const {id,budget,dir,task}of jobs){
 const completed=await waitMeshy(task.resource,task.taskId);await save(path.join(dir,'completed.json'),completed);
 const downloaded=await meshy([task.resource,'get',task.taskId,'-o',path.join(dir,'delivery'),'--workspace',root]);await save(path.join(dir,'download.json'),downloaded);
 const files=downloaded.result.downloads.files,model=files.find(f=>f.key==='model.glb'),preview=files.find(f=>f.key.startsWith('thumbnail'));if(!model?.path)throw new Error('Missing GLB for '+id);
 const inspection=await meshy(['inspect','faces','--model',model.path,'--max-faces',String(Math.ceil(budget*1.15))]);await save(path.join(dir,'inspection.json'),inspection);
 const bytes=await readFile(model.path);await copyFile(model.path,path.join(out,id+'.glb'));
 manifest.models=manifest.models.filter(m=>m.id!==id);manifest.models.push({id,category:'part',path:`/assets/meshy/v1/parts/${id}.glb`,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),triangles:inspection.result.face_count,resource:task.resource,taskId:task.taskId,reference:task.reference,geometryModel:'meshy-t2',textureModel:'meshy-n1',consumedCredits:completed.result.task.consumed_credits,preview:preview?.path?path.relative(root,preview.path):null});await save(manifestFile,manifest);console.log(`SAVED ${id} triangles=${inspection.result.face_count} credits=${completed.result.task.consumed_credits}`);
}
console.log(`FINISHED parts=${manifest.models.length}`);
