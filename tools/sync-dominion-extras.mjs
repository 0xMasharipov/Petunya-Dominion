// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
const prepared=JSON.parse(await readFile('.local-authoring/dominion-extra/prepared/manifest.json','utf8'));
const plan=JSON.parse(await readFile('tools/dominion-extra-plan.json','utf8'));
const out='apps/web/public/assets/dominion-extras/v1';await mkdir(out,{recursive:true});
const previous=await readFile(out+'/manifest.json','utf8').then(JSON.parse,()=>({images:[]}));
const models=[];
for(const record of prepared.models){
 await copyFile(record.path,`${out}/${record.id}.glb`);
 const {path:authoringPath,...model}=record,selection=plan.find(p=>p.id===record.id);if(selection.originalCatalog)model.originalCatalog=selection.originalCatalog;if(selection.originalFilename)model.originalFilename=selection.originalFilename;
 models.push({...model,role:plan.find(p=>p.id===record.id).role,path:`/assets/dominion-extras/v1/${record.id}.glb`,processingCredits:0});
}
const changed=new Set(models.filter(m=>previous.models?.find(p=>p.id===m.id)?.sha256!==m.sha256).map(m=>m.id));
for(const [id,parts]of Object.entries({'working-harbor':['storage-shack','harbor-crane','lanternlit-wooden-dock'],'working-harbor-1':['storage-shack','harbor-crane','lanternlit-wooden-dock'],'working-harbor-2':['harbor-warehouse','harbor-crane','lanternlit-harbor-pier'],'working-harbor-3':['brickworks-port','harbor-crane','lanternlit-harbor-pier']}))if(parts.some(part=>changed.has(part)))changed.add(id);
const verification=previous.rendererVerification?{...previous.rendererVerification,reports:previous.rendererVerification.reports.filter(r=>!changed.has(r.id))}:undefined;
await writeFile(out+'/manifest.json',JSON.stringify({version:1,provider:'Owner-supplied Meshy-labeled exports; provider task ownership and source rights not independently verified',newGeneration:false,models,images:(previous.images??[]).filter(i=>!changed.has(i.sourceModel)),rendererVerification:verification},null,2)+'\n');
console.log(JSON.stringify({models:models.length,bytes:models.reduce((s,m)=>s+m.bytes,0),triangles:models.reduce((s,m)=>s+m.triangles,0)}));
