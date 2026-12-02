// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
const prepared=JSON.parse(await readFile('.local-authoring/dominion-v2/prepared/manifest.json','utf8')),catalog=JSON.parse(await readFile('dominion-v2/model-catalog.json','utf8'));
const out='apps/web/public/assets/dominion-models/v2';await mkdir(out,{recursive:true});let previous={images:[]};try{previous=JSON.parse(await readFile(out+'/manifest.json','utf8'))}catch{}
const models=[];
for(const m of prepared.models){const source=catalog.models.find(row=>row.id===m.number);await copyFile(m.path,out+'/'+m.id+'.glb');
 models.push(Object.fromEntries(['id','number','sourceSha256','sourceBytes','sourceTriangles','sha256','bytes','triangles','simplificationError','errorMetric','textureSize','provenance','method'].map(k=>[k,m[k]])));
 Object.assign(models.at(-1),{originalFilename:source.originalFilename,localFilename:source.file,path:'/assets/dominion-models/v2/'+m.id+'.glb',targetTriangles:m.requestedTarget??m.triangleBudget,triangleBudget:Math.max(Math.ceil(m.triangleBudget*1.2),m.triangles),processingCredits:0});
}
await writeFile(out+'/manifest.json',JSON.stringify({version:2,provider:'User-supplied Meshy-labeled exports; task provenance not independently verified',models,images:previous.images??[]},null,2)+'\n');console.log(JSON.stringify({models:models.length,bytes:models.reduce((n,m)=>n+m.bytes,0),triangles:models.reduce((n,m)=>n+m.triangles,0)}));
