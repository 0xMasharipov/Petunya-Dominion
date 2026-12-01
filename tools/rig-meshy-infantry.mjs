import {mkdir,readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {meshy,waitMeshy} from './meshy-cli.mjs';
const allowed=['militia','line_infantry','rifle_company','skirmishers','engineers','forester_rifles'],ids=process.argv.slice(2).length?process.argv.slice(2):allowed;
if(ids.some(id=>!allowed.includes(id)))throw new Error('Only the inspected humanoid infantry may use this rigging pipeline.');
const root=process.cwd(),base=path.join(root,'.local-authoring/meshy'),runtime=path.join(root,'apps/web/public/assets/meshy/v1'),models=JSON.parse(await readFile(path.join(runtime,'units-manifest.json'),'utf8'));
let manifest={version:1,rigs:[]};const manifestFile=path.join(runtime,'rigs-manifest.json');try{manifest=JSON.parse(await readFile(manifestFile,'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
const json=(file,value)=>writeFile(file,JSON.stringify(value,null,2)+'\n');const exists=async file=>{try{return (await stat(file)).isFile()}catch{return false}};let next=0,halted=false,tail=Promise.resolve();
const balance=await meshy(['balance']),remaining=ids.filter(id=>!manifest.rigs.some(r=>r.id===id));if(balance.result.balance<remaining.length*5)throw new Error('Insufficient balance for the planned rigs.');await mkdir(path.join(runtime,'animations'),{recursive:true});console.log(`PLAN rigs=${remaining.length} estimate=${remaining.length*5} credits`);
async function rig(id){
 if(manifest.rigs.some(r=>r.id===id)){console.log(`REUSED ${id}`);return}
 const source=models.models.find(m=>m.id===id);if(!source)throw new Error(`Inspected humanoid is not ready: ${id}`);
 await meshy(['inspect','faces','--model',path.join(root,'apps/web/public',source.path),'--max-faces','300000']);
 const dir=path.join(base,'rigs',id);await mkdir(dir,{recursive:true});let task;
 try{task=JSON.parse(await readFile(path.join(dir,'task.json'),'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
 if(!task){if(halted)return;const r=await meshy(['rigging','create','--input-task-id',source.taskId,'--height-meters','1.7','--operation-id',`petunya-rig-${id}-v1`,'--async']);const taskId=r.result?.submission?.task_id??r.result?.task_id;if(!taskId)throw new Error(`Unknown rig submission: ${id}`);task={resource:'rigging',taskId,parentTaskId:source.taskId};await json(path.join(dir,'task.json'),task);console.log(`ACCEPTED ${id} ${taskId}`)}
 const completed=await waitMeshy(task.resource,task.taskId);await json(path.join(dir,'completed.json'),completed);
 const listing=await meshy(['download','--resource',task.resource,'--task-id',task.taskId,'--list']);await json(path.join(dir,'assets.json'),listing);const assets=listing.result.assets,files={};
 for(const [kind,pattern]of [['rigged',/rigged_character_glb_url$/],['walking',/basic_animations\.walking_glb_url$/],['running',/basic_animations\.running_glb_url$/]]){
  const asset=assets.find(a=>pattern.test(a.key));if(!asset)throw new Error(`Expected ${kind} GLB is missing for ${id}; keep the existing task and inspect its assets.`);
  const output=path.join(runtime,'animations',`${id}-${kind}.glb`);
  if(!await exists(output)){const downloaded=await meshy(['download','--resource',task.resource,'--task-id',task.taskId,'--asset',asset.key,'--output',output,'--workspace',root]);await json(path.join(dir,kind+'-download.json'),downloaded)}
  const bytes=await readFile(output);if(bytes.toString('utf8',0,4)!=='glTF'||bytes.readUInt32LE(8)!==bytes.length)throw new Error(`Invalid rig GLB: ${id} ${kind}`);
  const inspection=await meshy(['inspect','faces','--model',output,'--max-faces','300000']);files[kind]={path:`/assets/meshy/v1/animations/${id}-${kind}.glb`,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,triangles:inspection.result.face_count};
 }
 const record={id,...task,consumedCredits:completed.result.task.consumed_credits,heightMeters:1.7,files,preview:source.preview};manifest.rigs.push(record);tail=tail.then(()=>json(manifestFile,manifest));await tail;console.log(`SAVED ${id} credits=${record.consumedCredits} with walking/running`);
}
async function worker(){while(!halted){const id=ids[next++];if(!id)return;try{await rig(id)}catch(error){halted=true;process.exitCode=1;console.error(`STOPPED ${id}: ${error.message}`);if(error.details)console.error(JSON.stringify(error.details))}}}
await Promise.all([worker(),worker()]);await tail;console.log(`FINISHED rigs=${manifest.rigs.length} halted=${halted}`);
