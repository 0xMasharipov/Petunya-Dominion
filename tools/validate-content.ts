import {createHash} from 'node:crypto';
import {readFile,stat,writeFile,mkdir} from 'node:fs/promises';
import {BUILDINGS,CONTENT_VERSION,FACTIONS,GOODS,GOOD_NAMES,PRICES,TECHNOLOGIES,UNITS,RULES_VERSION} from '../packages/content/src/index.ts';
import {MAPS,deposits,isLand,harborPoint,isShore} from '../packages/content/src/maps.ts';
import {foundingSiteError} from '../packages/simulation/src/planning.ts';
import type {ContentManifest} from '../packages/simulation/src/types.ts';
import {AUDIO_ASSETS} from '../apps/web/src/audio/catalog.ts';
const errors:string[]=[];
function checkPublicMetadata(value:unknown,label:string){
 if(Array.isArray(value)){for(const child of value)checkPublicMetadata(child,label);return}
 if(value&&typeof value==='object')for(const [key,child]of Object.entries(value)){
  if(/prompt/i.test(key))errors.push(`${label}: generation prompts must remain in local authoring files`);
  else checkPublicMetadata(child,label);
 }
}
for(const [name,count,expected]of [['goods',GOODS.length,33],['buildings',Object.keys(BUILDINGS).length,100],['technologies',TECHNOLOGIES.length,32],['units',Object.keys(UNITS).length,20]] as const)if(count!==expected)errors.push(`${name}: expected ${expected}, got ${count}`);
for(const good of GOODS)if(!GOOD_NAMES[good]?.en||!GOOD_NAMES[good]?.tr||!Number.isFinite(PRICES[good])||PRICES[good]<=0)errors.push(`${good}: missing localized name or trade price`);
for(const b of Object.values(BUILDINGS)){
 if(!b.name.en||!b.name.tr)errors.push(`${b.id}: missing localization`);
 for(const good of Object.keys({...b.recipe?.input,...b.recipe?.output}))if(!GOODS.includes(good as typeof GOODS[number]))errors.push(`${b.id}: unknown ${good}`);
 if(b.faction&&!FACTIONS.some(f=>f.id===b.faction))errors.push(`${b.id}: unknown faction`);
}
for(const tech of TECHNOLOGIES)if(tech.prerequisite&&!TECHNOLOGIES.some(t=>t.id===tech.prerequisite&&t.age<tech.age))errors.push(`${tech.id}: invalid prerequisite`);
for(const map of Object.values(MAPS)){if(map.spawns.length!==map.players)errors.push(`${map.id}: incorrect seat count`);for(const p of map.spawns){const h=harborPoint(map.id,p);if(!isLand(map.id,p.x,p.y)||!isShore(map.id,h.x,h.y,6,4))errors.push(`${map.id}: invalid spawn`);const founding=foundingSiteError(map.id,h,h,[],0);if(founding)errors.push(`${map.id}: suggested harbour cannot be founded (${founding})`)}for(const d of deposits(map.id))if(!isLand(map.id,d.x,d.y))errors.push(`${map.id}: inaccessible ${d.kind}`)}
const image=await readFile('apps/web/public/assets/campaign/harbor-style-v1.png');const width=image.readUInt32BE(16),height=image.readUInt32BE(20);
if(width<1000||height<700)errors.push('Menu panorama is too small for the style reference');
const art=JSON.parse(await readFile('docs/assets.json','utf8')) as {assets:{id:string;path:string;provenance:string;sha256:string;dimensions:number[]}[]};
checkPublicMetadata(art,'Art metadata');
for(const asset of art.assets){
 try{
  if(!asset.path.startsWith('apps/web/public/')||asset.path.includes('..'))throw new Error('invalid public path');
  const bytes=await readFile(asset.path);
  if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256)errors.push(`${asset.id}: asset hash mismatch`);
  if(asset.path.endsWith('.webp')){if(bytes.subarray(0,4).toString()!=='RIFF'||bytes.subarray(8,12).toString()!=='WEBP')errors.push(`${asset.id}: invalid WebP`)}else if(bytes.length<24||bytes.subarray(1,4).toString()!=='PNG'||bytes.readUInt32BE(16)!==asset.dimensions[0]||bytes.readUInt32BE(20)!==asset.dimensions[1])errors.push(`${asset.id}: invalid PNG dimensions`);
  if(!asset.provenance)errors.push(`${asset.id}: missing provenance`);
 }catch(error){errors.push(`${asset.id}: ${String(error)}`)}
}
const audio=JSON.parse(await readFile('docs/audio-assets.json','utf8')) as {assets:{id:string;path:string;provenance:string;sha256:string;durationSeconds:number}[]};
checkPublicMetadata(audio,'Audio metadata');
if(JSON.stringify(audio.assets.map(a=>a.id).sort())!==JSON.stringify(Object.keys(AUDIO_ASSETS).sort()))errors.push('Audio catalog and provenance manifest do not match');
for(const asset of audio.assets){try{
 if(!/^apps\/web\/public\/assets\/audio\/[a-z_]+\.mp3$/.test(asset.path))throw new Error('invalid audio path');
 const bytes=await readFile(asset.path);if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256)errors.push(`${asset.id}: audio hash mismatch`);
 if(bytes.length<1000||!Number.isFinite(asset.durationSeconds)||asset.durationSeconds<=.1||asset.durationSeconds>90||!asset.provenance)errors.push(`${asset.id}: invalid audio metadata`);
}catch(error){errors.push(`${asset.id}: ${String(error)}`)}}
const dominion=JSON.parse(await readFile('apps/web/public/assets/dominion/manifest.json','utf8')) as {id:string;path:string;format:string;canvas:number[];sha256:string;source:string}[];
for(const asset of dominion){try{
 if(!asset.path.startsWith('/assets/dominion/')||asset.path.includes('..'))throw new Error('invalid Dominion asset path');
 const bytes=await readFile('apps/web/public'+asset.path);
 if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256)errors.push(`${asset.id}: Dominion asset hash mismatch`);
 if(asset.format==='png'&&(bytes.readUInt32BE(16)!==asset.canvas[0]||bytes.readUInt32BE(20)!==asset.canvas[1]))errors.push(`${asset.id}: incorrect Dominion dimensions`);
 if(asset.format==='webp'&&(bytes.subarray(0,4).toString()!=='RIFF'||bytes.subarray(8,12).toString()!=='WEBP'))errors.push(`${asset.id}: invalid WebP`);
 if(!asset.source)errors.push(`${asset.id}: missing Dominion provenance`);
}catch(error){errors.push(`${asset.id}: ${String(error)}`)}}
const nature=JSON.parse(await readFile('apps/web/src/campaign/assets/nature-meshes.json','utf8')) as {license:string;assets:Record<string,{source:string;sha256:string;parts:{positions:number[]}[]}>};
if(nature.license!=='CC0')errors.push('Nature source license is missing');
for(const [kind,asset]of Object.entries(nature.assets)){try{
 if(asset.source.includes('..'))throw new Error('invalid nature source');
 if(!/^[a-f0-9]{64}$/.test(asset.sha256))errors.push(`${kind}: invalid nature source fingerprint`);
 // Authoring downloads are optional. The baked runtime geometry ships in Git.
 try{const bytes=await readFile('models/'+asset.source);if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256)errors.push(`${kind}: nature source hash mismatch`)}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error}
 if(!asset.parts.length||asset.parts.some(p=>p.positions.length%9!==0||!p.positions.every(Number.isFinite)))errors.push(`${kind}: invalid baked geometry`);
}catch(error){errors.push(`${kind}: ${String(error)}`)}}
const manifest:ContentManifest={version:CONTENT_VERSION,rulesVersion:RULES_VERSION,maps:Object.values(MAPS).map(m=>({id:m.id,version:m.version})),goods:GOODS.length,buildings:Object.keys(BUILDINGS).length,technologies:TECHNOLOGIES.length,units:Object.keys(UNITS).length,hash:createHash('sha256').update(JSON.stringify({BUILDINGS,GOODS,TECHNOLOGIES,UNITS,MAPS})).digest('hex'),assets:[{path:'/assets/campaign/harbor-style-v1.png',provenance:'Original built-in imagegen output; see docs/assets.json'}]};
manifest.assets=[...art.assets,...audio.assets].map(asset=>({path:asset.path.slice('apps/web/public'.length),provenance:asset.provenance}));
manifest.assets.push(...dominion.map(asset=>({path:asset.path,provenance:asset.source})));
const heraldry=JSON.parse(await readFile('apps/web/public/assets/heraldry/manifest.json','utf8')) as {id:string;path:string;canvas:number[];alpha:boolean;sha256:string;source:string}[];
for(const asset of heraldry){try{
 if(!/^\/assets\/heraldry\/[a-z-]+\.png$/.test(asset.path))throw new Error('invalid heraldry path');
 const bytes=await readFile('apps/web/public'+asset.path);
 if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256||bytes.subarray(1,4).toString()!=='PNG'||bytes.readUInt32BE(16)!==512||bytes.readUInt32BE(20)!==512||bytes[25]!==6||!asset.source)throw new Error('invalid heraldry asset');
}catch(error){errors.push(`${asset.id}: ${String(error)}`)}}
manifest.assets.push(...heraldry.map(asset=>({path:asset.path,provenance:asset.source})));
const realm=JSON.parse(await readFile('apps/web/public/assets/realm/v1/manifest.json','utf8')) as {id:string;path:string;format:string;canvas:number[];alpha:boolean;sha256:string;source:string}[];
checkPublicMetadata(realm,'Realm artwork');
for(const asset of realm){try{
 if(!/^\/assets\/(realm\/v1\/[a-z-]+\.(png|webp)|campaign\/goods\/gems\.png)$/.test(asset.path))throw new Error('invalid realm path');
 const bytes=await readFile('apps/web/public'+asset.path);
 if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256)throw new Error('artwork hash mismatch');
 if(asset.format==='png'&&(bytes.readUInt32BE(16)!==asset.canvas[0]||bytes.readUInt32BE(20)!==asset.canvas[1]||asset.alpha&&bytes[25]!==6))throw new Error('invalid PNG metadata');
 if(asset.format==='webp'&&(bytes.subarray(0,4).toString()!=='RIFF'||bytes.subarray(8,12).toString()!=='WEBP'))throw new Error('invalid texture');
 if(!asset.source)throw new Error('missing provenance');
}catch(error){errors.push(`${asset.id}: ${String(error)}`)}}
manifest.assets.push(...realm.map(asset=>({path:asset.path,provenance:asset.source})));
const polish=JSON.parse(await readFile('apps/web/public/assets/campaign-polish/v1/manifest.json','utf8')) as {id:string;kind:string;path:string;canvas:number[];sha256:string;source:string}[];
checkPublicMetadata(polish,'Campaign artwork');
const construction=JSON.parse(await readFile('apps/web/src/campaign/assets/construction-art.json','utf8')) as Record<string,string>;
if(polish.length!==105||new Set(polish.map(a=>a.id)).size!==105)errors.push('Campaign artwork must contain 105 distinct illustrations');
if(JSON.stringify(Object.keys(construction).sort())!==JSON.stringify(Object.keys(BUILDINGS).sort())||new Set(Object.values(construction)).size!==Object.keys(BUILDINGS).length)errors.push('Every construction kind requires a distinct portrait');
for(const asset of polish){try{
 if(!/^\/assets\/campaign-polish\/v1\/(construction\/)?[a-z_-]+\.webp$/.test(asset.path))throw new Error('invalid campaign illustration path');
 const bytes=await readFile('apps/web/public'+asset.path);
 if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256||bytes.subarray(0,4).toString()!=='RIFF'||bytes.subarray(8,12).toString()!=='WEBP'||!asset.source)throw new Error('invalid campaign illustration');
 if(asset.kind==='building'&&(construction[asset.id]!==asset.path||asset.canvas[0]!==384||asset.canvas[1]!==384))throw new Error('invalid construction portrait');
}catch(error){errors.push(`${asset.id}: ${String(error)}`)}}
manifest.assets.push(...polish.map(asset=>({path:asset.path,provenance:asset.source})));

