import {readFile,writeFile,copyFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
const prepared=JSON.parse(await readFile('.local-authoring/imported-meshy/v1/prepared/manifest.json','utf8'));
const assignments=[
 {input:'source-3d',id:'harbor-fish-shop',category:'building',use:'fishing_hut'},
 {input:'harbor-lantern',id:'fishing-boat',category:'prop',use:'fishing-boat'},
 {input:'harbor-villa',id:'harbor-villa',category:'building',use:'trading_harbor'},
 {input:'skull-island-fortress',id:'skull-island-fortress',category:'world',use:'pirate-cove'},
 {input:'pirate-ship',id:'pirate-ship',category:'prop',use:'pirate-ship'},
 {input:'lioncrest-manor',id:'lioncrest-manor',category:'building',use:'palace'},
 {input:'market-square',id:'market-square',category:'building',use:'marketplace'},
 {input:'market-arcade',id:'market-arcade',category:'building',use:'general_store'},
];
const dir='apps/web/public/assets/imported-meshy/v1',models=[];await mkdir(dir,{recursive:true});
for(const assignment of assignments){const source=prepared.models.find(m=>m.id===assignment.input);if(!source)throw new Error('Missing prepared model '+assignment.input);await copyFile(source.path,path.join(dir,assignment.id+'.glb'));models.push({...source,id:assignment.id,category:assignment.category,use:assignment.use,path:'/assets/imported-meshy/v1/'+assignment.id+'.glb',triangleBudget:assignment.category==='world'?300000:50000,processingCredits:0})}
await writeFile(path.join(dir,'manifest.json'),JSON.stringify({version:1,provider:'User-supplied Meshy exports',models},null,2)+'\n');
const entries=category=>Object.fromEntries(models.filter(m=>m.category===category).map(m=>[m.use,m.path]));await writeFile('apps/web/src/campaign/assets/imported-meshy.json',JSON.stringify({version:1,buildings:entries('building'),world:entries('world'),props:entries('prop')},null,2)+'\n');
console.log(JSON.stringify({registered:models.length,bytes:models.reduce((n,m)=>n+m.bytes,0),triangles:models.reduce((n,m)=>n+m.triangles,0),originalBytes:models.reduce((n,m)=>n+m.sourceBytes,0),sourceFolders:['models/imported-meshy/v1','models/new-assets']}));
