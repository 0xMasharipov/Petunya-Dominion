// Prepares every image the download page uses, from in-game captures, game artwork and generated art. Needs ImageMagick.
// Captures come from tools/capture-world.mjs (see docs in that file); generated originals from tools/generate-website-art.mjs.
// Usage: node tools/prepare-website-art.mjs [capturesDir=artifacts/website-shots]
import {mkdir,access,writeFile,readdir,stat} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
const captures=process.argv[2]??'artifacts/website-shots',generated='artifacts/website-art',assets='apps/web/public/assets',out=assets+'/website';
const magick=(...args)=>execFileSync('magick',args,{stdio:['ignore','ignore','inherit']});
const exists=async file=>{try{await access(file);return true}catch{return false}};
await mkdir(out+'/shots',{recursive:true});await mkdir(out+'/units',{recursive:true});await mkdir(out+'/goods',{recursive:true});
// In-game captures are taken at twice the display size and reduced here, which smooths edges better than the renderer's own antialiasing.
// Each capture is trimmed to its subject before it is reduced: [width %, height %, gravity].
const SHOTS={harbor:[74,74,'north'],town:[86,86,'center'],mountain:[84,84,'center'],winter:[88,88,'center'],coast:[100,100,'center'],herd:[62,62,'center'],interface:[100,100,'center']};
for(const [id,[cw,ch,gravity]] of Object.entries(SHOTS)){const source=path.join(captures,id+'.png');if(!await exists(source)){console.log(`missing capture: ${id}`);continue}
 for(const [width,quality] of [[1920,84],[960,82],[480,78]])magick(source,'-gravity',gravity,'-crop',`${cw}%x${ch}%+0+0`,'+repage','-filter','Lanczos','-resize',`${width}x`,'-unsharp','0x0.6+0.5+0','-quality',String(quality),'-define','webp:method=6',`${out}/shots/${id}-${width}.webp`)}
// Game artwork reused as it ships.
for(const unit of ['frigate','line_infantry','dragoons','field_guns','rifle_company','ironclad'])magick(`${assets}/imperial/v1/units/${unit}.webp`,'-resize','384x384','-quality','82',`${out}/units/${unit}.webp`);
for(const good of ['planks','bread','fish','bricks','wool','cloth','garments','beer','iron','steel','tools','glass','paper','medicine','gems','machinery','weapons','fuel'])magick(`${assets}/campaign/goods/${good}.png`,'-resize','96x96','-quality','86',`${out}/goods/${good}.webp`);
magick(`${assets}/dominion/wordmark-v4.png`,'-resize','900x','-quality','90',`${out}/wordmark.webp`);
magick(`${assets}/dominion/harbor-1920.webp`,'-quality','80','-define','webp:method=6',`${out}/hero-desktop.webp`);
magick(`${assets}/dominion/harbor-1920.webp`,'-gravity','center','-crop','62%x100%+140+0','+repage','-resize','x1100','-quality','78',`${out}/hero-mobile.webp`);
// Generated artwork: round medallions for the two platforms and the closing key art.
let platforms=true;
for(const platform of ['windows','linux']){const source=`${generated}/platform-${platform}.jpg`;if(!await exists(source)){console.log(`missing generated art: platform-${platform}`);platforms=false;continue}
 magick(source,'-gravity','center','-crop','70%x70%+0+0','+repage','-resize','320x320','(','+clone','-alpha','transparent','-fill','white','-draw','circle 160,160 160,6',')','-compose','DstIn','-composite','-quality','88',`${out}/platform-${platform}.webp`)}
const voyage=await exists(`${generated}/voyage.jpg`);
// The generator frames this painting with a plain white border; it is trimmed away.
if(voyage)magick(`${generated}/voyage.jpg`,'-fuzz','14%','-trim','+repage','-shave','10x10','-resize','1920x','-quality','76','-define','webp:method=6',`${out}/voyage.webp`);
// Until the closing key art has been generated, the harbour painting stands in, mirrored so that it does not repeat the hero.
else{console.log('missing generated art: voyage (using the mirrored harbour painting)');magick(`${assets}/dominion/harbor-1920.webp`,'-flop','-quality','74','-define','webp:method=6',`${out}/voyage.webp`)}
// The page reads this to decide between medallions and plain platform logos, so it never requests artwork that is not there.
await writeFile('apps/web/src/website/art.json',JSON.stringify({platformMedallions:platforms,closingArt:voyage?'generated':'harbour'})+'\n');
let bytes=0;const walk=async dir=>{for(const name of await readdir(dir)){const file=path.join(dir,name),info=await stat(file);if(info.isDirectory())await walk(file);else bytes+=info.size}};await walk(out);
await writeFile(out+'/README.txt',`Download-page artwork. Regenerate with: node tools/prepare-website-art.mjs\nIn-game captures: tools/capture-world.mjs. Generated originals: tools/generate-website-art.mjs.\n`);
console.log(`Website artwork prepared: ${(bytes/1048576).toFixed(2)} MB`);
