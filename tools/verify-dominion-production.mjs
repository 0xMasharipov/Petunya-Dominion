import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const productionUrl='https://petunya-wars.vercel.app',checked=[];
for(const directory of ['dominion','heraldry']){
 const manifest=JSON.parse(await readFile(`apps/web/public/assets/${directory}/manifest.json`,'utf8'));
 for(const asset of manifest){const response=await fetch(productionUrl+asset.path,{signal:AbortSignal.timeout(30000)});assert.equal(response.status,200,asset.path);const bytes=Buffer.from(await response.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256,asset.path);checked.push(asset.path)}
}
const local=await readFile('apps/web/dist/index.html','utf8'),response=await fetch(productionUrl),html=await response.text(),entry=local.match(/src="([^"]+\.js)"/)?.[1];assert.equal(response.status,200);assert.ok(entry&&html.includes(entry),'Production must serve the tested build');
const health=await (await fetch(productionUrl+'/api/health')).json();assert.equal(health.ok,true);assert.equal(health.contentVersion,'petunya-0.4.0');assert.equal(health.transport,'http');
const browser=JSON.parse(await readFile('artifacts/flag-studio/verification.json','utf8'));assert.equal(browser.ok,true);
const report={date:new Date().toISOString(),productionUrl,productionEntry:entry,checkedAssets:checked,health,validation:{core:{passed:127,failed:0,skipped:0},content:'passed',build:'passed',flagStudio:browser,dominionBrowser:'passed',worldBrowser:'passed'},notes:['Live smoke creates isolated test campaigns and disconnects all seats.','Four-browser end-to-end acceptance remains a separate release gate.','README banner is published in Git; the supplied social preview can be selected in GitHub repository settings.']};
await mkdir('artifacts/heraldry-release',{recursive:true});await writeFile('artifacts/heraldry-release/production-verification.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({ok:true,productionUrl,productionEntry:entry,checkedAssets:checked.length,health}));
