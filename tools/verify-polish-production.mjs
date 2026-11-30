import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const base='https://petunya-wars.vercel.app',hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const art=JSON.parse(await readFile('apps/web/public/assets/campaign-polish/v1/manifest.json','utf8'));
assert.equal(art.length,90);const queue=[...art],verified=[];
async function worker(){while(queue.length){const asset=queue.shift(),response=await fetch(base+asset.path,{signal:AbortSignal.timeout(60000)});assert.equal(response.status,200,asset.path);assert.equal(hash(Buffer.from(await response.arrayBuffer())),asset.sha256,asset.path);verified.push(asset.path)}}
await Promise.all(Array.from({length:4},worker));
const horse='/assets/campaign/models/animal_horse.fbx',horseResponse=await fetch(base+horse);assert.equal(horseResponse.status,200);assert.equal(hash(Buffer.from(await horseResponse.arrayBuffer())),hash(await readFile('apps/web/public'+horse)));
const expected=JSON.parse(await readFile('apps/web/public/content-manifest.json','utf8')),manifest=await fetch(base+'/content-manifest.json');assert.deepEqual(await manifest.json(),expected);
const health=await (await fetch(base+'/api/health')).json();assert.equal(health.ok,true);assert.equal(health.contentVersion,expected.version);assert.equal(health.transport,'http');
const local=await readFile('apps/web/dist/index.html','utf8'),entry=local.match(/src="([^"]+\.js)"/)?.[1],html=await (await fetch(base)).text();assert.ok(entry&&html.includes(entry),'Production must serve the verified build');
const browser=JSON.parse(await readFile('artifacts/campaign-polish/browser.json','utf8'));assert.equal(browser.ok,true);assert.equal(browser.cancelledLoading,true);
const core=await readFile('artifacts/campaign-polish/core-tests.log','utf8');assert.match(core,/pass 139/);assert.match(core,/fail 0/);assert.match(core,/skipped 0/);
const report={date:new Date().toISOString(),ok:true,base,entry,health,assets:verified.sort(),constructionPortraits:art.filter(a=>a.kind==='building').length,horse,coreTests:139,browser,renderBefore:JSON.parse(await readFile('artifacts/campaign-polish/render-before.json','utf8')),renderAfter:JSON.parse(await readFile('artifacts/campaign-polish/render-after.json','utf8'))};
await mkdir('artifacts/campaign-polish',{recursive:true});await writeFile('artifacts/campaign-polish/production.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({ok:true,base,entry,assets:verified.length,constructionPortraits:report.constructionPortraits,coreTests:139,health}));
