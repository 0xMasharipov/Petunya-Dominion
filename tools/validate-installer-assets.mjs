import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=process.cwd(),manifest=JSON.parse(await readFile('packaging/windows/assets/manifest.json','utf8'));
function local(file){const absolute=path.resolve(root,file);assert.ok(absolute.startsWith(root+path.sep));return absolute}
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
for(const item of [...manifest.masters,...manifest.assets]){
 const bytes=await readFile(local(item.path));assert.equal(hash(bytes),item.sha256,item.path);if(item.bytes)assert.equal(bytes.length,item.bytes,item.path);
 if(item.path.endsWith('.png')){assert.equal(bytes.toString('ascii',1,4),'PNG');assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],item.dimensions,item.path)}
 else if(item.format==='bmp'){assert.equal(bytes.toString('ascii',0,2),'BM');assert.deepEqual([bytes.readInt32LE(18),Math.abs(bytes.readInt32LE(22))],item.dimensions,item.path);assert.equal(bytes.readUInt16LE(28),24,item.path);assert.equal(bytes.readUInt32LE(30),0,'BMP must be uncompressed');assert.equal(bytes.readUInt32LE(2),bytes.length)}
 else if(item.format==='ico'){assert.equal(bytes.readUInt16LE(0),0);assert.equal(bytes.readUInt16LE(2),1);const sizes=[];for(let i=0;i<bytes.readUInt16LE(4);i++){const start=6+i*16,w=bytes[start]||256,h=bytes[start+1]||256;assert.equal(w,h);assert.ok(bytes.readUInt32LE(start+12)+bytes.readUInt32LE(start+8)<=bytes.length);sizes.push(w)}assert.deepEqual(sizes.sort((a,b)=>a-b),[16,32,48,64,128,256]);assert.deepEqual(item.sizes,sizes.map(size=>[size,size]))}
 else throw new Error('Unexpected asset format '+item.path);
}
const config=JSON.parse(await readFile('packaging/windows/electron-builder.artwork.json','utf8'));for(const value of [config.win.icon,...Object.entries(config.nsis).filter(([key])=>/Icon|Header|Sidebar/.test(key)).map(([,value])=>value)]){assert.ok(value.startsWith('packaging/windows/assets/'));assert.ok(manifest.assets.some(asset=>asset.path===value),value)}
const html=await readFile('packaging/windows/preview/index.html','utf8');for(const [,ref]of html.matchAll(/(?:src|href)="([^"]+)"/g))await readFile(local(path.join('packaging/windows/preview',ref)));
const nsis=await readFile('packaging/windows/branding.nsh','utf8');for(const [,file]of nsis.matchAll(/\$\{PETUNYA_INSTALLER_ART_DIR\}\\([^"\n]+)/g))assert.ok(manifest.assets.some(asset=>asset.path==='packaging/windows/assets/'+file),file);
console.log(JSON.stringify({valid:true,masters:manifest.masters.length,assets:manifest.assets.length,bitmaps:manifest.assets.filter(a=>a.format==='bmp').length,icons:manifest.assets.filter(a=>a.format==='ico').length,bytes:manifest.assets.reduce((sum,a)=>sum+a.bytes,0),configReferences:'verified'},null,2));
