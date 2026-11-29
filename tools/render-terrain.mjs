// Native height-field previews of the playable maps, not generated concept artwork.
import {deflateSync} from 'node:zlib';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {MAP_IDS,isLand} from '../packages/content/src/maps.ts';
import {terrainFor,terrainNoise,TERRAIN_REVISION} from '../apps/web/src/campaign/terrain.ts';
const table=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;table[n]=c>>>0}
const crc=bytes=>{let c=0xffffffff;for(const byte of bytes)c=table[(c^byte)&255]^(c>>>8);return (c^0xffffffff)>>>0};
function chunk(type,data){const name=Buffer.from(type),length=Buffer.alloc(4),checksum=Buffer.alloc(4);length.writeUInt32BE(data.length);checksum.writeUInt32BE(crc(Buffer.concat([name,data])));return Buffer.concat([length,name,data,checksum])}
function png(width,height,rgba){const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(width);ihdr.writeUInt32BE(height,4);ihdr[8]=8;ihdr[9]=6;const rows=Buffer.alloc((width*4+1)*height);for(let y=0;y<height;y++)rgba.copy(rows,y*(width*4+1)+1,y*width*4,(y+1)*width*4);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))])}
const manifestFile='docs/assets.json',manifest=JSON.parse(readFileSync(manifestFile,'utf8'));
for(const map of MAP_IDS){
 const terrain=terrainFor(map),width=1024,height=768,rgba=Buffer.alloc(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const wx=x+.5,wy=y+.5,color=terrain.colour(wx,wy),land=isLand(map,wx,wy);let shade=1;
  if(land){const nx=terrain.height(wx-2,wy)-terrain.height(wx+2,wy),nz=terrain.height(wx,wy-2)-terrain.height(wx,wy+2),length=Math.hypot(nx,4,nz);shade=.68+.5*Math.max(0,(-nx*.54+4*.78-nz*.32)/length)}
  else shade=.98+terrainNoise(wx*.05,wy*.05,87)*.045;
  const coast=!land&&terrain.distance(wx,wy)>-2.1,offset=(y*width+x)*4;
  for(let c=0;c<3;c++)rgba[offset+c]=Math.round(Math.min(255,(coast?color[c]*.72+.22:color[c])*shade*255));rgba[offset+3]=255;
 }
 const path=`apps/web/public/assets/campaign/${map.replaceAll('_','-')}-terrain-v1.png`,bytes=png(width,height,rgba);writeFileSync(path,bytes);
 const asset={id:`${map}-terrain-v1`,path,type:'terrain-map-preview',tool:'Native deterministic terrain renderer',source:'tools/render-terrain.mjs',terrainRevision:TERRAIN_REVISION,dimensions:[width,height],sha256:createHash('sha256').update(bytes).digest('hex'),revision:1,provenance:'Original native raster preview rendered from the same authoritative land mask, elevation sampler and biome palette as the game. No external image or generative artwork used.'};const i=manifest.assets.findIndex(a=>a.id===asset.id);if(i<0)manifest.assets.push(asset);else manifest.assets[i]=asset;console.log(map,bytes.length+' bytes');
}
writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
