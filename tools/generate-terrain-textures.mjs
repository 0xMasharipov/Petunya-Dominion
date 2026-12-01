// Generates the tileable ground textures blended over the terrain (grass, sand, snow).
// Requires POLLINATIONS_API_KEY in the ignored root env.local (read as text, never executed) and ImageMagick.
// Usage: node tools/generate-terrain-textures.mjs [--force]
import {readFile,writeFile,mkdir,access,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';
const MODEL='z-image-turbo',OUT='apps/web/public/assets/realm/v1',RAW='artifacts/terrain-textures';
const STYLE='Seamless tileable game ground texture photographed straight down from directly above, flat even overcast lighting, no shadows, no horizon, no objects, no perspective, uniform density edge to edge, painterly realistic strategy game terrain';
export const TEXTURES={
 grass:'short dense meadow grass with fine blades and a few tiny clover leaves, natural mid green',
 sand:'fine pale golden beach sand with soft wind ripples and scattered tiny shell fragments and pebbles',
 snow:'fresh powdery white snow with soft wind-blown drift ripples and subtle blue-grey shading',
};
const force=process.argv.includes('--force');
const key=(await readFile('env.local','utf8')).split('\n').find(line=>line.startsWith('POLLINATIONS_API_KEY='))?.slice('POLLINATIONS_API_KEY='.length).trim()??process.env.POLLINATIONS_API_KEY;
if(!key)throw new Error('POLLINATIONS_API_KEY is missing from env.local');
await mkdir(OUT,{recursive:true});await mkdir(RAW,{recursive:true});
const manifestPath=path.join(OUT,'manifest.json'),manifest=JSON.parse(await readFile(manifestPath,'utf8'));
for(const [index,[id,subject]] of Object.entries(TEXTURES).entries()){
 const name=`texture-${id}`,file=path.join(OUT,name+'.webp'),raw=path.join(RAW,id+'.jpg');
 let have=false;try{await access(raw);have=!force}catch{}
 if(!have){
  const url=`https://gen.pollinations.ai/image/${encodeURIComponent(`${STYLE}. Surface: ${subject}.`)}?model=${MODEL}&width=768&height=768&seed=${4107+index}&nologo=true`;
  const response=await fetch(url,{headers:{authorization:`Bearer ${key}`}});
  if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))throw new Error(`${id}: generation failed (${response.status})`);
  await writeFile(raw,Buffer.from(await response.arrayBuffer()));console.log(`${id}: generated`);
 }
 // Lighting is flattened by dividing out a heavy blur. Each axis is then made to tile without mirroring: the image is rolled by half so its
 // edges meet in the middle, and that seam is covered by a soft band taken from the unrolled image. The result is centred on mid grey so
 // that the shader can use it as neutral detail over the terrain colours.
 const flat=path.join(RAW,id+'.flat.png'),band=path.join(RAW,id+'.band.png');
 execFileSync('magick',[raw,'-gravity','center','-crop','512x512+0+0','+repage','(','+clone','-blur','0x40',')','-compose','DivideSrc','-composite','-colorspace','sRGB',flat]);
 for(const [roll,size,rotate] of [['+256+0','112x512','0'],['+0+256','512x112','0']]){
  execFileSync('magick',['-size','512x512','xc:black','(','-size',size,'xc:white',')','-gravity','center','-composite','-blur','0x22','-level','0%,70%',band]);
  execFileSync('magick',['(',flat,'-roll',roll,')',flat,band,'-compose','Over','-composite',flat]);
 }
 await rm(band);
 execFileSync('magick',[flat,'-contrast-stretch','0.4%x0.4%',flat]);
 const mean=execFileSync('magick',[flat,'-resize','1x1!','-format','%[fx:r] %[fx:g] %[fx:b]','info:'],{encoding:'utf8'}).trim().split(' ').map(Number);
 execFileSync('magick',[flat,'-channel','R','-evaluate','multiply',String(.5/mean[0]),'-channel','G','-evaluate','multiply',String(.5/mean[1]),'-channel','B','-evaluate','multiply',String(.5/mean[2]),'+channel','-quality','88',file]);
 await rm(flat);
 const entry={id:name,path:`/assets/realm/v1/${name}.webp`,canvas:[512,512],format:'webp',alpha:false,sha256:createHash('sha256').update(await readFile(file)).digest('hex'),source:'Original built-in image generation; local authoring masters retained privately'};
 const at=manifest.findIndex(item=>item.id===name);if(at>=0)manifest[at]=entry;else manifest.push(entry);
 console.log(`${id}: prepared`);
}
await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
