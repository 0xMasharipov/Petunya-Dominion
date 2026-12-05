// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BUILDINGS,CONTENT_VERSION,GOVERNMENT_AGENCY_ENVELOPES,SCALE,buildingSize} from '../packages/content/src/index.ts';
import {applyCommand,placementError} from '../packages/simulation/src/commands.ts';
import {developedCampaign} from '../packages/simulation/test/fixtures.ts';
import {constructionImage} from '../apps/web/src/campaign/buildingArtwork.ts';
import type {CampaignState} from '../packages/simulation/src/types.ts';

function fixture(){const s=developedCampaign('agency','Agency','crown_seas',42,'verdant');s.status='running';for(const seat of Object.values(s.seats)){seat.human=true;seat.connected=true}const n=s.nations['nation-1'],t=s.settlements['settlement-1'];n.gold=50000*SCALE;n.age=2;for(const good of ['stone','planks'] as const)t.inventory.available[good]=2000*SCALE;return s}
let sequence=0;
const command=(s:CampaignState,payload:unknown)=>applyCommand(s,'seat-1',{id:`agency-command-${++sequence}`,sequence:s.seats['seat-1'].sequence+1,contentVersion:CONTENT_VERSION,payload});
function site(s:CampaignState,orientation:0|1){const t=s.settlements['settlement-1'];for(let r=6;r<70;r+=2)for(let dy=-r;dy<=r;dy+=2)for(let dx=-r;dx<=r;dx+=2){const x=t.x+dx,y=t.y+dy;if(!placementError(s,'nation-1',t.id,'government_agency',x,y,orientation))return {x,y}}throw new Error('No site for the agency')}

test('the agency reserves its whole final plot from the first level, in both orientations',()=>{
 assert.deepEqual(BUILDINGS.government_agency.size,[10,8]);assert.ok(GOVERNMENT_AGENCY_ENVELOPES.every(([w,d],i)=>w<=10&&d<=8&&(i===0||w>GOVERNMENT_AGENCY_ENVELOPES[i-1][0])));
 for(const orientation of [0,1] as const){
  let s=fixture();const t=s.settlements['settlement-1'],p=site(s,orientation),built=command(s,{type:'build',settlementId:t.id,kind:'government_agency',...p,orientation});assert.ok(built.result.accepted,built.result.key);s=built.state;
  const agency=Object.values(s.buildings).find(b=>b.kind==='government_agency')!;assert.deepEqual(agency.footprint,[10,8]);assert.deepEqual(buildingSize(agency),[10,8]);assert.equal(agency.level,1);
  const [w,d]=orientation?[8,10]:[10,8];
  for(const [dx,dy]of [[0,0],[w-1,0],[0,d-1],[w-1,d-1],[Math.floor(w/2),Math.floor(d/2)]])for(const kind of ['dirt_road','hedge'])assert.ok(placementError(s,'nation-1',t.id,kind,p.x+dx,p.y+dy,0),`${kind} inside the reserved plot at ${dx},${dy}`);
 }
});
test('upgrades keep the plot, never ask for more land and stop at the grand council',()=>{
 let s=fixture();const t=s.settlements['settlement-1'],p=site(s,0);s=command(s,{type:'build',settlementId:t.id,kind:'government_agency',...p,orientation:0}).state;
 const id=Object.values(s.buildings).find(b=>b.kind==='government_agency')!.id;assert.equal(command(s,{type:'upgrade',buildingId:id}).result.accepted,false,'a site still under construction cannot be enlarged');
 for(const level of [2,3]){s.buildings[id].construction=null;const next=command(s,{type:'upgrade',buildingId:id});assert.ok(next.result.accepted,next.result.key);s=next.state;const b=s.buildings[id];assert.equal(b.level,level);assert.ok(b.construction);assert.deepEqual([b.x,b.y,b.footprint],[p.x,p.y,[10,8]])}
 s.buildings[id].construction=null;assert.equal(command(s,{type:'upgrade',buildingId:id}).result.accepted,false);
});
test('each level has its own prepared model and portrait, matching the published manifest',()=>{
 const manifest=JSON.parse(readFileSync('apps/web/public/assets/government-agency/v1/manifest.json','utf8')) as {models:{id:string;path:string;sha256:string;bytes:number;triangles:number}[]};assert.deepEqual(manifest.models.map(m=>m.id),['level-1','level-2','level-3']);
 for(const [i,model]of manifest.models.entries()){
  const bytes=readFileSync('apps/web/public'+model.path);assert.equal(bytes.toString('ascii',0,4),'glTF');assert.equal(bytes.length,model.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),model.sha256);assert.ok(model.triangles>20000&&model.triangles<=80000,model.id);
  const portrait=readFileSync('apps/web/public'+constructionImage('government_agency',i+1));assert.equal(portrait.subarray(8,12).toString(),'WEBP');assert.match(constructionImage('government_agency',i+1),new RegExp(`portrait-${i+1}\\.webp$`));
 }
 assert.ok(!JSON.stringify(manifest).includes('.local-authoring'),'private authoring paths stay out of the published manifest');
});
