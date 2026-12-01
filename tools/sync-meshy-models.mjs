import {readFile,writeFile} from 'node:fs/promises';
const manifest=JSON.parse(await readFile('apps/web/public/assets/meshy/v1/manifest.json','utf8'));
const buildings=Object.fromEntries(manifest.models.filter(m=>m.category==='building').map(m=>[m.id,m.path]));
let units={},world={},rigs={},parts={};
try{const models=JSON.parse(await readFile('apps/web/public/assets/meshy/v1/units-manifest.json','utf8'));units=Object.fromEntries(models.models.filter(m=>m.category==='unit').map(m=>[m.id,m.path]));world=Object.fromEntries(models.models.filter(m=>m.category==='world').map(m=>[m.id,m.path]))}catch(error){if(error.code!=='ENOENT')throw error}
try{const models=JSON.parse(await readFile('apps/web/public/assets/meshy/v1/rigs-manifest.json','utf8'));rigs=Object.fromEntries(models.rigs.map(r=>[r.id,{walking:r.files.walking.path,running:r.files.running.path,rigged:r.files.rigged.path}]))}catch(error){if(error.code!=='ENOENT')throw error}
try{const models=JSON.parse(await readFile('apps/web/public/assets/meshy/v1/parts-manifest.json','utf8'));parts=Object.fromEntries(models.models.map(m=>[m.id,m.path]))}catch(error){if(error.code!=='ENOENT')throw error}
await writeFile('apps/web/src/campaign/assets/meshy-models.json',JSON.stringify({version:1,buildings,units,world,rigs,parts},null,2)+'\n');
console.log(`Registered ${Object.keys(buildings).length} buildings, ${Object.keys(units).length} units, ${Object.keys(world).length} world models, ${Object.keys(rigs).length} rigs, ${Object.keys(parts).length} parts`);
