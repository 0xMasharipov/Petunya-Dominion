import {spawn} from 'node:child_process';
import {mkdir,writeFile,readdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import modelProbeIds from '../apps/desktop/src/model-probe-catalog.json' with {type:'json'};
const platform=process.platform,out=path.resolve('artifacts/desktop');await mkdir(out,{recursive:true});
const packed=path.resolve(platform==='win32'?'release/win-unpacked/Petunya Dominion.exe':platform==='darwin'?'release/mac-universal/Petunya Dominion.app/Contents/MacOS/Petunya Dominion':'release/linux-unpacked/petunya-dominion');
async function check(executable,mode,flags=[]){
 const argv=['--smoke-test',...flags],child=spawn(platform==='linux'?'xvfb-run':executable,platform==='linux'?['-a',executable,...argv]:argv,{env:{...process.env,...(executable.endsWith('.AppImage')?{APPIMAGE_EXTRACT_AND_RUN:'1'}:{}),PETUNYA_SMOKE_DATA:path.join(out,'profile-'+platform+'-'+mode),PETUNYA_SMOKE_SCREENSHOT:path.join(out,'menu-'+platform+'-'+mode+'.png')}});
 let stdout='',stderr='';child.stdout.on('data',v=>stdout+=v);child.stderr.on('data',v=>stderr+=v);const timeout=setTimeout(()=>child.kill(),180000);
 const exit=await new Promise((done,reject)=>{child.once('error',reject);child.once('close',done)});clearTimeout(timeout);if(exit!==0)console.error(JSON.stringify({mode,exit,stdoutTail:stdout.slice(-5000),stderrTail:stderr.slice(-5000)}));assert.equal(exit,0,'Packaged game must start successfully: '+mode);
 const record=stdout.match(/DESKTOP_SMOKE (\{[^\r\n]*\})/)?.[1];if(!record)console.error(JSON.stringify({mode,stdoutTail:stdout.slice(-2000),stderrTail:stderr.slice(-2000)}));assert.ok(record,'Packaged game must return its smoke result: '+mode);const result=JSON.parse(record);
 assert.equal(result.menu,true);assert.equal(result.asset.ok,true);assert.equal(result.health.ok,true);assert.equal(result.wasm,true);assert.equal(result.desktop.platform,platform);assert.equal(result.startup.rendererSandbox,true);assert.equal(result.startup.noSandbox,false,'Do not silently bypass production sandboxing');
 for(const quality of ['high','low']){
  assert.deepEqual(result.render[quality].models.map(model=>model.id),modelProbeIds,'Decode and render the complete release model catalog under packaged CSP');
  for(const model of result.render[quality].models){assert.ok(model.colorMaps>0,model.id);assert.equal(model.decoded,true);assert.equal(model.uploaded,true)}
 }
 for(const high of result.render.high.models){const low=result.render.low.models.find(m=>m.id===high.id);assert.equal(low.colorMaps,high.colorMaps);assert.equal(low.textures,high.textures);assert.ok(low.triangles<=high.triangles)}
 if(mode==='network-crash'){assert.ok(result.startup.networkFailures>0,'Crash injection must really terminate the network utility');assert.ok(result.startup.attempts>1,'The initial navigation must exercise recovery')}
 if(mode==='network-compatibility'){assert.equal(result.startup.networkCompatibility,true);assert.equal(result.startup.networkUtilityPresent,false)}
 await writeFile(path.join(out,'verification-'+platform+'-'+mode+'.json'),JSON.stringify({ok:true,...result},null,2)+'\n');console.log(mode+' '+JSON.stringify(result));
}
if(!process.argv.includes('--appimage-only'))await check(packed,'normal');
if(platform==='linux'){
 if(!process.argv.includes('--appimage-only')){await check(packed,'network-crash',['--smoke-crash-network']);await check(packed,'network-compatibility',['--petunya-network-compatibility'])}
 const files=await readdir('release'),version=JSON.parse(await readFile('apps/desktop/package.json','utf8')).version,name=files.find(n=>n.endsWith('.AppImage')&&n.includes('-'+version+'-'));
 assert.ok(name,'Test the actual release AppImage, including its AppRun launcher');await check(path.resolve('release',name),'appimage');
}
