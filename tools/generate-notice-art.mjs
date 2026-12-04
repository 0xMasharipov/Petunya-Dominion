// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
// Generates the round medallions shown on in-game notices and starter guides, in the same style as the download-page medallions.
// Requires POLLINATIONS_API_KEY in the ignored root env.local (read as text, never executed). Originals are kept in artifacts/notice-art.
// Usage: node tools/generate-notice-art.mjs [--force]   (needs ImageMagick for the runtime copies)
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';
const MODEL='z-image-turbo',RAW='artifacts/notice-art',OUT='apps/web/public/assets/notices/v1';
const MEDAL='Single round heraldic medallion seen straight on, polished embossed gold relief on a deep navy blue enamel disc with a thin ornate gold rim, painterly realistic early 19th century naval style, soft studio light, centered, plain flat very dark navy background, no text, no letters, no numbers';
export const NOTICE_ART={
 treaty:'two hands clasped in a firm handshake above a rolled treaty scroll with a wax seal',
 alliance:'two crossed banners on poles joined by a laurel wreath',
 trade:'a merchant sailing ship loaded with crates and barrels on small waves',
 war:'two crossed cavalry sabres over a field cannon',
 peace:'a dove carrying an olive branch above a calm sea',
 treasury:'an open treasure chest overflowing with coins',
 tax:'a ledger book with a quill pen and three stacked coins',
 mint:'a coin press stamping a large coin with a crown',
 grant:'an open hand offering a loaf of bread and coins',
 loan:'a classical bank building with columns and a coin purse in front',
 wages:'a soldier shako hat beside an empty open coin purse',
 festival:'festival lanterns and pennant garlands above a fountain',
 unrest:'raised burning torches and a pitchfork before a town gate',
 pirates:'a ship with a skull and crossbones flag on stormy waves',
 harbor:'a ship anchor in front of a lighthouse',
 discovery:'an open book with a brass telescope and a compass',
 storm:'a dark storm cloud with lightning over a tossed sailing ship',
 spy:'a hooded cloaked figure holding a sealed letter and a lantern',
 guide:'a wise bearded harbour master holding a rolled map, shoulder portrait',
 homes:'a row of three small timber-framed houses with smoking chimneys',
 roads:'a winding cobbled road with a horse cart',
 food:'a fishing boat with a net full of fish and a sheaf of wheat',
 timber:'a felling axe driven into a stack of sawn logs',
 army:'a shield with crossed muskets and a drum',
};
const force=process.argv.includes('--force');
const key=(await readFile('env.local','utf8')).split('\n').find(line=>line.startsWith('POLLINATIONS_API_KEY='))?.slice('POLLINATIONS_API_KEY='.length).trim()??process.env.POLLINATIONS_API_KEY;
if(!key)throw new Error('POLLINATIONS_API_KEY is missing from env.local');
await mkdir(RAW,{recursive:true});await mkdir(OUT,{recursive:true});const images=[];let seed=6200;
for(const [id,subject] of Object.entries(NOTICE_ART)){
 seed++;const file=path.join(RAW,id+'.jpg');let present=true;try{await access(file)}catch{present=false}
 if(force||!present){
  const url=`https://gen.pollinations.ai/image/${encodeURIComponent(`${MEDAL}. The relief is ${subject}.`)}?model=${MODEL}&width=768&height=768&seed=${seed}&nologo=true`;
  let done=false;for(let attempt=0;attempt<4&&!done;attempt++){const response=await fetch(url,{headers:{authorization:`Bearer ${key}`}});if(response.ok&&response.headers.get('content-type')?.startsWith('image/')){await writeFile(file,Buffer.from(await response.arrayBuffer()));done=true;console.log(`${id}: generated`)}else{console.log(`${id}: attempt ${attempt+1} failed (${response.status})`);await new Promise(r=>setTimeout(r,4000*(attempt+1)))}}
  if(!done)throw new Error(`${id}: generation failed`);
 }
 // The disc is cut out of its dark backdrop so it can sit on any panel.
 const target=path.join(OUT,id+'.webp');execFileSync('magick',[file,'-gravity','center','-crop','86%x86%+0+0','+repage','-resize','192x192','(','-size','192x192','xc:black','-fill','white','-draw','circle 96,96 96,3',')','-alpha','off','-compose','CopyOpacity','-composite','-quality','84',target]);
 const bytes=await readFile(target);images.push({id,path:`/assets/notices/v1/${id}.webp`,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
}
await writeFile(path.join(OUT,'manifest.json'),JSON.stringify({version:1,provider:'Pollinations',model:MODEL,note:'Generated medallions; generation briefs are in tools/generate-notice-art.mjs, raw masters stay in ignored local files, no credentials are shipped.',images},null,2)+'\n');
console.log(JSON.stringify({images:images.length,bytes:images.reduce((n,i)=>n+i.bytes,0)}));
