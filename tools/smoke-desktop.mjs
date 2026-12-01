import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const platform=process.platform,out=path.resolve('artifacts/desktop');await mkdir(out,{recursive:true});
const executable=path.resolve(platform==='win32'?'release/win-unpacked/Petunya Dominion.exe':'release/linux-unpacked/petunya-dominion');
const child=spawn(platform==='linux'?'xvfb-run':executable,platform==='linux'?['-a',executable,'--smoke-test']:['--smoke-test'],{env:{...process.env,PETUNYA_SMOKE_DATA:path.join(out,'profile-'+platform),PETUNYA_SMOKE_SCREENSHOT:path.join(out,'menu-'+platform+'.png')}});let stdout='',stderr='';child.stdout.on('data',v=>stdout+=v);child.stderr.on('data',v=>stderr+=v);const timeout=setTimeout(()=>child.kill(),90000);
const exit=await new Promise((done,reject)=>{child.once('error',reject);child.once('close',done)});clearTimeout(timeout);if(exit!==0)console.error(stderr.slice(-5000));assert.equal(exit,0,'Packaged game must start successfully');const record=stdout.split('\n').find(line=>line.startsWith('DESKTOP_SMOKE '));assert.ok(record,'Packaged game must return its smoke result');const result=JSON.parse(record.slice('DESKTOP_SMOKE '.length));assert.equal(result.menu,true);assert.equal(result.asset.ok,true);assert.equal(result.health.ok,true);assert.equal(result.desktop.platform,platform);await writeFile(path.join(out,'verification-'+platform+'.json'),JSON.stringify({ok:true,...result},null,2)+'\n');console.log(JSON.stringify(result));
