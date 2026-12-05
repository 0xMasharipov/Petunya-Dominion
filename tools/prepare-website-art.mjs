// Prepares every image the download page uses, from in-game captures, game artwork and generated art. Needs ImageMagick.
// Captures come from tools/capture-world.mjs (see docs in that file); generated originals from tools/generate-website-art.mjs.
// Usage: node tools/prepare-website-art.mjs [capturesDir=artifacts/website-shots]
import {mkdir,access,writeFile,readdir,stat,readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {createHash} from 'node:crypto';
import units from '../apps/web/src/website/units.json' with {type:'json'};
const captures=process.argv[2]??'artifacts/website-shots',generated='artifacts/website-art',assets='apps/web/public/assets',out=assets+'/website';
const magick=(...args)=>execFileSync('magick',args,{stdio:['ignore','ignore','inherit']});
const exists=async file=>{try{await access(file);return true}catch{return false}};
await mkdir(out+'/shots',{recursive:true});await mkdir(out+'/units',{recursive:true});await mkdir(out+'/goods',{recursive:true});
// In-game captures are taken at twice the display size and reduced here, which smooths edges better than the renderer's own antialiasing.
// Each capture is trimmed to its subject before it is reduced: [width %, height %, gravity].
const SHOTS={harbor:[100,100,'center'],town:[100,100,'center'],mountain:[100,100,'center'],winter:[100,100,'center'],coast:[100,100,'center'],herd:[100,100,'center'],interface:[100,100,'center'],festival:[100,100,'center'],fortress:[100,100,'center'],military:[100,100,'center'],pirates:[100,100,'center'],plateau:[100,100,'center'],nations:[100,100,'center']};
for(const [id,[cw,ch,gravity]] of Object.entries(SHOTS)){const source=path.join(captures,id+'.png');if(!await exists(source)){console.log(`missing capture: ${id}`);continue}
 for(const [width,quality] of [[1920,84],[960,82],[480,78]])magick(source,'-gravity',gravity,'-crop',`${cw}%x${ch}%+0+0`,'+repage','-filter','Lanczos','-resize',`${width}x`,'-unsharp','0x0.6+0.5+0','-quality',String(quality),'-define','webp:method=6',`${out}/shots/${id}-${width}.webp`)}
// Game artwork reused as it ships.
for(const {id} of units)magick(`${assets}/military/v1/units/${id}.webp`,'-resize','384x384','-quality','86',`${out}/units/${id}.webp`);
for(const good of ['planks','bread','fish','bricks','wool','cloth','garments','beer','iron','steel','tools','glass','paper','medicine','gems','machinery','weapons','fuel'])magick(`${assets}/campaign/goods/${good}.png`,'-resize','96x96','-quality','86',`${out}/goods/${good}.webp`);
magick(`${assets}/dominion/wordmark-v4.png`,'-resize','900x','-quality','90',`${out}/wordmark.webp`);
magick(`${assets}/dominion/harbor-1920.webp`,'-quality','80','-define','webp:method=6',`${out}/hero-desktop.webp`);
magick(`${assets}/dominion/harbor-1920.webp`,'-gravity','center','-crop','62%x100%+140+0','+repage','-resize','x1100','-quality','78',`${out}/hero-mobile.webp`);
// Generated artwork: round medallions for the three platforms and the closing key art.
let platforms=true;
for(const platform of ['windows','linux','macos']){const source=`${generated}/platform-${platform}.jpg`;if(!await exists(source)){console.log(`missing generated art: platform-${platform}`);platforms=false;continue}
 magick(source,'-gravity','center','-crop','70%x70%+0+0','+repage','-resize','320x320','(','+clone','-alpha','transparent','-fill','white','-draw','circle 160,160 160,6',')','-compose','DstIn','-composite','-quality','88',`${out}/platform-${platform}.webp`)}
const voyage=await exists(`${generated}/voyage.jpg`);
// The generator frames this painting with a plain white border; it is trimmed away.
if(voyage)magick(`${generated}/voyage.jpg`,'-fuzz','14%','-trim','+repage','-shave','10x10','-resize','1920x','-quality','76','-define','webp:method=6',`${out}/voyage.webp`);
// Until the closing key art has been generated, the harbour painting stands in, mirrored so that it does not repeat the hero.
else{console.log('missing generated art: voyage (using the mirrored harbour painting)');magick(`${assets}/dominion/harbor-1920.webp`,'-flop','-quality','74','-define','webp:method=6',`${out}/voyage.webp`)}
// The owner-requested coffee illustration has its own generation/provenance record.
const coffeeSource=`${generated}/support-coffee.png`,coffeeBrief=`${generated}/support-coffee.txt`;
if(await exists(coffeeSource)){
 await mkdir(out+'/support',{recursive:true});const source=await readFile(coffeeSource),coffeeAssets=[];
 for(const width of [160,320,640]){const file=`${out}/support/coffee-${width}.webp`;magick(coffeeSource,'-resize',`${width}x`,'-quality','88','-define','webp:method=6',file);const bytes=await readFile(file);coffeeAssets.push({path:`/assets/website/support/coffee-${width}.webp`,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length})}
 await writeFile(out+'/support/manifest.json',JSON.stringify({version:1,newGeneration:true,provider:'OpenAI built-in image_gen',asset:'Nautical coffee illustration for the owner-requested support links',sourceSha256:createHash('sha256').update(source).digest('hex'),sourceBytes:source.length,...(await exists(coffeeBrief)?{promptSha256:createHash('sha256').update(await readFile(coffeeBrief)).digest('hex')}:{}),transparentBackground:true,processing:'Resized and encoded as WebP; alpha preserved',rights:'Generated output; provider provenance retained. No independent determination of authorship, exclusive copyright, or third-party clearance.',assets:coffeeAssets},null,2)+'\n');
}
// The page reads this to decide between medallions and plain platform logos, so it never requests artwork that is not there.
await writeFile('apps/web/src/website/art.json',JSON.stringify({platformMedallions:platforms,closingArt:voyage?'generated':'harbour'})+'\n');
let bytes=0;const walk=async dir=>{for(const name of await readdir(dir)){const file=path.join(dir,name),info=await stat(file);if(info.isDirectory())await walk(file);else bytes+=info.size}};await walk(out);
await writeFile(out+'/README.txt',`Download-page artwork. Prepare: node tools/prepare-website-art.mjs\nCurrent in-game captures: tools/capture-website-scenes.mjs, rendered from a curated local review campaign.\nMilitary portraits: assets/military/v1/manifest.json.\nPlatform medallions: existing Pollinations z-image-turbo artwork; raw masters retained locally.\nCoffee support illustration: owner-requested OpenAI built-in image_gen artwork; source and published fingerprints in support/manifest.json. Raw master and brief remain local in artifacts/website-art/support-coffee.{png,txt}.\nSource rights and generated-content boundaries remain governed by NOTICE and THIRD-PARTY-NOTICES.rst.\n`);
const records=[];for(const [id] of Object.entries(SHOTS)){const raw=path.join(captures,id+'.png');if(!await exists(raw))continue;const sourceSha256=createHash('sha256').update(await readFile(raw)).digest('hex');for(const width of [480,960,1920]){const file=`${out}/shots/${id}-${width}.webp`,bytes=await readFile(file);records.push({id:`${id}-${width}`,path:'/assets/website/shots/'+id+'-'+width+'.webp',sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,sourceSha256,source:'In-game client render of a curated local review campaign; no generated screenshot'})}}
for(const platform of ['windows','linux','macos']){const raw=`${generated}/platform-${platform}.jpg`,file=`${out}/platform-${platform}.webp`;if(await exists(raw)&&await exists(file)){const bytes=await readFile(file);records.push({id:'platform-'+platform,path:'/assets/website/platform-'+platform+'.webp',sha256:createHash('sha256').update(bytes).digest('hex'),sourceSha256:createHash('sha256').update(await readFile(raw)).digest('hex'),bytes:bytes.length,source:'Existing generated Pollinations z-image-turbo medallion; raw master retained locally; no new generation for this refresh'})}}
for(const {id}of units){const file=`${out}/units/${id}.webp`,bytes=await readFile(file);records.push({id:'unit-'+id,path:'/assets/website/units/'+id+'.webp',sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,sourceSha256:createHash('sha256').update(await readFile(`${assets}/military/v1/units/${id}.webp`)).digest('hex'),source:'Derived from the current in-game military portrait; original provenance in assets/military/v1/manifest.json'})}
await writeFile(out+'/manifest.json',JSON.stringify({version:1,newGeneration:false,assets:records},null,2)+'\n');
console.log(`Website artwork prepared: ${(bytes/1048576).toFixed(2)} MB`);
