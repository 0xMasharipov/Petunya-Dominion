import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {UNITS} from '../packages/content/src/index.ts';

test('military artwork covers every army and fleet unit and records its actual Meshy source',async()=>{
 const manifest=JSON.parse(await readFile('apps/web/public/assets/military/v1/manifest.json','utf8'));
 assert.deepEqual(manifest.units.map((a:{id:string})=>a.id).sort(),Object.keys(UNITS).sort());assert.equal(manifest.unitCount,20);assert.equal(manifest.newMeshyGenerationCredits,0);
 assert.deepEqual(manifest.art.map((a:{id:string})=>a.id).sort(),['army-header','fleet-header','gunner','navigator','quartermaster']);
 for(const asset of [...manifest.art,...manifest.units]){
  const bytes=await readFile('apps/web/public'+asset.path);assert.equal(bytes.length,asset.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256);assert.ok(asset.dimensions.every((n:number)=>n>=512));
  if(asset.sourceModel){const source=await readFile('apps/web/public'+asset.sourceModel);assert.equal(createHash('sha256').update(source).digest('hex'),asset.sourceModelSha256);assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.ok(asset.triangles>0&&asset.textures>0&&asset.decoded&&asset.uploaded);assert.match(asset.sourceProvenance,/manifest\.json$/)}
  else {assert.equal(bytes.toString('ascii',1,4),'PNG');assert.match(asset.provider,/image_gen/);assert.ok(asset.rights)}
 }
 assert.deepEqual(manifest.rendererVerification.errors,[]);assert.equal(manifest.rendererVerification.desktopCSP,true);
});