const city=JSON.parse(await readFile('apps/web/public/assets/city-polish/v1/manifest.json','utf8')) as {assets:{id:string;kind:string;path:string;sha256:string;source:string;triangles?:number;triangleBudget?:number;resource?:string;taskId?:string;consumedCredits?:number}[]};
checkPublicMetadata(city,'City artwork and models');
for(const asset of city.assets){try{
 if(!/^\/assets\/city-polish\/v1\/(models|textures|images|previews)\/[a-z-]+\.(glb|webp|png)$/.test(asset.path))throw new Error('invalid city asset path');
 const bytes=await readFile('apps/web/public'+asset.path);
 if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256||!asset.source)throw new Error('city asset fingerprint or provenance missing');
 if(asset.kind==='model'){
  if(bytes.toString('utf8',0,4)!=='glTF'||bytes.readUInt32LE(8)!==bytes.length)throw new Error('invalid city GLB');
  const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)).trim());
  if(!gltf.images?.length||gltf.images.some((i:{uri?:string;bufferView?:number})=>i.uri||i.bufferView===undefined)||gltf.buffers.some((b:{uri?:string})=>b.uri))throw new Error('city model textures must be embedded');
  const triangles=gltf.meshes.reduce((sum:number,m:{primitives:{indices?:number;attributes:{POSITION:number}}[]})=>sum+m.primitives.reduce((n,p)=>n+gltf.accessors[p.indices??p.attributes.POSITION].count/3,0),0);
  if(triangles!==asset.triangles||triangles>asset.triangleBudget!||!asset.resource||!asset.taskId||!Number.isFinite(asset.consumedCredits))throw new Error('invalid city model geometry or task record');
 }
}catch(error){errors.push(`${asset.id}: ${String(error)}`)}}
manifest.assets.push(...city.assets.map(asset=>({path:asset.path,provenance:asset.source})));

