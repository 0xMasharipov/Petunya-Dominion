import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const base='https://petunya-wars.vercel.app',hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const art=JSON.parse(await readFile('apps/web/public/assets/campaign-polish/v1/manifest.json','utf8'));
const modelRoot='/assets/campaign/models/',runtimeModels=await Promise.all((await readdir('apps/web/public'+modelRoot)).map(async name=>({path:modelRoot+name,sha256:hash(await readFile('apps/web/public'+modelRoot+name))})));
for(const species of ['sheep','cow','horse'])assert.ok(runtimeModels.some(m=>m.path.endsWith('animal_'+species+'.fbx')));
assert.equal(art.length,90);const queue=[...art,...runtimeModels],verified=[];
async function worker(){while(queue.length){const asset=queue.shift(),response=await fetch(base+asset.path,{signal:AbortSignal.timeout(60000)});assert.equal(response.status,200,asset.path);assert.equal(hash(Buffer.from(await response.arrayBuffer())),asset.sha256,asset.path);verified.push(asset.path)}}
await Promise.all(Array.from({length:4},worker));
const horse=modelRoot+'animal_horse.fbx';
const expected=JSON.parse(await readFile('apps/web/public/content-manifest.json','utf8')),manifest=await fetch(base+'/content-manifest.json');assert.deepEqual(await manifest.json(),expected);
const health=await (await fetch(base+'/api/health')).json();assert.equal(health.ok,true);assert.equal(health.contentVersion,expected.version);assert.equal(health.transport,'http');
const local=await readFile('apps/web/dist/index.html','utf8'),entry=local.match(/src="([^"]+\.js)"/)?.[1],html=await (await fetch(base)).text();assert.ok(entry&&html.includes(entry),'Production must serve the verified build');
const browser=JSON.parse(await readFile('artifacts/campaign-polish/browser.json','utf8'));assert.equal(browser.ok,true);assert.equal(browser.cancelledLoading,true);
const core=await readFile('artifacts/campaign-polish/core-tests.log','utf8');assert.match(core,/pass 141/);assert.match(core,/fail 0/);assert.match(core,/skipped 0/);
const mobile=JSON.parse(await readFile('artifacts/mobile-controls/browser.json','utf8'));assert.equal(mobile.ok,true);
const report={mobile,date:new Date().toISOString(),ok:true,base,entry,health,assets:verified.filter(p=>!p.startsWith(modelRoot)).sort(),runtimeModels:runtimeModels.map(m=>m.path),constructionPortraits:art.filter(a=>a.kind==='building').length,horse,coreTests:141,browser,renderBefore:JSON.parse(await readFile('artifacts/campaign-polish/render-before.json','utf8')),renderAfter:JSON.parse(await readFile('artifacts/campaign-polish/render-after.json','utf8'))};
await mkdir('artifacts/campaign-polish',{recursive:true});await writeFile('artifacts/campaign-polish/production.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({ok:true,base,entry,assets:art.length,runtimeModels:runtimeModels.length,constructionPortraits:report.constructionPortraits,coreTests:141,health}));
