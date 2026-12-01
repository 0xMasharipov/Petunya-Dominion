// Official rootless Meshy CLI runner. Credentials stay in Meshy's own user store.
import {spawn} from 'node:child_process';
const child=spawn(process.platform==='win32'?'npm.cmd':'npm',[
 'exec','--yes','--package=meshy-cli@0.8.6','--','meshy',...process.argv.slice(2),
],{stdio:'inherit'});
child.on('error',error=>{console.error(error.message);process.exitCode=1});
child.on('exit',(code,signal)=>{if(signal)process.kill(process.pid,signal);else process.exitCode=code??1});