const dominionModels=JSON.parse(await readFile('apps/web/public/assets/dominion-models/v2/manifest.json','utf8')) as {models:{id:string;path:string;sha256:string;bytes:number;triangles:number;triangleBudget:number;sourceSha256:string;sourceTriangles:number;originalFilename:string;provenance:string}[];images:{id:string;path:string;sha256:string;source:string}[]};
checkPublicMetadata(dominionModels,'Dominion supplied assets');
for(const model of dominionModels.models){try{
 if(!/^\/assets\/dominion-models\/v2\/[a-z-]+\.glb$/.test(model.path))throw new Error('invalid Dominion model path');
 const bytes=await readFile('apps/web/public'+model.path);
 if(bytes.toString('utf8',0,4)!=='glTF'||bytes.readUInt32LE(8)!==bytes.length||bytes.length!==model.bytes||createHash('sha256').update(bytes).digest('hex')!==model.sha256)throw new Error('invalid Dominion model or fingerprint');
 const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)).trim()),triangles=gltf.meshes.reduce((sum:number,m:{primitives:{indices:number}[]})=>sum+m.primitives.reduce((n,p)=>n+gltf.accessors[p.indices].count/3,0),0);
 if(triangles!==model.triangles||triangles>model.triangleBudget||model.sourceTriangles<triangles||!model.originalFilename||!/^[a-f0-9]{64}$/.test(model.sourceSha256))throw new Error('invalid Dominion geometry or source record');
 if(gltf.images.some((i:{uri?:string;bufferView?:number})=>i.uri||i.bufferView===undefined)||gltf.buffers.some((b:{uri?:string})=>b.uri))throw new Error('Dominion textures must be embedded');
 manifest.assets.push({path:model.path,provenance:model.provenance});
}catch(error){errors.push(`${model.id}: ${String(error)}`)}}
for(const asset of dominionModels.images){try{
 if(!/^\/assets\/dominion-models\/v2\/(portraits|textures)\/[a-z-]+\.webp$/.test(asset.path))throw new Error('invalid Dominion image path');
 const bytes=await readFile('apps/web/public'+asset.path);if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256||!asset.source)throw new Error('invalid Dominion illustration');
 manifest.assets.push({path:asset.path,provenance:asset.source});
}catch(error){errors.push(`${asset.id}: ${String(error)}`)}}

