// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,mkdir,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {generateProvenance,fileLicense} from '../tools/project-provenance.mjs';
const sha=value=>createHash('sha256').update(value).digest('hex');
function git(cwd,...args){const r=spawnSync('git',args,{cwd,encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim()}
test('provenance hashes committed bytes, excludes private/uncommitted files and keeps SPDX license boundaries',async t=>{
 const cwd=await mkdtemp(join(tmpdir(),'petunya-origin-test-'));t.after(()=>rm(cwd,{recursive:true,force:true}));git(cwd,'init','-q');git(cwd,'config','user.name','Test fixture');git(cwd,'config','user.email','fixture@example.invalid');
 await writeFile(join(cwd,'LICENSE'),'Fixture license, not an ownership claim.\n');await writeFile(join(cwd,'game.ts'),'export const version=1;\n');
 await writeFile(join(cwd,'package-lock.json'),JSON.stringify({packages:{'':{version:'0.3.0'},'node_modules/library':{version:'1.0.0',license:'MIT',resolved:'https://registry.example/library.tgz?token=must-not-leak'}}}));await symlink('untracked-secret.txt',join(cwd,'pointer'));git(cwd,'add','.');git(cwd,'commit','-qm','Source fixture');const commit=git(cwd,'rev-parse','HEAD');
 await writeFile(join(cwd,'game.ts'),'Uncommitted change');await writeFile(join(cwd,'untracked-secret.txt'),'private content');
 const result=await generateProvenance({cwd,outDir:'proof',created:'2026-12-01T00:00:00Z'}),source=JSON.parse(await readFile(result.sourcePath)),spdx=JSON.parse(await readFile(result.spdxPath));assert.equal(source.sourceCommit,commit);assert.equal(source.files.find(f=>f.path==='game.ts').sha256,sha('export const version=1;\n'));assert.ok(!source.files.some(f=>f.path==='untracked-secret.txt'));assert.equal(source.files.find(f=>f.path==='pointer').sha256,sha('untracked-secret.txt'));
 assert.equal(source.contentSetSha256,sha(JSON.stringify(source.files.map(({path,sha256})=>({path,sha256})))+'\n'));assert.equal(spdx.spdxVersion,'SPDX-2.3');assert.equal(spdx.packages[0].licenseDeclared,'LicenseRef-Petunya-Proprietary-1.0');assert.equal(spdx.packages[1].licenseDeclared,'MIT');assert.equal(spdx.packages[1].licenseConcluded,'NOASSERTION');assert.ok(!JSON.stringify(spdx).includes('must-not-leak'));
 const again=await generateProvenance({cwd,outDir:'proof-again',created:'2026-12-01T00:00:00Z'});assert.equal(again.contentSetSha256,result.contentSetSha256);assert.equal(fileLicense('apps/web/public/assets/campaign/models/animal_pig.fbx'),'CC0-1.0');assert.equal(fileLicense('apps/web/public/assets/meshy/v1/buildings/bank.glb'),'NOASSERTION');assert.match(fileLicense('apps/web/src/campaign/assets/nature-meshes.json'),/^CC0-1.0 AND /);
});
test('README architecture, download links, policy files and installer legal payload are consistent',async()=>{
 const readme=await readFile('README.rst','utf8');assert.ok(readme.includes('Intellectual Property and AI Usage Policy'));assert.ok(readme.includes('Windows-x64-Setup.exe'));assert.ok(readme.includes('Linux-x86_64.AppImage'));assert.ok(!readme.includes('installer itself is not built yet'));assert.ok(!readme.includes('petunya-wars.vercel.app'));assert.ok(readme.includes('Architecture'));assert.ok(readme.includes('Why Electron?'));assert.ok(readme.includes('Why TypeScript'));assert.ok(!readme.includes('petunya-dominion-banner'));assert.ok(!readme.includes('wordmark-v4'));assert.ok(!readme.includes('AGENTS.md'));
 for(const match of readme.matchAll(/<([^>]+)>`_/g)){const target=match[1];if(/^(https?:|mailto:)/.test(target))continue;await readFile(target.split('#')[0]) .catch(async error=>{if(error.code==='EISDIR')return;throw error})}
 for(const image of readme.matchAll(/^\.\. image:: (.+)$/gm))assert.ok((await readFile(image[1])).length>0);
 assert.equal(await readFile('LICENSE','utf8'),await readFile('LICENSES/LicenseRef-Petunya-Proprietary-1.0.txt','utf8'));
 const config=JSON.parse(await readFile('packaging/electron-builder.json','utf8'));for(const target of ['legal/LICENSE','legal/NOTICE','legal/INTELLECTUAL-PROPERTY.rst','legal/THIRD-PARTY-NOTICES.rst','legal/third-party'])assert.ok(config.extraResources.some(entry=>entry.to===target));assert.equal(config.nsis.license,'LICENSE');
 const root=JSON.parse(await readFile('package.json','utf8')),desktop=JSON.parse(await readFile('apps/desktop/package.json','utf8'));assert.equal(root.license,'LicenseRef-Petunya-Proprietary-1.0');assert.equal(desktop.license,root.license);
});
