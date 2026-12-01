import {mkdir,readFile,writeFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {meshy,waitMeshy} from './meshy-cli.mjs';
const root=process.cwd(),authoring=path.join(root,'.local-authoring/meshy'),directory=path.join(authoring,'references');
const plan=JSON.parse(await readFile(path.join(authoring,'unit-reference-plan.json'),'utf8'));await mkdir(directory,{recursive:true});
let next=0,halted=false,tail=Promise.resolve(),manifest={version:1,references:[]};const manifestFile=path.join(directory,'manifest.json');
try{manifest=JSON.parse(await readFile(manifestFile,'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
const json=(file,value)=>writeFile(file,JSON.stringify(value,null,2)+'\n');
const exists=async file=>{try{return (await stat(file)).isFile()}catch{return false}};
function save(){tail=tail.then(()=>json(manifestFile,manifest));return tail}
async function generate(asset){
 if(manifest.references.some(r=>r.id===asset.id&&r.path))return;
 const dir=path.join(directory,asset.id);await mkdir(dir,{recursive:true});let task;
 try{task=JSON.parse(await readFile(path.join(dir,'task.json'),'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
 if(!task){
  if(halted)return;const result=await meshy(['image-to-image','create','--ai-model','gpt-image-2-5-flare','--reference-image-urls',asset.reference,'--prompt',asset.prompt,'--aspect-ratio',asset.aspect,'--operation-id',`petunya-reference-${asset.id}-v1`,'--async']);
  const taskId=result.result?.submission?.task_id??result.result?.task_id;if(!taskId)throw new Error(`Unknown reference submission: ${asset.id}`);task={resource:'image-to-image',taskId};await json(path.join(dir,'task.json'),task);console.log(`ACCEPTED ${asset.id} ${taskId}`);
 }
 const completed=await waitMeshy(task.resource,task.taskId);await json(path.join(dir,'completed.json'),completed);
 const result=await meshy([task.resource,'get',task.taskId,'-o',path.join(dir,'delivery'),'--workspace',root]);await json(path.join(dir,'download.json'),result);
 const image=(result.result?.downloads?.files??[]).find(f=>/image/.test(f.key)&&/\.(png|jpe?g|webp)$/i.test(f.path));if(!image)throw new Error(`No downloaded reference image: ${asset.id}`);
 manifest.references=manifest.references.filter(r=>r.id!==asset.id);manifest.references.push({id:asset.id,...task,path:path.relative(root,image.path),consumedCredits:completed.result.task.consumed_credits});await save();console.log(`SAVED ${asset.id} credits=${completed.result.task.consumed_credits}`);
}
const balance=await meshy(['balance']);const remaining=plan.assets.filter(a=>!manifest.references.some(r=>r.id===a.id)).length;
if(balance.result.balance<remaining*12)throw new Error(`Reference set needs approximately ${remaining*12} credits; balance ${balance.result.balance}`);
console.log(`PLAN references=${remaining} estimate=${remaining*12} credits`);
async function worker(){while(!halted){const asset=plan.assets[next++];if(!asset)return;try{await generate(asset)}catch(error){halted=true;process.exitCode=1;console.error(`STOPPED ${asset.id}: ${error.message}`);if(error.details)console.error(JSON.stringify(error.details))}}}
await Promise.all([worker(),worker()]);await tail;console.log(`FINISHED references=${manifest.references.length} halted=${halted}`);
