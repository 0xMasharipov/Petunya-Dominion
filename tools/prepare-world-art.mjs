import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const assets=[];
for(const id of ['charter-bank','pirate-cove']){
 const path=`/assets/living-world/v1/${id}.png`,bytes=await readFile('apps/web/public'+path);
 assets.push({id,path,sha256:createHash('sha256').update(bytes).digest('hex'),canvas:[bytes.readUInt32BE(16),bytes.readUInt32BE(20)],source:'Generated with the built-in OpenAI image_gen tool. Authoring prompts and masters are retained in docs/art-source/living-world/v1.'});
}
await writeFile('apps/web/public/assets/living-world/v1/manifest.json',JSON.stringify(assets,null,2)+'\n');
