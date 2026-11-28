import {createHash} from 'node:crypto';
import {readFile,stat,writeFile,mkdir} from 'node:fs/promises';
import {BUILDINGS,CONTENT_VERSION,FACTIONS,GOODS,TECHNOLOGIES,UNITS,RULES_VERSION} from '../packages/content/src/index.ts';
import {MAPS,deposits,isLand,harborPoint,isCoast} from '../packages/content/src/maps.ts';
import type {ContentManifest} from '../packages/simulation/src/types.ts';
import {AUDIO_ASSETS} from '../apps/web/src/audio/catalog.ts';
const errors:string[]=[];
for(const [name,count,expected]of [['goods',GOODS.length,32],['buildings',Object.keys(BUILDINGS).length,75],['technologies',TECHNOLOGIES.length,32],['units',Object.keys(UNITS).length,20]] as const)if(count!==expected)errors.push(`${name}: expected ${expected}, got ${count}`);
for(const b of Object.values(BUILDINGS)){
 if(!b.name.en||!b.name.tr)errors.push(`${b.id}: missing localization`);
 for(const good of Object.keys({...b.recipe?.input,...b.recipe?.output}))if(!GOODS.includes(good as typeof GOODS[number]))errors.push(`${b.id}: unknown ${good}`);
 if(b.faction&&!FACTIONS.some(f=>f.id===b.faction))errors.push(`${b.id}: unknown faction`);
}
for(const tech of TECHNOLOGIES)if(tech.prerequisite&&!TECHNOLOGIES.some(t=>t.id===tech.prerequisite&&t.age<tech.age))errors.push(`${tech.id}: invalid prerequisite`);
for(const map of Object.values(MAPS)){if(map.spawns.length!==4)errors.push(`${map.id}: four seats required`);for(const p of map.spawns){const h=harborPoint(map.id,p);if(!isLand(map.id,p.x,p.y)||!isCoast(map.id,h.x,h.y,12))errors.push(`${map.id}: invalid spawn`)}for(const d of deposits(map.id))if(!isLand(map.id,d.x,d.y))errors.push(`${map.id}: inaccessible ${d.kind}`)}
const image=await readFile('apps/web/public/assets/campaign/harbor-style-v1.png');const width=image.readUInt32BE(16),height=image.readUInt32BE(20);
if(width<1000||height<700)errors.push('Menu panorama is too small for the style reference');
const art=JSON.parse(await readFile('docs/assets.json','utf8')) as {assets:{id:string;path:string;provenance:string;sha256:string;dimensions:number[]}[]};
for(const asset of art.assets){
 try{
  if(!asset.path.startsWith('apps/web/public/')||asset.path.includes('..'))throw new Error('invalid public path');
  const bytes=await readFile(asset.path);
  if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256)errors.push(`${asset.id}: asset hash mismatch`);
  if(bytes.length<24||bytes.subarray(1,4).toString()!=='PNG'||bytes.readUInt32BE(16)!==asset.dimensions[0]||bytes.readUInt32BE(20)!==asset.dimensions[1])errors.push(`${asset.id}: invalid PNG dimensions`);
  if(!asset.provenance)errors.push(`${asset.id}: missing provenance`);
 }catch(error){errors.push(`${asset.id}: ${String(error)}`)}
}
const audio=JSON.parse(await readFile('docs/audio-assets.json','utf8')) as {assets:{id:string;path:string;provenance:string;sha256:string;durationSeconds:number}[]};
if(JSON.stringify(audio.assets.map(a=>a.id).sort())!==JSON.stringify(Object.keys(AUDIO_ASSETS).sort()))errors.push('Audio catalog and provenance manifest do not match');
for(const asset of audio.assets){try{
 if(!/^apps\/web\/public\/assets\/audio\/[a-z_]+\.mp3$/.test(asset.path))throw new Error('invalid audio path');
 const bytes=await readFile(asset.path);if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256)errors.push(`${asset.id}: audio hash mismatch`);
 if(bytes.length<1000||!Number.isFinite(asset.durationSeconds)||asset.durationSeconds<=.1||asset.durationSeconds>90||!asset.provenance)errors.push(`${asset.id}: invalid audio metadata`);
}catch(error){errors.push(`${asset.id}: ${String(error)}`)}}
const manifest:ContentManifest={version:CONTENT_VERSION,rulesVersion:RULES_VERSION,maps:Object.values(MAPS).map(m=>({id:m.id,version:m.version})),goods:GOODS.length,buildings:Object.keys(BUILDINGS).length,technologies:TECHNOLOGIES.length,units:Object.keys(UNITS).length,hash:createHash('sha256').update(JSON.stringify({BUILDINGS,GOODS,TECHNOLOGIES,UNITS,MAPS})).digest('hex'),assets:[{path:'/assets/campaign/harbor-style-v1.png',provenance:'Original built-in imagegen output; see docs/assets.json'}]};
manifest.assets=[...art.assets,...audio.assets].map(asset=>({path:asset.path.slice('apps/web/public'.length),provenance:asset.provenance}));
await writeFile('packages/content/manifest.json',JSON.stringify(manifest,null,2)+'\n');await writeFile('apps/web/public/content-manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({valid:errors.length===0,errors,hash:manifest.hash,panorama:{width,height,bytes:(await stat('apps/web/public/assets/campaign/harbor-style-v1.png')).size}},null,2));if(errors.length)process.exitCode=1;
