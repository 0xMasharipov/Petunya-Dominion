import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,symlink,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {chromium} from '@playwright/test';
import {startDesktopServer} from '../apps/desktop/src/server.mjs';
import {buildDesktopRenderProbe} from '../tools/build-desktop-render-probe.mjs';
import modelProbeIds from '../apps/desktop/src/model-probe-catalog.json' with {type:'json'};

test('desktop security policy permits embedded Meshy textures to decode and upload on high and low',{timeout:180000},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'petunya-textures-'));let server,browser;
 try{
  await symlink(resolve('apps/web/public/assets'),join(dir,'assets'),'dir');
  await writeFile(join(dir,'index.html'),'<!doctype html><title>Desktop texture verification</title><link rel="icon" href="data:,">');
  await buildDesktopRenderProbe(join(dir,'desktop-render-probe.js'));
  server=await startDesktopServer({assets:dir,port:0});
  browser=await chromium.launch({headless:true,executablePath:process.env.PETUNYA_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(server.origin);const reports=[];
  try{for(const quality of ['high','low'])reports.push(await page.evaluate(async quality=>{const {verifyModelTextures}=await import('/desktop-render-probe.js');return verifyModelTextures(quality)},quality))}catch(error){console.error(JSON.stringify({errors}));throw error}
  assert.deepEqual(errors,[]);assert.deepEqual(reports[0].models.map(model=>model.id),modelProbeIds);
  for(const high of reports[0].models){const low=reports[1].models.find(m=>m.id===high.id);assert.equal(low.textures,high.textures);assert.equal(low.colorMaps,high.colorMaps);assert.ok(low.triangles<=high.triangles)}
  await mkdir('artifacts/desktop',{recursive:true});await writeFile('artifacts/desktop/texture-verification.json',JSON.stringify({reports,errors},null,2)+'\n');console.log(JSON.stringify(reports));
 }finally{await browser?.close();await server?.close();await rm(dir,{recursive:true,force:true})}
});
