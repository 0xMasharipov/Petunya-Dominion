import {spawn} from 'node:child_process';
export function meshy(args){return new Promise((resolve,reject)=>{
 const child=spawn(process.execPath,['tools/meshy.mjs',...args,'--format','json','--no-update-check'],{cwd:process.cwd(),stdio:['ignore','pipe','pipe']});let stdout='';
 child.stdout.on('data',chunk=>stdout+=chunk);child.stderr.resume();child.on('error',reject);
 child.on('exit',code=>{let response;try{response=JSON.parse(stdout)}catch{reject(new Error(`Meshy did not return JSON (exit ${code}); recover the existing operation before retrying.`));return}
  if(code!==0||!response.ok){const error=new Error(response.error?.message??`Meshy exited ${code}`);error.exitCode=code;error.details=response.error;reject(error)}else resolve(response);
 });
})}
export async function waitMeshy(resource,id){const start=Date.now();for(;;){try{return await meshy([resource,'wait',id,'--timeout','600'])}catch(error){if(error.exitCode===8&&Date.now()-start<3600000){console.log(`RESUMING ${resource} ${id}`);continue}throw error}}}
