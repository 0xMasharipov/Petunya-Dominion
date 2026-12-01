// Task-scoped Meshy delivery. Signed provider responses stay in ignored authoring storage.
import {existsSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=process.cwd(),privateDir=resolve('.local-authoring/release-v040');
const cli=process.env.MESHY_CLI??(existsSync('/tmp/petunya-meshy-cli/node_modules/.bin/meshy')?'/tmp/petunya-meshy-cli/node_modules/.bin/meshy':'meshy');
const specs={
 town_hall:{faces:14000,prompt:'An elegant eighteenth century European civic center for a historical city-building game. Compact symmetrical limestone town hall, central arched entrance with stone steps, open colonnaded loggia, tall rectangular windows, terracotta hipped roof, small octagonal clock cupola, refined carved cornices, bronze civic bell. Warm ivory stone, muted green shutters, weathered copper details. One standalone building on a thin flat foundation, no island, no landscape, no banners or text. Beautiful believable architectural proportions, readable at isometric game distance.'},
 citizen_man:{faces:4000,person:true,prompt:'One full body eighteenth century European male harbor citizen, adult artisan, natural human proportions, linen cream shirt with rolled sleeves, muted sage waistcoat, brown trousers and worn leather boots, short brown hair. Clear separated arms and legs in A pose, empty hands, facing forward. Historical city builder game character, hand painted real fabric and weathered leather, readable face, no base, no floor, no accessories crossing limbs, no weapons.'},
 citizen_woman:{faces:4000,person:true,prompt:'One full body eighteenth century European female city citizen, adult market worker, natural human proportions, cream linen blouse, muted rust bodice, ankle length olive skirt divided visibly enough to show separate legs, brown leather boots, brown hair tied back. Clear separated arms and legs in A pose, empty hands, facing forward. Historical city builder game character, hand painted realistic fabric, readable face, no base, no floor, no items crossing limbs.'},
 line_infantry:{faces:5000,person:true,prompt:'One full body eighteenth century European line infantry soldier, natural human proportions, deep forest green wool coat with cream cross belts, cream trousers, black leather boots, black shako hat with small brass plate, clean readable face. Arms and legs clearly separated in A pose, empty hands for animation, no rifle crossing body. Historical strategy game character, hand painted worn wool and leather and brass textures, no pedestal, no terrain.'},
 officer:{faces:5000,person:true,prompt:'One full body eighteenth century European naval infantry officer, natural human proportions, dark navy long military coat, restrained gold shoulder braid, cream waistcoat, dark trousers, brown boots, black tricorn hat, clean readable face. Clear separated limbs in A pose, empty hands for animation, no sword crossing body, no cape. Historical city builder strategy game character, hand painted worn cloth, leather and brass, no floor, no base.'},
};
await mkdir(privateDir,{recursive:true});
async function run(args){return new Promise((yes,no)=>{const child=spawn(cli,[...args,'--format','json','--no-update-check'],{stdio:['ignore','pipe','pipe']});let out='';child.stdout.on('data',b=>out+=b);child.stderr.resume();child.on('error',no);child.on('exit',code=>{let data;try{data=JSON.parse(out)}catch{no(new Error('Meshy returned no JSON; inspect the existing operation before retrying'));return}if(code||!data.ok){const e=new Error(data.error?.message??'Meshy failed');e.exitCode=code;no(e)}else yes(data)})})}
async function read(name){try{return JSON.parse(await readFile(resolve(privateDir,name+'.json'),'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e}}
async function save(name,data){await writeFile(resolve(privateDir,name+'.json'),JSON.stringify(data,null,2)+'\n')}
const phase=process.argv[2],keys=process.argv.slice(3).length?process.argv.slice(3):Object.keys(specs);
for(const key of keys){
 const spec=specs[key];
 if(phase==='start'){
  if(await read(key+'-preview')){console.log('REUSED preview '+key);continue}
  const data=await run(['text-to-3d','create','--mode','preview','--model-type','smart-topology','--target-polycount',String(spec.faces),'--prompt',spec.prompt,...(spec.person?['--pose-mode','a-pose']:[]),'--target-formats','glb','--operation-id','petunya-v040-'+key,'--async']);await save(key+'-preview',data);console.log('ACCEPTED '+key+' '+data.result.submission.task_id);
 }else if(phase==='wait'){
  const task=await read(key+'-refine')??await read(key+'-preview');const id=task.result?.submission?.task_id??task.id;
  let data;for(;;){try{data=await run(['text-to-3d','wait',id,'--timeout','600']);break}catch(e){if(e.exitCode!==8)throw e;console.log('RESUMING '+key+' '+id)}}
  await save(key+'-complete',data);console.log('COMPLETE '+key+' '+id+' credits='+data.result.task.consumed_credits);
 }else if(phase==='refine'){
  if(await read(key+'-refine')){console.log('REUSED refine '+key);continue}
  const task=await read(key+'-preview'),id=task.result?.submission?.task_id??task.id;
  const data=await run(['text-to-3d','create','--mode','refine','--preview-task-id',id,'--enable-pbr','true','--texture-resolution','2k','--target-formats','glb','--operation-id','petunya-v040-'+key+'-refine','--async']);await save(key+'-refine',data);console.log('ACCEPTED refine '+key+' '+data.result.submission.task_id);
 }else if(phase==='rig'){
  if(!spec?.person)throw new Error('Only inspected humanoids may be rigged');
  const file=resolve('apps/web/public/assets/meshy/v2',key+'.glb');
  await run(['inspect','faces','--model',file,'--max-faces','300000']);
  if(await read(key+'-rig')){console.log('REUSED rig '+key);continue}
  const source=await read(key+'-refine');
  const data=await run(['rigging','create','--input-task-id',source.result.submission.task_id,'--height-meters','1.7','--operation-id','petunya-v040-'+key+'-rig','--async']);await save(key+'-rig',data);console.log('ACCEPTED rig '+key+' '+data.result.submission.task_id);
 }else if(phase==='rig-wait'){
  const task=await read(key+'-rig'),id=task.result.submission.task_id;
  const data=await run(['rigging','wait',id,'--timeout','1200']);await save(key+'-rig-complete',data);console.log('COMPLETE rig '+key+' '+id+' credits='+data.result.task.consumed_credits);
  const list=await run(['download','--resource','rigging','--task-id',id,'--list']);await save(key+'-rig-assets',list);
  for(const [kind,pattern] of [['rigged',/rigged_character_glb_url$/],['walking',/basic_animations\.walking_glb_url$/],['running',/basic_animations\.running_glb_url$/]]){
   const asset=list.result.assets.find(a=>pattern.test(a.key));if(!asset)throw new Error('Missing '+kind+' for '+key+'; inspect existing task');
   await run(['download','--resource','rigging','--task-id',id,'--asset',asset.key,'--output',resolve('apps/web/public/assets/meshy/v2',key+'-'+kind+'.glb'),'--workspace',root]);
  }
  console.log('DOWNLOADED animations '+key);
 }else if(phase==='download'){
  const task=await read(key+'-refine'),id=task.result.submission.task_id,dir=resolve('apps/web/public/assets/meshy/v2');await mkdir(dir,{recursive:true});
  await run(['download','--resource','text-to-3d','--task-id',id,'--model-format','glb','--output',resolve(dir,key+'.glb'),'--workspace',root]);
  const list=await run(['download','--resource','text-to-3d','--task-id',id,'--list']);await save(key+'-assets',list);
  const preview=list.result.assets.find(a=>a.kind==='thumbnail'||a.key.startsWith('thumbnail'));
  if(preview)await run(['download','--resource','text-to-3d','--task-id',id,'--asset',preview.key,'--output',resolve(dir,key+'-preview.png'),'--workspace',root]);
  const faces=await run(['inspect','faces','--model',resolve(dir,key+'.glb'),'--max-faces','300000']);await save(key+'-inspection',faces);console.log('DOWNLOADED '+key+' '+id+' faces='+faces.result.face_count);
 }
}
