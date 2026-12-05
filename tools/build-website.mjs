import {build} from 'vite';
import {cp,mkdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
await build({configFile:resolve('apps/web/vite.config.ts'),root:resolve('apps/web'),mode:'website',publicDir:false,build:{outDir:'dist-website',emptyOutDir:true}});
const output='apps/web/dist-website';await mkdir(output+'/assets',{recursive:true});
for(const file of ['favicon.ico','favicon.svg','site.webmanifest','llms.txt','agents.json','requirements.json'])await cp('apps/web/public/'+file,output+'/'+file);
for(const folder of ['dominion','brand/v4','website'])await cp('apps/web/public/assets/'+folder,output+'/assets/'+folder,{recursive:true});
console.log('Website built with artwork only. Game models stay in the installers.');