const worldArt=JSON.parse(await readFile('apps/web/public/assets/living-world/v1/manifest.json','utf8')) as {id:string;path:string;sha256:string;canvas:number[];source:string}[];
checkPublicMetadata(worldArt,'Living world artwork');
for(const asset of worldArt){try{
 if(!/^\/assets\/living-world\/v1\/[a-z-]+\.png$/.test(asset.path))throw new Error('invalid living-world artwork path');
 const bytes=await readFile('apps/web/public'+asset.path);
 if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256||bytes.subarray(1,4).toString()!=='PNG'||bytes.readUInt32BE(16)!==asset.canvas[0]||bytes.readUInt32BE(20)!==asset.canvas[1]||!asset.source)throw new Error('invalid living-world artwork');
}catch(error){errors.push(`${asset.id}: ${String(error)}`)}}
manifest.assets.push(...worldArt.map(asset=>({path:asset.path,provenance:asset.source})));
for(const manifestPath of ['apps/web/public/assets/meshy/v1/manifest.json','apps/web/public/assets/meshy/v1/units-manifest.json','apps/web/public/assets/meshy/v1/parts-manifest.json']){
 let generated:{models:{id:string;path:string;sha256:string;bytes:number;triangles:number;resource:string;taskId:string;geometryModel:string;consumedCredits:number}[]};
 try{generated=JSON.parse(await readFile(manifestPath,'utf8'))}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')continue;throw error}
 checkPublicMetadata(generated,'Meshy models');
 for(const model of generated.models){try{
  if(!/^\/assets\/meshy\/v1\/(buildings|units|world|parts)\/[a-z_-]+\.glb$/.test(model.path))throw new Error('invalid generated model path');
  const bytes=await readFile('apps/web/public'+model.path);
  if(bytes.toString('utf8',0,4)!=='glTF'||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length||bytes.length!==model.bytes||createHash('sha256').update(bytes).digest('hex')!==model.sha256)throw new Error('invalid GLB or fingerprint');
  if(!Number.isSafeInteger(model.triangles)||model.triangles<=0||!model.taskId||!model.resource)throw new Error('missing mesh verification or provenance');
  manifest.assets.push({path:model.path,provenance:`Meshy ${model.geometryModel}; ${model.resource} task ${model.taskId}; measured ${model.triangles} triangles`});
 }catch(error){errors.push(`${model.id}: ${String(error)}`)}}
}
const supplied=JSON.parse(await readFile('apps/web/public/assets/imported-meshy/v1/manifest.json','utf8')) as {models:{id:string;path:string;sha256:string;bytes:number;triangles:number;triangleBudget:number;sourceSha256:string;sourceTriangles:number;originalFilename:string;provenance:string}[]};
checkPublicMetadata(supplied,'Supplied Meshy models');
for(const model of supplied.models){try{
 if(!/^\/assets\/imported-meshy\/v1\/[a-z-]+\.glb$/.test(model.path))throw new Error('invalid imported model path');
 const bytes=await readFile('apps/web/public'+model.path);if(bytes.toString('utf8',0,4)!=='glTF'||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length||bytes.length!==model.bytes||createHash('sha256').update(bytes).digest('hex')!==model.sha256)throw new Error('invalid imported GLB');
 const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)).trim());const triangles=gltf.meshes.reduce((sum:number,mesh:{primitives:{indices:number}[]})=>sum+mesh.primitives.reduce((n:number,p:{indices:number})=>n+gltf.accessors[p.indices].count/3,0),0);
 if(triangles!==model.triangles||triangles<=0||triangles>model.triangleBudget||!model.sourceSha256||!model.originalFilename||model.sourceTriangles<triangles)throw new Error('invalid imported geometry or provenance');
 if(gltf.buffers.some((b:{uri?:string})=>b.uri)||gltf.images.some((image:{bufferView?:number})=>image.bufferView===undefined))throw new Error('imported model has external dependencies');
 manifest.assets.push({path:model.path,provenance:`${model.provenance}; source ${model.originalFilename}; measured ${model.triangles} triangles`});
}catch(error){errors.push(`${model.id}: ${String(error)}`)}}
const rigs=JSON.parse(await readFile('apps/web/public/assets/meshy/v1/rigs-manifest.json','utf8')) as {rigs:{id:string;resource:string;taskId:string;files:Record<string,{path:string;sha256:string;bytes:number;triangles:number}>}[]};
checkPublicMetadata(rigs,'Meshy rigs');
for(const rig of rigs.rigs)for(const [motion,model]of Object.entries(rig.files)){try{
 if(!/^\/assets\/meshy\/v1\/animations\/[a-z_-]+\.glb$/.test(model.path))throw new Error('invalid rig path');
 const bytes=await readFile('apps/web/public'+model.path);
 if(bytes.toString('utf8',0,4)!=='glTF'||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length||bytes.length!==model.bytes||createHash('sha256').update(bytes).digest('hex')!==model.sha256)throw new Error('invalid rig GLB or fingerprint');
 const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)).trim());
 if(!gltf.skins?.length||(motion!=='rigged'&&!gltf.animations?.length)||!rig.taskId||!rig.resource||model.triangles<=0)throw new Error('missing skeleton, animation or provenance');
 manifest.assets.push({path:model.path,provenance:`Meshy ${rig.resource} task ${rig.taskId}; ${motion}; measured ${model.triangles} triangles`});
}catch(error){errors.push(`${rig.id}/${motion}: ${String(error)}`)}}
await writeFile('packages/content/manifest.json',JSON.stringify(manifest,null,2)+'\n');await writeFile('apps/web/public/content-manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({valid:errors.length===0,errors,hash:manifest.hash,panorama:{width,height,bytes:(await stat('apps/web/public/assets/campaign/harbor-style-v1.png')).size}},null,2));if(errors.length)process.exitCode=1;
