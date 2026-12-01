// Generate public updater feeds even for offline (--publish never) installer builds.
// GitHub publication happens only after both platform jobs pass.
const {createReadStream}=require('node:fs');
const {stat,open,writeFile,readFile}=require('node:fs/promises');
const {createHash}=require('node:crypto');
const {basename,resolve}=require('node:path');
const {inflateRawSync}=require('node:zlib');
async function hashFile(file,algorithm,encoding){const hash=createHash(algorithm);for await(const chunk of createReadStream(file))hash.update(chunk);return hash.digest(encoding)}
module.exports=async function writeUpdateMetadata(context){
 const {version}=JSON.parse(await readFile(resolve(__dirname,'../apps/desktop/package.json'),'utf8')),outputs=[];
 for(const file of context.artifactPaths){const name=basename(file),linux=/Linux-(?:x64|x86_64)\.AppImage$/.test(name),windows=/Windows-x64-Setup\.exe$/.test(name);if(!linux&&!windows)continue;
  const {size}=await stat(file),sha512=await hashFile(file,'sha512','base64');let blockMapSize;
  if(linux){const handle=await open(file,'r');try{const trailer=Buffer.alloc(4);await handle.read(trailer,0,4,size-4);blockMapSize=trailer.readUInt32BE();if(blockMapSize<1||blockMapSize>size-4)throw new Error('Invalid AppImage blockmap');const data=Buffer.alloc(blockMapSize);await handle.read(data,0,blockMapSize,size-blockMapSize-4);JSON.parse(inflateRawSync(data).toString())}finally{await handle.close()}}
  const yaml=`version: ${version}\nfiles:\n  - url: ${name}\n    sha512: ${sha512}\n    size: ${size}\n${linux?`    blockMapSize: ${blockMapSize}\n`:''}path: ${name}\nsha512: ${sha512}\nreleaseDate: '${new Date().toISOString()}'\n`;
  const output=resolve(context.outDir,linux?'latest-linux.yml':'latest.yml');await writeFile(output,yaml);outputs.push(output);console.log('Verified updater metadata: '+basename(output));
 }
 return outputs;
};
