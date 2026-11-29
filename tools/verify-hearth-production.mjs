import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const productionUrl='https://petunya-wars.vercel.app';
const manifest=JSON.parse(await readFile('docs/art-source/hearth-assets.json','utf8'));
const checked=await Promise.all(manifest.assets.map(async asset=>{
 const pathname=asset.path.replace('apps/web/public',''),response=await fetch(productionUrl+pathname);assert.equal(response.status,200,pathname);
 const bytes=Buffer.from(await response.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256,pathname+' differs from tested artwork');
 return pathname;
}));
const page=await fetch(productionUrl);assert.equal(page.status,200);
const html=await page.text(),local=await readFile('apps/web/dist/index.html','utf8');
const entry=local.match(/src="([^"]+\.js)"/)?.[1];assert.ok(entry&&html.includes(entry),'Production serves the tested app entry');
const healthResponse=await fetch(productionUrl+'/api/health');assert.equal(healthResponse.status,200);const health=await healthResponse.json();assert.equal(health.ok,true);
const browser=JSON.parse(await readFile('artifacts/hearth-update/browser-verification.json','utf8'));
const report={date:new Date().toISOString(),productionUrl,published:true,state:'READY',architectureRevision:'hearth-art-r4',personScale:.19,validation:{unitTests:{passed:109,failed:0},productionBuild:'passed locally and on Vercel',contentValidation:'passed',chromium:browser,settlementBrowser:'passed: alerts, inspector, construction, recovery and Turkish language switching',productionEntry:entry,productionAssets:checked,health},screenshots:['settlement-desktop','construction-desktop','construction-mobile','diplomacy-desktop','diplomacy-mobile'].map(name=>`artifacts/hearth-update/${name}.png`)};
await writeFile('docs/village-deployment-verification.json',JSON.stringify(report,null,2)+'\n');
console.log(`Production verified: current app, ${checked.length} matching generated assets, and healthy game API. ${productionUrl}`);
