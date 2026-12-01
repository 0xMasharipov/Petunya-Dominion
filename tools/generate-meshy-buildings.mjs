// Generate the requested building set through the official CLI, with resumable task IDs.
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile,copyFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const root=process.cwd(),authoring=path.join(root,'.local-authoring/meshy'),runtime=path.join(root,'apps/web/public/assets/meshy/v1');
const plan=JSON.parse(await readFile(path.join(authoring,'asset-plan.json'),'utf8'));
const queue=plan.assets.filter(a=>a.category==='building'&&a.action==='generate-3d').sort((a,b)=>a.priority-b.priority);
const metadataFile=path.join(runtime,'manifest.json');let manifest={version:1,provider:'Meshy',models:[]};
try{manifest=JSON.parse(await readFile(metadataFile,'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
let halted=false,next=0,saveTail=Promise.resolve();
await mkdir(path.join(runtime,'buildings'),{recursive:true});
function cli(args){return new Promise((resolve,reject)=>{
 const child=spawn(process.execPath,['tools/meshy.mjs',...args,'--format','json','--no-update-check'],{cwd:root,stdio:['ignore','pipe','pipe']});let stdout='',stderr='';
 child.stdout.on('data',chunk=>stdout+=chunk);child.stderr.on('data',chunk=>stderr+=chunk);
 child.on('error',reject);child.on('exit',code=>{let result;try{result=JSON.parse(stdout)}catch{reject(new Error(`Meshy did not return JSON (exit ${code}); inspect the owning task before retrying.`));return}
  if(code!==0||!result.ok){const error=new Error(result.error?.message??`Meshy exited ${code}`);error.details=result.error;error.exitCode=code;reject(error)}else resolve(result);
 });
})}
async function json(file,value){await writeFile(file,JSON.stringify(value,null,2)+'\n')}
async function exists(file){try{return (await stat(file)).isFile()}catch{return false}}
function save(){saveTail=saveTail.then(()=>json(metadataFile,manifest));return saveTail}
async function generate(asset){
 const dir=path.join(authoring,'buildings',asset.id);await mkdir(dir,{recursive:true});
 const previous=manifest.models.find(m=>m.id===asset.id&&m.category==='building');
 if(previous&&await exists(path.join(root,'apps/web/public',previous.path))){console.log(`REUSED ${asset.id} ${previous.taskId}`);return}
 let task;try{task=JSON.parse(await readFile(path.join(dir,'task.json'),'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
 if(!task){
  if(halted)return;
  if(!asset.reference||!await exists(path.join(root,asset.reference)))throw new Error(`Missing reference for ${asset.id}`);
  const result=await cli(['image-to-3d','create','--image-url',asset.reference,'--model-type','smart-topology','--ai-model',asset.geometryModel,'--target-polycount',String(asset.targetTriangles),'--should-texture','true','--texture-model',asset.textureModel,'--target-formats','glb','--operation-id',`petunya-building-${asset.id}-v1`,'--async']);
  const taskId=result.result?.submission?.task_id??result.result?.task_id;if(!taskId)throw new Error(`Unknown submission for ${asset.id}; do not submit again before checking the CLI journal.`);
  task={resource:'image-to-3d',taskId,reference:asset.reference};await json(path.join(dir,'task.json'),task);console.log(`ACCEPTED ${asset.id} ${taskId}`);
 }
 let completed;
 for(;;){try{completed=await cli([task.resource,'wait',task.taskId,'--timeout','600']);break}catch(error){if(error.exitCode===8){console.log(`RESUMING ${asset.id} ${task.taskId}`);continue}throw error}}
 await json(path.join(dir,'completed.json'),completed);
 const result=await cli([task.resource,'get',task.taskId,'-o',path.join(dir,'delivery'),'--workspace',root]);await json(path.join(dir,'download.json'),result);
 const files=result.result?.downloads?.files??[],model=files.find(f=>f.key==='model.glb'),preview=files.find(f=>f.key.startsWith('thumbnail'));
 if(!model?.path)throw new Error(`Completed model has no downloaded GLB: ${asset.id}`);
 const inspection=await cli(['inspect','faces','--model',model.path,'--max-faces',String(Math.ceil(asset.targetTriangles*1.15))]);await json(path.join(dir,'inspection.json'),inspection);
 const bytes=await readFile(model.path);if(bytes.toString('utf8',0,4)!=='glTF')throw new Error(`Invalid GLB: ${asset.id}`);
 const output=path.join(runtime,'buildings',asset.id+'.glb');await copyFile(model.path,output);
 const record={id:asset.id,category:'building',path:`/assets/meshy/v1/buildings/${asset.id}.glb`,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,triangles:inspection.result.face_count,resource:task.resource,taskId:task.taskId,geometryModel:asset.geometryModel,textureModel:asset.textureModel,consumedCredits:completed.result.task.consumed_credits,reference:asset.reference,preview:preview?.path?path.relative(root,preview.path):null};
 manifest.models=manifest.models.filter(m=>!(m.id===asset.id&&m.category==='building'));manifest.models.push(record);await save();console.log(`SAVED ${asset.id} triangles=${record.triangles} credits=${record.consumedCredits}`);
}
// The first bank task was created interactively; reuse its paid output and lineage.
const bankDir=path.join(authoring,'buildings/bank');await mkdir(bankDir,{recursive:true});
if(!await exists(path.join(bankDir,'task.json'))&&await exists(path.join(authoring,'bank-v1/submission.json'))){const initial=JSON.parse(await readFile(path.join(authoring,'bank-v1/submission.json'),'utf8'));await json(path.join(bankDir,'task.json'),{resource:'image-to-3d',taskId:initial.result.submission.task_id,reference:'apps/web/public/assets/living-world/v1/charter-bank.png'})}
const balance=await cli(['balance']);const remaining=queue.filter(a=>!manifest.models.some(m=>m.category==='building'&&m.id===a.id)&&a.id!=='bank').length,estimate=remaining*15;
if(balance.result.balance<estimate)throw new Error(`Building plan requires an estimated ${estimate} credits; balance is ${balance.result.balance}. No new jobs were submitted.`);
console.log(`PLAN ${queue.length} building models; remaining estimate ${estimate} credits; balance ${balance.result.balance}`);
async function worker(){while(!halted){const asset=queue[next++];if(!asset)return;try{await generate(asset)}catch(error){halted=true;console.error(`STOPPED ${asset.id}: ${error.message}`);if(error.details)console.error(JSON.stringify(error.details));process.exitCode=1}}}
await Promise.all([worker(),worker()]);await saveTail;
console.log(`FINISHED saved=${manifest.models.length} halted=${halted}`);
