import {mkdir,readFile,stat,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {BUILDINGS,UNITS} from '../packages/content/src/index.ts';

// Plans are authoring metadata, never a runtime asset manifest or a paid submission.
const root=process.cwd(),output=path.join(root,'.local-authoring/meshy');
const portraits=JSON.parse(await readFile('apps/web/src/campaign/assets/construction-art.json','utf8')) as Record<string,string>;
const codeNative=new Set(['dirt_road','paved_road','cobblestone_road','concrete_road','bridge','railway','flagpole','statue','fountain','hedge','town_square','flowering_bush','arcade_plaza','chapel','small_church','church','mosque','ancient_temple','royal_pavilion','bazaar_square']);
const cleanReferences:Record<string,string>={
 bank:'apps/web/public/assets/living-world/v1/charter-bank.png',
 residence:'docs/art-source/buildings/white-background-v1/residence.png',
 town_hall:'docs/art-source/buildings/white-background-v1/civic-center.png',
 warehouse:'docs/art-source/buildings/white-background-v1/warehouse.png',
 flour_mill:'docs/art-source/buildings/white-background-v1/windmill.png',
};
async function exists(file:string){try{return (await stat(file)).isFile()}catch{return false}}
const assets=[];
for(const b of Object.values(BUILDINGS)){
 const reference=cleanReferences[b.id]??('apps/web/public'+portraits[b.id]);
 assets.push({id:b.id,category:'building',name:b.name.en,footprint:b.size,
  action:codeNative.has(b.id)?'retain-code-native':'generate-3d',priority:b.id==='bank'?1:cleanReferences[b.id]?2:3,
  reference:await exists(reference)?reference:null,referenceReview:cleanReferences[b.id]?'existing-clean-reference':'existing-illustration-needs-framing-review',
  modelType:'smart-topology',geometryModel:'meshy-t2',textureModel:'meshy-n1',targetTriangles:b.size[0]*b.size[1]>=36?5000:3000,
  finalPath:`apps/web/public/assets/meshy/v1/buildings/${b.id}.glb`,status:'not-submitted'});
}
for(const u of Object.values(UNITS)){
 const reference=`apps/web/public/assets/imperial/v1/units/${u.id}.webp`;
 assets.push({id:u.id,category:'unit',name:u.name.en,action:'generate-3d',priority:4,
  reference:await exists(reference)?reference:null,referenceReview:u.ship?'needs-isolated-ship-reference':'needs-single-subject-reference',
  modelType:'smart-topology',geometryModel:u.ship?'meshy-t2':'meshy-t2.5',textureModel:'meshy-n1',targetTriangles:u.ship?5000:3000,
  riggingRequired:!u.ship&&!['field_guns','siege_battery','armored_howitzer','caravan'].includes(u.id),
  finalPath:`apps/web/public/assets/meshy/v1/units/${u.id}.glb`,status:'not-submitted'});
}
assets.push({id:'pirate-cove',category:'world',name:'Pirate hideout',action:'generate-3d',priority:3,reference:'apps/web/public/assets/living-world/v1/pirate-cove.png',referenceReview:'needs-isolated-building-reference',modelType:'smart-topology',geometryModel:'meshy-t2',textureModel:'meshy-n1',targetTriangles:6000,finalPath:'apps/web/public/assets/meshy/v1/world/pirate-cove.glb',status:'not-submitted'});
const plan={version:1,provider:'Meshy',runner:['node','tools/meshy.mjs'],format:'glb',textureResolution:'2k',
 note:'Inventory only. No paid tasks have been submitted. Review references and verify account balance/pricing before generation. Rigging, animation and additional LODs are separate stages.',
 retainExisting:['CC0 trees, rocks and scenery','Animated sheep, cows and horses','Dynamic heraldry and flags','Road surfaces and terrain','Procedural construction states and movement effects'],
 counts:{buildings:Object.keys(BUILDINGS).length,units:Object.keys(UNITS).length,world:1,generate:assets.filter(a=>a.action==='generate-3d').length,codeNative:assets.filter(a=>a.action==='retain-code-native').length},assets};
await mkdir(output,{recursive:true});await writeFile(path.join(output,'asset-plan.json'),JSON.stringify(plan,null,2)+'\n');
console.log(JSON.stringify({path:path.join(output,'asset-plan.json'),counts:plan.counts}));
