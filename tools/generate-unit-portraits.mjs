// Generates the unit portraits shown in the "Selected unit" window.
// Requires POLLINATIONS_API_KEY in the ignored root env.local (read as text, never executed).
// Usage: node tools/generate-unit-portraits.mjs [--force]
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';
const MODEL='z-image-turbo',SIZE=768,OUT='apps/web/public/assets/imperial/v1/units';
const STYLE='Painterly realistic strategy game unit portrait, early 19th century, three-quarter view, warm golden hour light, dark navy blue vignette background, rich oil painting detail, single centered subject filling the frame, no text, no lettering, no border, no frame';
const SEA='at sea on deep teal water with small white-capped waves';
const LAND='standing on a grassy coastal hill';
export const SUBJECTS={
 militia:`a small group of village militia in plain brown coats and straw hats holding old muskets, ${LAND}`,
 line_infantry:`a rank of line infantry soldiers in dark green coats with white crossbelts and shako hats, muskets with bayonets shouldered, ${LAND}`,
 rifle_company:`riflemen in dark green uniforms kneeling and aiming long rifles, ${LAND}`,
 skirmishers:`light infantry skirmishers in loose order with short muskets and soft caps, moving through tall grass, ${LAND}`,
 dragoons:`mounted dragoon cavalry in green coats with brass helmets and sabres on brown horses, ${LAND}`,
 field_guns:`a bronze field cannon on a wooden carriage with two artillery crewmen, ${LAND}`,
 siege_battery:`a heavy iron siege mortar and large siege cannon behind wicker gabions with crew, ${LAND}`,
 engineers:`military engineers with shovels, axes, timber and a surveying instrument beside a supply cart, ${LAND}`,
 merchant_schooner:`a two-masted wooden merchant schooner with cream sails and crates on deck, ${SEA}`,
 merchant_clipper:`a sleek three-masted merchant clipper ship under a great spread of white sails, ${SEA}`,
 transport_barge:`a broad flat wooden transport barge with a single square sail carrying soldiers and crates, ${SEA}`,
 patrol_cutter:`a small fast single-masted naval patrol cutter with a few light guns, ${SEA}`,
 frigate:`a three-masted naval frigate under full cream sails with a row of gun ports, ${SEA}`,
 steam_freighter:`an early iron steam freighter with a tall black funnel trailing smoke, paddle wheel and auxiliary masts, ${SEA}`,
 ironclad:`a low armoured ironclad warship with riveted iron plates, a funnel and heavy guns, ${SEA}`,
 forester_rifles:`forest rangers in moss green cloaks and feathered hats with long hunting rifles, at the edge of a pine wood`,
 armored_howitzer:`a heavy steel-shielded howitzer on iron wheels with its crew, ${LAND}`,
 fast_clipper:`a very fast narrow clipper ship heeling under full sail with golden pennants, ${SEA}`,
 mounted_guard:`elite mounted guard cavalry in polished cuirasses and plumed helmets on white horses, ${LAND}`,
 caravan:`a trade caravan of two covered wagons pulled by oxen, loaded with barrels and bales, on a dirt road by the coast`,
};
const force=process.argv.includes('--force');
const key=(await readFile('env.local','utf8')).split('\n').find(line=>line.startsWith('POLLINATIONS_API_KEY='))?.slice('POLLINATIONS_API_KEY='.length).trim()??process.env.POLLINATIONS_API_KEY;
if(!key)throw new Error('POLLINATIONS_API_KEY is missing from env.local');
await mkdir(OUT,{recursive:true});
const manifestPath=path.join(OUT,'manifest.json');
let manifest={model:MODEL,style:STYLE,units:{}};try{manifest=JSON.parse(await readFile(manifestPath,'utf8'))}catch{}
for(const [id,subject] of Object.entries(SUBJECTS)){
 const file=path.join(OUT,`${id}.webp`);
 if(!force&&manifest.units[id]?.subject===subject){try{await access(file);continue}catch{}}
 const prompt=`${STYLE}. Subject: ${subject}.`,seed=1801+Object.keys(SUBJECTS).indexOf(id);
 const url=`https://gen.pollinations.ai/image/${encodeURIComponent(prompt)}?model=${MODEL}&width=${SIZE}&height=${SIZE}&seed=${seed}&nologo=true`;
 const response=await fetch(url,{headers:{authorization:`Bearer ${key}`}});
 if(!response.ok||!response.headers.get('content-type')?.startsWith('image/')){console.error(`${id}: failed (${response.status})`);continue}
 const source=Buffer.from(await response.arrayBuffer()),temporary=file.replace(/\.webp$/,'.src.jpg');
 await writeFile(temporary,source);
 execFileSync('magick',[temporary,'-resize','384x384','-quality','84',file]);execFileSync('rm',[temporary]);
 manifest.units[id]={subject,prompt,seed,model:MODEL,sha256:createHash('sha256').update(await readFile(file)).digest('hex')};
 await writeFile(manifestPath,JSON.stringify(manifest,null,1)+'\n');
 console.log(`${id}: saved`);
}
