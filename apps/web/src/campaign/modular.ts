import * as THREE from 'three';
import {BUILDINGS} from '../../../../packages/content/src/index.ts';
import type {Heraldry} from '../../../../packages/content/src/heraldry.ts';
import {Assembly,fitBuilding,KIT_SOURCE} from './kit.ts';
import {BUILDING_DESIGNS} from './buildingDesigns.ts';
import {animatedFlag} from './heraldry.ts';
import {natureObject} from './nature.ts';
import {windmillSails} from './movingBuildings.ts';
const STONE='#c5b99d',PLASTER='#e1d0ad',WOOD='#73513a',DARK='#403e36',IRON='#424b50',GOLD='#c5a45c',LIGHT='#ffc977';
export const ARCHITECTURE_VISUAL_REVISION='dominion-working-buildings-r5';
/** All permanent buildings use the supplied modular meshes, with equipment appropriate to their purpose. */
export function modularBuilding(kind:string,level:number,residenceClass:number,flag:Heraldry):THREE.Group|null{
 const def=BUILDINGS[kind],design=BUILDING_DESIGNS[kind];if(!def||!design||['dirt_road','paved_road','cobblestone_road','concrete_road','flagpole'].includes(kind))return null;
 const a=new Assembly(),[fw,fd]=def.size,home=kind==='residence',tier=home?Math.min(4,Math.max(level,residenceClass+1)):level,w=home?1.5:fw*.74,d=home?1.38:fd*.66,h=home?.82+(tier-1)*.06:1.05+level*.14,feature=design.feature,accent=design.accent??flag.primary;
 let panes=0;
 const box=(x:number,y:number,z:number,ww:number,hh:number,dd:number,color=WOOD)=>a.box(x,y,z,ww,hh,dd,color);
 const post=(x:number,y:number,z:number,height:number,r=.09,color=WOOD)=>a.piece('pillar',x,y,z,r,height,r,color);
 const cylinder=(x:number,y:number,z:number,r:number,height:number,color=IRON)=>a.piece('cylinder',x,y,z,r,height,r,color);
 const roof=(x:number,y:number,z:number,ww:number,hh:number,dd:number,color=accent)=>a.piece('cone',x,y,z,ww,hh,dd,color);
 const beam=(x1:number,y1:number,z1:number,x2:number,y2:number,z2:number,r=.08,color=WOOD)=>{
  const start=new THREE.Vector3(x1,y1,z1),end=new THREE.Vector3(x2,y2,z2),length=start.distanceTo(end),geo=new THREE.CylinderGeometry(r/2,r/2,length,6);geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),end.sub(start).normalize()));geo.translate((x1+x2)/2,(y1+y2)/2,(z1+z2)/2);a.geometry(geo,color);
 };
 const shell=(x:number,y:number,z:number,ww:number,dd:number,hh:number,floors=1,roofColor=accent)=>{
  box(x,y,z,ww+.1,.12,dd+.1,STONE);
  for(let floor=0;floor<floors;floor++){
   const yy=y+.12+floor*hh;
   for(const side of [-1,1]){
    for(let bay=0;bay<3;bay++){const px=x+(bay-1)*ww/3,isDoor=floor===0&&side===1&&bay===1;
     a.piece(isDoor?'wall door':'wall window',px,yy,z+side*dd/2,ww/3,hh,.08,PLASTER,0,side<0?Math.PI:0);
     if(isDoor)a.piece('door',px,yy+.02,z+side*(dd/2+.025),ww*.19,hh*.83,.07,WOOD);
     else{box(px,yy+hh*.32,z+side*(dd/2-.015),ww*.16,hh*.43,.025,LIGHT);a.piece('window',px,yy+hh*.27,z+side*(dd/2+.023),ww*.2,hh*.53,.045,WOOD,0,side<0?Math.PI:0);panes++}
    }
    a.piece('wall window',x+side*ww/2,yy,z,dd,hh,.08,PLASTER,0,Math.PI/2);box(x+side*(ww/2-.025),yy+hh*.31,z,.025,hh*.42,dd*.3,LIGHT);panes++;
    for(const end of [-1,1])post(x+side*ww/2,yy,z+end*dd/2,hh,.065);
   }
   box(x,yy+hh-.045,z,ww+.09,.065,dd+.09);
  }
  roof(x,y+.12+hh*floors,z,ww+.25,.55+level*.09,dd+.24,roofColor);
  a.piece('stairs',x,y,z+dd/2+.14,ww*.27,.13,.28,STONE);return y+.12+hh*floors;
 };
 const chimney=(x:number,z:number,y:number,height=1)=>{box(x,y,z,.26,height,.3,'#a67858');box(x,y+height,z,.34,.08,.38,STONE);box(x,y+height+.08,z,.22,.025,.26,DARK)};
 const keg=(x:number,y:number,z:number,r=.36,hh=.55)=>{cylinder(x,y,z,r,hh,'#a17e50');for(const yy of [.08,hh-.12])cylinder(x,y+yy,z,r*1.04,.045,IRON)};
 const crate=(x:number,y:number,z:number,ss=.4)=>{box(x,y,z,ss,ss,ss,'#ac8758');for(const dy of [.08,ss-.1])box(x,y+dy,z,ss+.015,.04,ss+.015,WOOD)};
 const fence=(ww:number,dd:number)=>{for(const side of [-1,1]){a.piece('fence wood',0,.12,side*dd/2,ww,.52,.09,WOOD);a.piece('fence wood',side*ww/2,.12,0,dd,.52,.09,WOOD,0,Math.PI/2)}};
 const cannon=(x:number,y:number,z:number,turn=0,large=false)=>{
  const tube=new THREE.CylinderGeometry(large?.14:.095,large?.19:.13,large?1.6:1.1,8);tube.rotateX(Math.PI/2);tube.rotateY(turn);tube.translate(x,y+.55,z+.2);a.geometry(tube,IRON);box(x,y+.18,z,.42,.27,.7,WOOD);
  for(const side of [-1,1])a.piece('cylinder',x+side*.33,y+.08,z,.5,.12,.5,DARK,0,0,Math.PI/2);
 };
 box(0,0,0,fw*.9,.12,fd*.9,STONE);
 switch(design.family){
 case 'home':{
  const floors=tier>1?2:1,top=shell(0,.12,0,w,d,h,floors);chimney(-w*.27,-d*.24,top+.12,.62);
  if(tier>=3){shell(w*.16,top+.08,d*.2,w*.35,d*.34,.32,1);a.tags.add('dormer')}
  if(tier===4){shell(w*.49,.12,-d*.16,.42,.58,.7,1);a.tags.add('annex')}
  for(const side of [-1,1]){box(side*w*.28,.14,d/2+.17,.34,.12,.22,STONE);for(let i=0;i<3;i++)a.piece('sphere',side*w*.28+(i-1)*.1,.27,d/2+.17,.095,.12,.095,i%2?'#c08097':'#d9b75e')}
  break;
 }
 case 'farm':case 'livestock':{
  shell(-fw*.25,.12,-fd*.23,fw*.31,fd*.35,h*.8,1);fence(fw*.87,fd*.87);
  if(design.family==='farm')for(let row=0;row<5;row++)for(let col=0;col<7;col++){const x=-fw*.32+col*fw*.105,z=fd*.02+row*fd*.073;box(x,.13,z,.08,.04,fd*.052,'#78603d');a.piece(feature==='trellis'?'pillar':'cone2',x,.18,z,feature==='herbs'?.18:.08,feature==='trellis'?.8:.3+((row+col)%3)*.05,.08,accent)}
  else{box(fw*.22,.14,fd*.24,fw*.32,.2,.22,WOOD);box(fw*.22,.31,fd*.24,fw*.29,.03,.18,'#c6b261');box(fw*.2,.14,-fd*.2,.5,.23,.4,STONE);box(fw*.2,.35,-fd*.2,.4,.025,.3,'#79a6a2');if(feature==='stables'){shell(fw*.1,.12,0,fw*.42,fd*.58,h*.8);box(fw*.2,.14,fd*.24,.5,.22,.36,'#bba469');a.tags.add('horse_stalls')}}
  break;
 }
 case 'lumber':{
  shell(-w*.2,.12,-d*.16,w*.58,d*.6,h*.9,1);for(let i=0;i<6;i++)a.piece('cylinder',w*.28+(i%2)*.2,.2+Math.floor(i/2)*.16,d*.16,.22,d*.7,.22,'#a27f53',Math.PI/2);
  box(-w*.17,.15,d*.24,w*.55,.5,.3,WOOD);box(-w*.17,.65,d*.24,w*.62,.07,.38,STONE);
  if(feature==='saw'){a.piece('cylinder',-w*.16,.5,d*.24,.6,.06,.6,IRON,0,0,Math.PI/2);a.tags.add('saw_blade')}
  if(feature==='carpentry'){for(let i=0;i<3;i++){box(-w*.3+i*.25,.74,d*.23,.08,.06,.22,IRON);post(-w*.3+i*.25,.68,d*.23,.13,.04)}a.tags.add('tool_bench')}
  break;
 }
 case 'mine':{
  if(feature==='quarry'||feature==='pit'){
   // An open excavation has retaining ledges, exposed material and a lifting derrick.
   for(let i=0;i<3;i++){const y=.13+i*.14,ww=fw*(.87-i*.18),dd=fd*(.87-i*.18);for(const side of [-1,1]){box(side*ww/2,y,0,.18,.15,dd,accent);box(0,y,side*dd/2,ww,.15,.18,accent)}}
   box(0,.14,0,fw*.36,.035,fd*.36,feature==='quarry'?DARK:accent);
   if(feature==='quarry'){for(let i=0;i<4;i++)box((i%2-.5)*w*.36,.17,d*.1+Math.floor(i/2)*.27,.4,.28,.25,STONE)}
   else for(let i=0;i<5;i++)a.piece('sphere',(i-2)*w*.13,.15,d*.18,.42,.24,.36,accent);
   post(-w*.32,.15,-d*.22,h*1.6,.12);beam(-w*.32,h*1.7,-d*.22,w*.15,h*1.7,-d*.22,.09);post(w*.15,.28,-d*.22,h*1.35,.02,IRON);keg(w*.15,.18,-d*.22,.22,.3);a.tags.add('open_excavation');break;
  }
  const steps=3;for(let i=0;i<steps;i++)box(0,.13+i*.09,0,fw*(.86-i*.16),.10,fd*(.86-i*.16),accent);
  box(0,.4,-d*.1,w*.48,h*.8,.07,DARK);for(const side of [-1,1]){post(side*w*.26,.3,-d*.1,h*1.2,.14);beam(side*w*.26,.45,-d*.1,0,h+1,-d*.1,.11)}box(0,h+1,-d*.1,w*.7,.14,.25);
  if(feature==='shaft'){a.piece('torus',0,h*.85,-d*.05,.6,.12,.6,IRON,Math.PI/2);for(const side of [-1,1])box(side*.18,.25,d*.18,.045,.055,d*.67,IRON);crate(0,.3,d*.26,.55)}
  else for(let i=0;i<4;i++)box((i%2-.5)*w*.5,.4,d*.22+Math.floor(i/2)*.26,.4,.35,.3,accent);
  a.tags.add('excavation');break;
 }
 case 'mill':{
  const top=shell(0,.12,0,w*.64,d*.67,h*1.2,2);if(feature==='windmill'){
   const blades=windmillSails(h*1.5);blades.position.set(0,top*.78,d*.37);a.group.add(blades);a.tags.add('windmill');
  }else{const wheel=new Assembly();wheel.piece('torus',0,0,0,h*1.8,.14,h*1.8,WOOD,Math.PI/2);for(let i=0;i<10;i++){const angle=i*Math.PI/5,geo=new THREE.BoxGeometry(.16,.28,.5);geo.rotateZ(angle);geo.translate(Math.sin(angle)*h*.8,Math.cos(angle)*h*.8,0);wheel.geometry(geo,WOOD)}const g=wheel.finish();g.name='waterwheel';g.position.set(w*.43,h*.85,0);g.rotation.y=Math.PI/2;a.group.add(g);a.tags.add('waterwheel')}
  break;
 }
 case 'factory':{
  const large=['steel','machinery','foundry','armory','generator','distillery'].includes(feature),top=shell(-w*.1,.12,-d*.14,w*.8,d*.64,h,large?2:1,'#796b5d');
  if(['kiln','charcoal','furnace','smelter','glass','foundry'].includes(feature)){
   cylinder(w*.25,.15,d*.25,w*.35,h*.9,accent);roof(w*.25,h*.9+.15,d*.25,w*.4,.4,w*.4,accent);box(w*.25,.24,d*.25+w*.19,w*.22,h*.42,.05,DARK);box(w*.25,.26,d*.25+w*.2,w*.14,h*.28,.025,'#eb8c43');a.tags.add('furnace');
  }
  if(feature==='pumpjack'){
   post(w*.15,.15,d*.16,h*1.8,.16,IRON);for(const side of [-1,1])beam(w*.15,h*1.8,d*.16,w*.15+side*w*.3,.15,d*.16,.1,IRON);
   const pump=new Assembly();pump.box(0,0,0,w*.65,.13,.14,IRON);pump.box(w*.32,-.35,0,.22,.65,.16,IRON);const g=pump.finish();g.position.set(w*.15,h*1.8,d*.16);g.name='pumpjack';a.group.add(g);a.tags.add('pumpjack');
  }else if(feature==='generator'){
   cylinder(w*.12,.15,d*.24,.65,.55,IRON);a.piece('torus',w*.12,.75,d*.24,.8,.11,.8,GOLD,Math.PI/2);for(const side of [-1,1]){post(side*w*.33,.15,d*.3,h*.8,.065,IRON);a.piece('sphere',side*w*.33,h*.8+.15,d*.3,.18,.12,.18,'#b6c7bf')}a.tags.add('generator_flywheel');
  }else if(['distillery','brewery'].includes(feature)){
   for(let i=0;i<3;i++){cylinder(-w*.25+i*w*.25,.15,d*.29,w*.22,h,feature==='brewery'?'#b98b58':IRON);roof(-w*.25+i*w*.25,h+.15,d*.29,w*.24,.22,w*.24,IRON)}a.tags.add('storage_tanks');
  }else if(['loom','printing','anvil','machinery','armory'].includes(feature)){
   const x=w*.2,z=d*.24;box(x,.2,z,w*.38,.45,d*.3,WOOD);box(x,.65,z,w*.4,.08,d*.33,IRON);
   if(feature==='loom'){for(const side of [-1,1])post(x+side*w*.18,.7,z,.8,.06);box(x,.98,z,w*.3,.5,.035,'#d7c8a3');box(x,1.48,z,w*.43,.07,.12,WOOD)}
   if(feature==='printing'){for(const side of [-1,1])post(x+side*w*.17,.7,z,.85,.065);box(x,1.55,z,w*.45,.08,.14,WOOD);post(x,.84,z,.7,.045,IRON);box(x,.78,z,.5,.06,.38,PLASTER);box(x,1.2,z,.5,.09,.4,IRON)}
   if(feature==='anvil'){box(x,.73,z,.35,.16,.25,IRON);box(x, .89,z,.64,.09,.28,IRON);a.piece('cone',x+.37,.89,z,.25,.09,.2,IRON,0,0,-Math.PI/2)}
   if(feature==='machinery'){for(const side of [-1,1])a.piece('torus',x+side*.22,.95,z,.38,.08,.38,IRON,Math.PI/2);box(x,.85,z,.7,.12,.16,IRON)}
   if(feature==='armory'){for(let i=0;i<4;i++){post(x+(i-1.5)*.17,.74,z,.7,.028,WOOD);box(x+(i-1.5)*.17,1.25,z,.045,.35,.045,IRON)}}a.tags.add(feature+'_equipment');
  }
  if(!['pumpjack','loom','printing'].includes(feature))chimney(-w*.32,-d*.23,top+.15,large?1.4:.8);
  crate(-w*.33,.15,d*.3,.4);break;
 }
 case 'harbor':{
  // Timber deck, driven piles, bollards, stairs and working equipment stay within the owned footprint.
  for(let i=0;i<16;i++)box(0,.14,-fd*.42+i*fd*.055,fw*.88,.065,fd*.05,'#a8885c');
  for(const side of [-1,1])for(const z of [-fd*.33,0,fd*.33]){post(side*fw*.37,-.25,z,.85,.14);cylinder(side*fw*.37,.24,z,.19,.19,IRON)}
  if(feature!=='pier')shell(-fw*.2,.23,-fd*.21,fw*.43,fd*.42,h*.8,1);
  if(['trade','pier','slipway','drydock'].includes(feature)){const x=fw*.23;post(x,.2,0,h*1.8,.15);beam(x,h*1.9,0,x-fw*.34,h*1.9,0,.13);beam(x,h*1.15,0,x-fw*.32,h*1.9,0,.08);post(x-fw*.32,.65,0,h*1.25,.025,IRON);crate(x-fw*.32,.25,0,.5);a.tags.add('dock_crane')}
  if(feature==='slipway'||feature==='drydock'){for(const side of [-1,1])box(side*fw*.14,.25,fd*.17,.08,.1,fd*.4,IRON);for(let i=0;i<5;i++)a.piece('torus',0,.3,fd*.04+i*.26,fw*.33,.09,fw*.33,WOOD,Math.PI/2);a.tags.add('hull_frames')}
  if(feature==='nets'){for(let i=0;i<5;i++)box(fw*.26,.3+i*.05,fd*.22,.58,.035,.38,i%2?STONE:WOOD);keg(fw*.25,.2,-fd*.22);a.tags.add('fishing_nets')}
  break;
 }
 case 'warehouse':{
  shell(0,.12,-d*.1,w,d*.72,h,feature==='silos'?1:Math.min(2,level));
  if(feature==='silos'){for(const side of [-1,1]){cylinder(side*w*.25,.15,d*.3,w*.32,h*1.6,'#d8c3a0');roof(side*w*.25,h*1.6+.15,d*.3,w*.37,.5,w*.37,accent)}a.tags.add('grain_silos')}
  else{for(let i=0;i<4;i++)crate((i-1.5)*w*.2,.15,d*.3,.4);a.piece('ramp',w*.25,.12,d*.4,.7,.35,.7,WOOD);a.tags.add('loading_ramp')}
  if(feature==='station')for(const side of [-1,1])box(side*.22,.14,0,.05,.055,fd*.9,IRON);break;
 }
 case 'shop':{
  const top=shell(0,.12,-d*.1,w,d*.7,h,Math.min(2,level));for(let i=0;i<6;i++)box((i-2.5)*w/6,h*.87,d*.36,w/6,.065,.65,i%2?PLASTER:accent);for(const side of [-1,1])post(side*w*.44,.14,d*.56,h*.83,.065);box(0,.15,d*.43,w*.86,.42,.26,WOOD);
  if(feature==='kegs'){keg(w*.28,.15,d*.48);chimney(-w*.3,-d*.18,top,.8)}
  else if(feature==='oven'){roof(-w*.3,.19,d*.36,.6,.5,.5,'#b78659');for(let i=0;i<3;i++)box((i-1)*.24,.62,d*.43,.18,.08,.14,'#d2a559');chimney(-w*.27,-d*.2,top,.7)}
  else if(feature==='cloth'){for(let i=0;i<4;i++)box((i-1.5)*.25,.62,d*.45,.19,.13,.24,['#a65f54','#d5c391',accent,'#709399'][i])}
  else if(feature==='medicine'){for(let i=0;i<5;i++)cylinder((i-2)*.15,.62,d*.45,.08,.2,i%2?'#668f80':'#b18d55');a.tags.add('medicine_bottles')}
  else for(let i=0;i<5;i++)a.piece('sphere',(i-2)*w*.14,.6,d*.43,.2,.18,.2,i%2?'#a8834e':'#b79660');break;
 }
 case 'fort':{
  if(feature==='tower'||feature==='outpost'||feature==='gate'){const th=h*(feature==='tower'?2.6:1.7);box(0,.12,0,w*.66,th,d*.66,STONE);box(0,th+.12,0,w*.83,.15,d*.83,PLASTER);for(const side of [-1,1])for(let i=0;i<3;i++){box(side*w*.36,th+.27,(i-1)*d*.28,.16,.3,.16,STONE);box((i-1)*w*.28,th+.27,side*d*.36,.16,.3,.16,STONE)}box(0,.17,d*.34,w*.29,th*.5,.035,DARK);if(feature==='outpost')fence(fw*.87,fd*.87)}
  else{shell(-w*.16,.12,-d*.17,w*.76,d*.58,h,feature==='police'?2:1);fence(fw*.87,fd*.87);
   if(feature==='targets'){for(let i=0;i<3;i++){post((i-1)*w*.25,.14,d*.32,.6,.055);a.piece('torus',(i-1)*w*.25,.5,d*.32,.35,.045,.35,PLASTER,Math.PI/2);a.piece('sphere',(i-1)*w*.25,.62,d*.35,.12,.12,.025,'#a65d4b')}a.tags.add('rifle_targets')}
   else if(feature==='battery'||feature==='artillery'){for(const x of [-w*.22,w*.22])cannon(x,.15,d*.23,0,feature==='battery');a.tags.add('cannon_emplacements')}
   else for(let i=0;i<4;i++){post(w*.25,.17+(i%2)*.08,-d*.25+i*.22,.8,.035,IRON);box(w*.25,.35,-d*.25+i*.22,.12,.18,.08,WOOD)}
  }break;
 }
 case 'civic':{
  const formal=['bank','chamber','exchange','admiralty','palace','academy','campus','customs','greenhouse'].includes(feature),floors=formal?2:1,top=shell(0,.12,-d*.1,w*.88,d*.7,h,floors);
  if(formal){box(0,.21,d*.28,w*.74,.16,.72,STONE);for(let i=0;i<5;i++)cylinder((i-2)*w*.14,.37,d*.28,.14,h*.9,PLASTER);roof(0,h*.9+.37,d*.28,w*.9,.45,.7,STONE);a.tags.add('portico')}
  if(['clock','bell','fire','academy'].includes(feature)){const th=h*1.4;box(0,top+.25,-d*.1,w*.22,th,d*.22,PLASTER);roof(0,top+th+.25,-d*.1,w*.34,.65,d*.34,accent);a.piece('cylinder',0,top+.5,-d*.1+d*.12,.29,.04,.29,GOLD,Math.PI/2);if(feature==='fire')chimney(w*.3,-d*.2,top,1.4);a.tags.add('civic_tower')}
  if(feature==='medical'){box(0,top+.05,d*.28,.44,.11,.05,'#ad5f50');box(0,top-.1,d*.28,.11,.4,.05,'#ad5f50')}
  if(feature==='chamber'){cylinder(0,top+.1,-d*.1,w*.43,.2,STONE);a.piece('sphere',0,top+.28,-d*.1,w*.57,.85,w*.57,'#799a8c');a.tags.add('parliament_dome')}
  if(feature==='bank'){for(let i=0;i<3;i++)for(let j=0;j<=i;j++)cylinder((i-1)*.2,.37+j*.055,d*.43,.16,.05,GOLD);a.tags.add('coin_stacks')}
  if(feature==='bell'||feature==='campus'){box(-w*.24,.15,d*.42,.6,.45,.35,WOOD);box(-w*.24,.6,d*.42,.5,.055,.29,PLASTER);box(-w*.24,.66,d*.42,.025,.06,.28,WOOD);a.tags.add('school_books')}
  if(feature==='fire'){for(const side of [-1,1])a.piece('cylinder',w*.25+side*.2,.35,d*.34,.4,.07,.4,DARK,0,0,Math.PI/2);cylinder(w*.25,.3,d*.34,.28,.4,'#b77149');a.piece('torus',w*.25,.9,d*.34,.42,.075,.42,WOOD,Math.PI/2);a.tags.add('fire_pump')}
  if(feature==='exchange'){post(0,.4,d*.43,.7,.04,GOLD);box(0,1.1,d*.43,.7,.04,.05,GOLD);for(const side of [-1,1]){post(side*.3,.75,d*.43,.35,.015,GOLD);cylinder(side*.3,.7,d*.43,.24,.035,GOLD)}a.tags.add('trade_scales')}
  if(feature==='baths'){for(const side of [-1,1])a.piece('sphere',side*w*.23,top+.05,-d*.1,w*.38,.7,w*.38,'#b6c5b3');box(0,.15,d*.32,w*.6,.17,.45,STONE);box(0,.31,d*.32,w*.54,.025,.38,'#7cb4b7');a.tags.add('bathing_pools')}
  if(feature==='greenhouse'){shell(w*.25,.15,d*.26,w*.43,d*.42,.6,1,'#8daaa2');a.tags.add('glasshouse')}
  if(feature==='palace'){for(const side of [-1,1])shell(side*w*.36,.12,-d*.08,w*.25,d*.75,h*1.4,2);a.tags.add('palace_wings')}
  if(feature==='admiralty')for(const side of [-1,1])a.piece('torus',side*w*.32,.9,d*.27,.38,.06,.38,GOLD,Math.PI/2);
  break;
 }
 case 'landmark':{
  if(feature==='beacon'){
   cylinder(0,.12,0,w*.65,h*2.6,PLASTER);for(let i=0;i<3;i++)cylinder(0,.6+i*.72,0,w*.67,.15,'#a75e4c');cylinder(0,h*2.6+.12,0,w*.82,.13,STONE);a.piece('railing',0,h*2.6+.27,w*.35,w*.7,.4,.05,IRON);cylinder(0,h*2.6+.25,0,w*.48,.65,LIGHT);roof(0,h*2.6+.9,0,w*.65,.45,w*.65,accent);a.tags.add('lighthouse_lantern');
  }else if(feature==='observatory'){
   cylinder(0,.12,0,w*.82,h*1.3,PLASTER);a.piece('sphere',0,h*1.3+.12,0,w*.9,.95,w*.9,'#8b9c91');a.piece('cylinder',0,h*1.3+.68,0,.23,w*.67,.23,IRON,Math.PI/3,0,.2);a.tags.add('telescope');
  }else{
   shell(0,.12,0,w*.6,d*.75,h*1.3,2,'#8da8a1');for(const side of [-1,1])shell(side*w*.32,.12,0,w*.3,d*.6,h,1);a.piece('sphere',0,h*2.6+.25,0,w*.48,1.8,d*.56,'#a4c1b8');for(const side of [-1,1])cylinder(side*w*.4,.12,d*.3,.45,4,PLASTER);a.tags.add('glass_exhibition_hall');
  }break;
 }
 case 'garden':{
  const BRONZE='#8c7442',WATER='#7cb4b7',HEDGE='#55803f',PAVING='#8f8b7f',FLAGSTONE='#a9a391',COBBLE='#7f7a6e';
  // A figure with a raised standard on a stepped plinth; a column lifts it above the roofs of a square.
  const monument=(x:number,z:number,s:number,column=0)=>{
   box(x,.12,z,1.5*s,.14,1.5*s,COBBLE);box(x,.26,z,1.14*s,.14,1.14*s,FLAGSTONE);box(x,.4,z,.66*s,.7*s,.66*s,STONE);box(x,.4+.7*s,z,.82*s,.09,.82*s,FLAGSTONE);
   let top=.49+.7*s;if(column){cylinder(x,top,z,.36*s,column,STONE);cylinder(x,top+column,z,.56*s,.1,STONE);top+=column+.1}
   for(const side of [-1,1])cylinder(x+side*.075*s,top,z,.1*s,.32*s,BRONZE);
   cylinder(x,top+.3*s,z,.27*s,.36*s,BRONZE);a.piece('cone',x,top+.2*s,z-.03*s,.36*s,.48*s,.3*s,BRONZE);a.piece('sphere',x,top+.66*s,z,.16*s,.17*s,.16*s,BRONZE);
   beam(x+.1*s,top+.58*s,z,x+.26*s,top+.78*s,z+.05*s,.07*s,BRONZE);post(x+.26*s,top+.02,z+.05*s,1.05*s,.035*s,GOLD);a.piece('sphere',x+.26*s,top+1.07*s,z+.05*s,.09*s,.09*s,.09*s,GOLD);
   a.tags.add('monument');
  };
  // Two tiers of water: a wide basin and a raised bowl fed from a gilded finial.
  const basin=(x:number,z:number,size:number)=>{
   cylinder(x,.12,z,size,.24,FLAGSTONE);cylinder(x,.34,z,size*.86,.035,WATER);cylinder(x,.34,z,size*.17,.5,STONE);cylinder(x,.82,z,size*.46,.09,FLAGSTONE);cylinder(x,.9,z,size*.38,.025,WATER);cylinder(x,.9,z,size*.09,.22,STONE);a.piece('sphere',x,1.1,z,size*.13,size*.13,size*.13,GOLD);
   a.tags.add('tiered_fountain');
  };
  const shrub=(x:number,z:number,size:number)=>{a.piece('sphere',x,.1,z,size,size*.92,size,HEDGE)};
  if(feature==='statue'){monument(0,0,1);break}
  if(feature==='basin'){box(0,.08,0,fw*.94,.06,fd*.94,PAVING);basin(0,0,fw*.8);break}
  if(feature==='hedge'){box(0,.08,0,fw*.9,.07,fd*.9,'#8a7a5c');shrub(0,0,fw*.84);a.tags.add('clipped_hedge');break}
  if(feature==='flowering'){box(0,.08,0,fw*.9,.28,fd*.9,STONE);shrub(0,0,fw*.8);for(const side of [-1,1])for(const z of [-.22,.22])a.piece('sphere',side*.24,.32,z,.24,.17,.24,side<0?'#e5d9a8':'#cb8293');a.tags.add('flowering_bush');break}
  if(feature==='arcade'){box(0,.08,0,fw*.97,.12,fd*.97,FLAGSTONE);basin(0,0,fw*.4);monument(0,0,.7,.5);for(const side of [-1,1]){for(const x of [.14,.4]){post(side*fw*x,.12,-fd*.36,1.9,.18,STONE);shrub(side*fw*x,fd*.3,.5)}beam(side*fw*.14,2,-fd*.36,side*fw*.4,2,-fd*.36,.24,STONE)}post(-.8,.12,-fd*.36,2.8,.2,STONE);post(.8,.12,-fd*.36,2.8,.2,STONE);beam(-.8,2.9,-fd*.36,.8,2.9,-fd*.36,.3,STONE);a.tags.add('arcade_plaza');break}
  if(feature==='square'){
   // Paved in rings around the middle, as a town's meeting place: monument at the head, the great fountain before it.
   box(0,.08,0,fw*.97,.08,fd*.97,PAVING);cylinder(0,.16,0,fw*.86,.025,FLAGSTONE);cylinder(0,.185,0,fw*.6,.02,COBBLE);cylinder(0,.205,0,fw*.34,.02,FLAGSTONE);
   monument(0,-fd*.27,1.05,1.5);basin(0,fd*.1,fw*.33);for(const side of [-1,1])basin(side*fw*.3,-fd*.07,fw*.15);
   for(const side of [-1,1]){
    for(let i=0;i<5;i++)shrub(side*fw*.44,-fd*.36+i*fd*.18,.4);
    // Benches face the fountain and lamps mark the corners of the paving.
    box(side*fw*.24,.16,fd*.4,.8,.08,.26,WOOD);for(const leg of [-1,1])box(side*fw*.24+leg*.32,.1,fd*.4,.07,.08,.22,IRON);
    for(const z of [-fd*.44,fd*.44]){post(side*fw*.3,.14,z,1.15,.05,IRON);a.piece('sphere',side*fw*.3,1.27,z,.16,.16,.16,LIGHT)}
   }
   a.tags.add('town_square');break;
  }
  if(feature==='fountain'){cylinder(0,.12,0,w*.7,.2,STONE);cylinder(0,.32,0,w*.61,.035,'#7cb4b7');cylinder(0,.33,0,.17,.75,STONE);a.piece('sphere',0,1.08,0,.35,.35,.35,GOLD)}
  for(const side of [-1,1])for(const z of [-d*.27,d*.27]){box(side*w*.28,.13,z,w*.22,.18,.4,STONE);for(let i=0;i<4;i++)a.piece('sphere',side*w*.28+(i-1.5)*.1,.31,z,.15,.2,.16,i%2?'#cb8293':'#d6bd6c')}
  const tree=natureObject('oak',1.7);tree.position.set(-w*.28,.14,-d*.2);a.group.add(tree);a.tags.add('landscaped_garden');break;
 }
 case 'utility':{
  cylinder(0,.12,0,w*.55,.55,STONE);cylinder(0,.67,0,w*.43,.02,DARK);for(const side of [-1,1])post(side*w*.31,.13,0,1.5,.12);roof(0,1.63,0,w*.8,.55,d*.55,accent);post(0,.65,0,.8,.025,IRON);keg(0,.5,0,.22,.3);break;
 }
 case 'infrastructure':{
  if(feature==='rail'){for(let i=0;i<5;i++)box(0,.13,-fd*.4+i*fd*.2,fw*.95,.05,.1,WOOD);for(const side of [-1,1])box(side*fw*.25,.18,0,.065,.065,fd,IRON)}
  else if(feature==='wall'){a.piece('wall',0,.12,0,fw*.93,1.25,fd*.63,STONE);for(const x of [-.3,0,.3])box(x,1.37,0,.17,.22,.63,STONE)}
  else{for(let i=0;i<6;i++)box(0,.16,-fd*.42+i*fd*.17,fw,.06,fd*.15,WOOD);for(const side of [-1,1])a.piece('railing',side*fw*.4,.22,0,fd,.35,.06,WOOD,0,Math.PI/2)}break;
 }
 }
 const group=a.finish();if(typeof document!=='undefined'&&['town_hall','palace','parliament','admiralty_exchange','military_academy','barracks','frontier_outpost'].includes(kind)){const banner=animatedFlag(flag,Math.min(3.2,h*1.7+level*.2),true);banner.position.set(-fw*.3,.14,fd*.28);group.add(banner)}
 // The nation's banners fly in pairs beside the monument and at the entrance of its square.
 if(typeof document!=='undefined'&&kind==='town_square')for(const side of [-1,1])for(const z of [-fd*.3,fd*.3]){const banner=animatedFlag(flag,2.7,true);banner.position.set(side*fw*.36,.14,z);group.add(banner)}fitBuilding(group,fw,fd);group.userData={...group.userData,styled:true,visualLevel:tier,structureKind:kind,source:KIT_SOURCE,modular:true,architectureRevision:ARCHITECTURE_VISUAL_REVISION,family:design.family,feature,warmWindowCount:panes,doorHeight:h*.83*(group.userData.fit??1)};return group;
}
export function modularFence(width:number,depth:number){const a=new Assembly();for(const side of [-1,1]){a.piece('fence wood',0,0,side*depth/2,width,.5,.08,WOOD);a.piece('fence wood',side*width/2,0,0,depth,.5,.08,WOOD,0,Math.PI/2)}return a.finish()}
