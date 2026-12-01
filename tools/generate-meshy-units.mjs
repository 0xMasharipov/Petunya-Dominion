import {mkdir,readFile,writeFile,copyFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {meshy,waitMeshy} from './meshy-cli.mjs';
const root=process.cwd(),base=path.join(root,'.local-authoring/meshy'),runtime=path.join(root,'apps/web/public/assets/meshy/v1');
const plan=JSON.parse(await readFile(path.join(base,'asset-plan.json'),'utf8')),refs=JSON.parse(await readFile(path.join(base,'references/manifest.json'),'utf8')),corrections=JSON.parse(await readFile(path.join(base,'references/corrections.json'),'utf8'));
const queue=plan.assets.filter(a=>a.category!=='building'&&a.action==='generate-3d'),file=path.join(runtime,'units-manifest.json');let manifest={version:1,provider:'Meshy',models:[]},next=0,halted=false,tail=Promise.resolve();
try{manifest=JSON.parse(await readFile(file,'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
const json=(file,value)=>writeFile(file,JSON.stringify(value,null,2)+'\n');const exists=async f=>{try{return (await stat(f)).isFile()}catch{return false}};
function save(){tail=tail.then(()=>json(file,manifest));return tail}
async function generate(asset){
 const old=manifest.models.find(m=>m.id===asset.id);if(old&&await exists(path.join(root,'apps/web/public',old.path))){console.log(`REUSED ${asset.id}`);return}
 const reference=corrections.references.find(r=>r.id===asset.id)??refs.references.find(r=>r.id===asset.id);if(!reference)throw new Error(`Reference not prepared and inspected: ${asset.id}`);
 const dir=path.join(base,'models',asset.id);await mkdir(dir,{recursive:true});let task;
 try{task=JSON.parse(await readFile(path.join(dir,'task.json'),'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
 if(!task){if(halted)return;const r=await meshy(['image-to-3d','create','--input-task-id',reference.taskId,'--model-type','smart-topology','--ai-model',asset.geometryModel,'--target-polycount',String(asset.targetTriangles),'--should-texture','true','--texture-model','meshy-n1','--target-formats','glb',...(['militia','line_infantry','rifle_company','skirmishers','engineers','forester_rifles'].includes(asset.id)?['--pose-mode','a-pose']:[]),'--operation-id',`petunya-model-${asset.id}-v1`,'--async']);const taskId=r.result?.submission?.task_id??r.result?.task_id;if(!taskId)throw new Error(`Unknown model submission: ${asset.id}`);task={resource:'image-to-3d',taskId,parentTaskId:reference.taskId};await json(path.join(dir,'task.json'),task);console.log(`ACCEPTED ${asset.id} ${taskId}`)}
 const completed=await waitMeshy(task.resource,task.taskId);await json(path.join(dir,'completed.json'),completed);const download=await meshy([task.resource,'get',task.taskId,'-o',path.join(dir,'delivery'),'--workspace',root]);await json(path.join(dir,'download.json'),download);
 const files=download.result.downloads.files,model=files.find(f=>f.key==='model.glb'),preview=files.find(f=>f.key.startsWith('thumbnail'));if(!model)throw new Error(`No GLB: ${asset.id}`);
 const inspection=await meshy(['inspect','faces','--model',model.path,'--max-faces',String(Math.ceil(asset.targetTriangles*1.15))]);await json(path.join(dir,'inspection.json'),inspection);
 const bytes=await readFile(model.path),folder=asset.category==='world'?'world':'units';await mkdir(path.join(runtime,folder),{recursive:true});await copyFile(model.path,path.join(runtime,folder,asset.id+'.glb'));
 const record={id:asset.id,category:asset.category,path:`/assets/meshy/v1/${folder}/${asset.id}.glb`,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,triangles:inspection.result.face_count,resource:task.resource,taskId:task.taskId,parentTaskId:reference.taskId,geometryModel:asset.geometryModel,textureModel:'meshy-n1',consumedCredits:completed.result.task.consumed_credits,preview:preview?.path?path.relative(root,preview.path):null};manifest.models=manifest.models.filter(m=>m.id!==asset.id);manifest.models.push(record);await save();console.log(`SAVED ${asset.id} triangles=${record.triangles} credits=${record.consumedCredits}`);
}
if(queue.some(a=>!refs.references.some(r=>r.id===a.id)))throw new Error('Finish and inspect all clean references first.');
if(!corrections.references.some(r=>r.id==='merchant_schooner')||!corrections.references.some(r=>r.id==='patrol_cutter'))throw new Error('Finish and inspect corrected ship references first.');
const balance=await meshy(['balance']),estimate=queue.filter(a=>!manifest.models.some(m=>m.id===a.id)).length*15;if(balance.result.balance<estimate)throw new Error(`Model stage needs approximately ${estimate} credits; balance ${balance.result.balance}`);console.log(`PLAN ${queue.length} models estimate=${estimate} credits`);
async function worker(){while(!halted){const asset=queue[next++];if(!asset)return;try{await generate(asset)}catch(error){halted=true;process.exitCode=1;console.error(`STOPPED ${asset.id}: ${error.message}`);if(error.details)console.error(JSON.stringify(error.details))}}}
await Promise.all([worker(),worker()]);await tail;console.log(`FINISHED models=${manifest.models.length} halted=${halted}`);
