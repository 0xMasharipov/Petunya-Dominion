import {existsSync,readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
// Credentials remain in the child environment and never appear in command arguments.
let token=process.env.VERCEL_TOKEN;
if(!token&&existsSync('env.local')){
 const line=readFileSync('env.local','utf8').split(/\r?\n/).find(line=>/^\s*(?:export\s+)?VERCEL_API_KEY\s*=/.test(line));
 if(line){token=line.slice(line.indexOf('=')+1).trim();if((token.startsWith('"')&&token.endsWith('"'))||(token.startsWith("'")&&token.endsWith("'")))token=token.slice(1,-1)}
}
const local='/tmp/ubpoint-vercel-cli/node_modules/.bin/vercel';
const cli=process.env.VERCEL_CLI??(existsSync(local)?local:'npx');
const args=[...(cli==='npx'?['--yes','vercel@58.9.0']:[]),'deploy','--prod','--yes'];
const child=spawn(cli,args,{stdio:['inherit','pipe','pipe'],env:{...process.env,...(token?{VERCEL_TOKEN:token}:{}),VERCEL_TELEMETRY_DISABLED:'1'}});
const redact=message=>token?message.split(token).join('[redacted]'):message;
child.stdout.on('data',chunk=>process.stdout.write(redact(chunk.toString())));child.stderr.on('data',chunk=>process.stderr.write(redact(chunk.toString())));
child.on('error',error=>{console.error(redact(error.message));process.exitCode=1});
child.on('close',code=>{if(code!==0)console.error('Vercel deployment did not complete. Check network access and the deployment account.');process.exitCode=code??1});
