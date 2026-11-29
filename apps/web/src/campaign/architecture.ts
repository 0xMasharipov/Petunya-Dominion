import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {BUILDINGS} from '../../../../packages/content/src/index.ts';
import type {Heraldry} from '../../../../packages/content/src/heraldry.ts';
import type {BuildingState} from '../../../../packages/simulation/src/types.ts';
import {animatedFlag} from './heraldry.ts';
export const ARCHITECTURE_REVISION='hearth-art-r4';
/** Merge owned static details by material; waving banners keep their own draw path. */
function finish(g:THREE.Group){
 g.updateMatrixWorld(true);const canonical=new Map<string,THREE.Material>(),redundant=new Set<THREE.Material>(),bins=new Map<THREE.Material,THREE.BufferGeometry[]>(),remove:THREE.Mesh[]=[],owned=new Set<THREE.BufferGeometry>();
 const walk=(node:THREE.Object3D)=>{if(node.userData.dynamicFlag)return;if(node instanceof THREE.Mesh&&!Array.isArray(node.material)){const geo=node.geometry.index?node.geometry.toNonIndexed():node.geometry.clone();geo.applyMatrix4(node.matrixWorld);const m=node.material as THREE.MeshStandardMaterial,key=[m.color.getHexString(),m.emissive.getHexString(),m.emissiveIntensity,m.roughness,m.metalness].join(':'),material=canonical.get(key)??m;canonical.set(key,material);if(material!==m)redundant.add(m);const list=bins.get(material)??[];list.push(geo);bins.set(material,list);remove.push(node);owned.add(node.geometry)}else for(const child of node.children)walk(child)};walk(g);
 for(const mesh of remove)mesh.removeFromParent();for(const geo of owned)geo.dispose();for(const material of redundant)material.dispose();
 for(const [material,geos]of bins){const merged=mergeGeometries(geos,false);for(const geo of geos)geo.dispose();if(merged){const mesh=new THREE.Mesh(merged,material);mesh.castShadow=mesh.receiveShadow=true;g.add(mesh)}}
 g.userData.architectureRevision=ARCHITECTURE_REVISION;return g;
}
function workshop(){
 const g=new THREE.Group(),materials=new Map<string,THREE.MeshStandardMaterial>(),cube=new THREE.BoxGeometry(1,1,1);
 const mat=(color:string)=>{let m=materials.get(color);if(!m){m=new THREE.MeshStandardMaterial({color,roughness:.87,flatShading:true,...(color==='#ffc977'?{emissive:'#d97e29',emissiveIntensity:.34,roughness:.35}:{})});materials.set(color,m)}return m};
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,color:string)=>{const m=new THREE.Mesh(cube,mat(color));m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m};
 const roof=(w:number,h:number,d:number,x:number,y:number,z:number,color:string)=>{const geo=new THREE.ConeGeometry(1,h,4),m=new THREE.Mesh(geo,mat(color));m.rotation.y=Math.PI/4;m.scale.set(w/Math.SQRT2,1,d/Math.SQRT2);m.position.set(x,y+h/2,z);g.add(m);return m};
 const gable=(w:number,h:number,d:number,x:number,y:number,z:number,color:string)=>{
  const shape=new THREE.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,h);shape.closePath();const geo=new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,steps:1});geo.translate(x,y,z-d/2);g.add(new THREE.Mesh(geo,mat(color)));
  const slope=Math.hypot(w/2,h),angle=Math.atan2(h,w/2);for(const side of [-1,1]){const panel=box(slope,.055,d+.12,x+side*w/4,y+h/2,z,color);panel.rotation.z=-side*angle;
   for(let row=1;row<=4;row++){const t=row/5,line=box(.035,.045,d+.13,x+side*w*.5*t,y+h*(1-t)+.04,z,'#52745a');line.rotation.z=-side*angle}}
  box(.085,.08,d+.16,x,y+h+.04,z,'#b7b08a');
 };
 const window=(x:number,y:number,z:number,w=.25,h=.34,side=false)=>{const pane=new THREE.Group();const create=(bw:number,bh:number,bd:number,bx:number,by:number,bz:number,color:string)=>{const m=new THREE.Mesh(cube,mat(color));m.scale.set(bw,bh,bd);m.position.set(bx,by,bz);pane.add(m)};
  create(w+.085,h+.08,.055,0,0,0,'#75563d');create(w,h,.065,0,0,.02,'#ffc977');create(.025,h,.03,0,0,.065,'#ead8ae');create(w,.025,.03,0,0,.065,'#ead8ae');create(w+.13,.045,.15,0,-h/2-.035,.025,'#c3ad83');
  for(const sign of [-1,1])create(.07,h,.06,sign*(w/2+.075),0,0,'#53785d');if(side)pane.rotation.y=Math.PI/2;pane.position.set(x,y,z);g.add(pane);g.userData.warmWindowCount=(g.userData.warmWindowCount??0)+1;
 };
 const beam=(ax:number,ay:number,bx:number,by:number,z:number,color:string,width=.045)=>{const length=Math.hypot(bx-ax,by-ay),m=box(length,width,.055,(ax+bx)/2,(ay+by)/2,z,color);m.rotation.z=Math.atan2(by-ay,bx-ax);return m};
 const door=(x:number,y:number,z:number,w:number,h:number)=>{box(w+.12,h+.1,.1,x,y,z,'#75563d');box(w,h,.12,x,y,z+.025,'#b69b7a');for(let i=1;i<5;i++)box(.012,h,.018,x-w/2+i*w/5,y,z+.092,'#74563e');for(const side of [-1,1])box(w*.85,.035,.022,x,y+side*h*.3,z+.105,'#75563d');box(.035,.035,.035,x+w*.3,y,z+.12,'#b7b08a')};
 return {g,box,roof,gable,window,mat,beam,door};
}
export function flowerBed(width=1.2){const {g,box,mat}=workshop();box(width,.14,.55,0,.1,0,'#c4b18b');box(width*.92,.1,.45,0,.2,0,'#536344');const stem=new THREE.CylinderGeometry(.015,.015,.22,4),petals=new THREE.IcosahedronGeometry(.07,0);for(let i=0;i<7;i++){const x=-width*.4+i*width*.13,z=(i%2-.5)*.17,m=new THREE.Mesh(stem,mat('#4c714d'));m.position.set(x,.34,z);g.add(m);for(let j=0;j<5;j++){const a=j*Math.PI*2/5,p=new THREE.Mesh(petals,mat(i%3===0?'#e8c870':i%2?'#cf7794':'#f1c7bf'));p.position.set(x+Math.cos(a)*.07,.45,z+Math.sin(a)*.07);g.add(p)}}return g}
export function civicCenter(flag:Heraldry,level=1,palace=false){
 const {g,box,roof,gable,window,mat}=workshop(),w=palace?8:6,d=6,tiers=Math.max(1,level),stone='#e7d9b9',trim='#b5a583',roofColor=palace?'#a66b4d':flag.primary,h=1.8+tiers*.55;
 box(w*.94,.2,d*.93,0,.1,0,'#c3b695');box(w*.85,.12,d*.8,0,.26,0,'#daceaf');
 box(w*.59,h,d*.4,0,h/2+.32,-1.15,stone);gable(w*.65,.9+tiers*.12,d*.47,0,h+.32,-1.15,roofColor);
 for(const side of [-1,1]){
  if(palace||tiers>1){box(1.25,h*.85,2,side*w*.34,h*.425+.3,-.7,stone);roof(1.5,.9,2.2,side*w*.34,h*.85+.3,-.7,roofColor)}
  for(const z of [.6,2.05]){const bed=flowerBed(w*.23);bed.position.set(side*w*.31,.3,z);g.add(bed)}
 }
 box(w*.62,.18,.6,0,.45,.28,trim);
 for(let i=-2;i<=2;i++){const column=new THREE.Mesh(new THREE.CylinderGeometry(.12,.15,h*.67,8),mat('#f0e4c8'));column.position.set(i*w*.1,h*.335+.5,.25);g.add(column)}
 box(.7,1.4,.06,0,1.06,.08,'#72533b');
 for(const side of [-1,1])for(let floor=0;floor<tiers;floor++)for(let x=0;x<2;x++){window(side*(.65+x*.65),.95+floor*.7,.1,.38,.5)}
 box(.42,.13,.8,0,.35,2.35,'#ac9b76');box(.58,.12,.65,0,.25,2.68,'#bdae8b');
 const banner=animatedFlag(flag,palace?8.6:7.4,true);banner.position.set(0,.3,1.25);g.add(banner);
 if(tiers===3){box(1.05,1,1.05,0,h+1.15,-1.15,stone);roof(1.4,1.3,1.4,0,h+1.65,-1.15,roofColor)}
 g.userData.visualLevel=level;return finish(g);
}
export function residenceModel(level:number,residenceClass:number,flag:Heraldry){
 const {g,box,gable,window,beam,door}=workshop(),tier=Math.min(4,Math.max(1,level,residenceClass+1)),floors=tier===1?1:2,w=1.38+(tier-1)*.12,d=1.32+(tier-1)*.08,h=.92+(floors-1)*.68;
 const stone=tier>2?'#eee0c4':'#dfcfad',timber='#74563e';
 box(w+.18,.15,d+.18,0,.075,0,'#aca28c');box(w,h,d,0,h/2+.15,0,stone);box(w+.1,.09,d+.1,0,h+.15,0,timber);gable(w+.24,.62+tier*.04,d+.18,0,h+.21,0,flag.primary);
 for(const side of [-1,1]){box(.065,h,.065,side*w*.47,h/2+.15,d/2+.025,timber);box(.065,h,.065,side*w*.47,h/2+.15,-d/2-.025,timber);window(side>0?w/2+.025:-w/2-.025,.75,0,.28,.35,true)}
 box(w,.055,.055,0,.34,d/2+.025,timber);if(floors>1)box(w,.075,d+.05,0,1.12,0,timber);
 door(-w*.23,.46,d/2+.03,.34,.62);box(.48,.08,.27,-w*.23,.1,d/2+.12,'#cbb998');
 // Gable framing, stone courses and an oak porch give the smallest home a readable facade.
 const front=d/2+.10,peak=h+.83+tier*.04;
 for(const side of [-1,1]){beam(0,peak,side*(w/2+.1),h+.22,front,timber,.065);beam(side*w*.46,.37,side*w*.18,h+.1,front,timber);box(.06,h,.06,0,h/2+.15,front,timber)}
 box(w+.22,.075,.10,0,h+.2,front,timber);box(.53,.07,.32,-w*.23,.88,d/2+.14,timber);
 for(let row=0;row<2;row++)for(let i=0;i<5;i++)box(w/5-.025,.055,.025,-w*.4+i*w/5,.19+row*.09,d/2+.028,'#aca28c');
 window(w*.23,.73,d/2+.04,.28,.34);
 if(floors>1){for(const side of [-1,1])window(side*w*.25,1.43,d/2+.04,.3,.34);const bed=flowerBed(.75);bed.scale.setScalar(.45);bed.position.set(w*.25,1.16,d/2+.13);g.add(bed)}
 const chimney=box(.19,.58,.23,-w*.27,h+.55,-d*.24,'#b69b7a');box(.25,.075,.29,chimney.position.x,h+.86,chimney.position.z,'#dac6a2');box(.14,.02,.17,chimney.position.x,h+.91,chimney.position.z,'#50443a');
 if(tier>=3){box(.49,.36,.48,w*.17,h+.3,d*.16,stone);gable(.63,.34,.58,w*.17,h+.48,d*.16,flag.primary);window(w*.17,h+.33,d*.16+.25,.21,.23)}
 if(tier===4){box(.52,.88,.72,w*.52,.59,-.15,stone);gable(.68,.42,.86,w*.52,1.03,-.15,flag.primary);window(w*.52,.71,.23,.22,.29)}
 const bed=flowerBed(.6);bed.scale.setScalar(.45);bed.position.set(w*.28,.12,d/2+.18);g.add(bed);
 g.userData.visualLevel=tier;g.userData.doorHeight=.62;return finish(g);
}
/** Distinct civic and storage silhouettes with glazed windows, roof courses and real entrances. */
export function mainStructureModel(kind:string,level:number,flag:Heraldry):THREE.Group|null{
 const types=['marketplace','general_store','warehouse','school','university','hospital','bank','parliament','tavern','barracks','watchtower','trading_harbor','shipyard','customs_house','repair_dock','bakery','apothecary','fire_station','freight_depot'];if(!types.includes(kind)||!BUILDINGS[kind])return null;
 const {g,box,gable,roof,window,mat,beam,door}=workshop(),[w,d]=BUILDINGS[kind as keyof typeof BUILDINGS].size,ww=w*.72,dd=d*.64,h=1.12+level*.23,stone='#dfcfad',timber='#79583e',military=['barracks','watchtower'].includes(kind),publicHall=['bank','parliament','university'].includes(kind),harbor=['trading_harbor','shipyard','customs_house','repair_dock'].includes(kind);
 box(w*.9,.16,d*.88,0,.08,0,'#b2a58a');box(ww,h,dd,0,h/2+.17,0,stone);gable(ww+.27,.68+level*.1,dd+.22,0,h+.18,0,flag.primary);
 for(const side of [-1,1]){box(.09,h,.09,side*ww*.47,h/2+.17,dd/2+.025,timber);window(side*ww*.3,.85,dd/2+.045,.3,.44);window(ww/2+.045,.85,side*dd*.24,.3,.4,true)}
 box(kind==='warehouse'?ww*.4:.45,kind==='warehouse'?1.05:.74,.08,0,kind==='warehouse'?.7:.54,dd/2+.04,timber);box(.68,.1,.35,0,.13,dd/2+.17,'#cfbf9e');
 door(0,.57,dd/2+.055,kind==='warehouse'||harbor?ww*.35:.42,.74);
 for(const side of [-1,1]){beam(side*ww*.47,.35,side*ww*.13,h+.12,dd/2+.075,timber,.065);box(.1,.07,dd,side*ww/2,.46,0,'#bca482')}
 box(ww+.04,.07,.07,0,h+.15,dd/2+.065,timber);
 if(kind==='marketplace'||kind==='general_store'||kind==='tavern'){
  for(let i=0;i<6;i++){const awning=box(ww/6,.055,.8,-ww/2+ww/12+i*ww/6,1.07,dd/2+.4,i%2?'#eadfc3':'#53775a');awning.rotation.x=.14}for(const side of [-1,1])box(.065,.98,.065,side*ww*.48,.58,dd/2+.76,timber);
  box(ww*.9,.4,.35,0,.38,dd/2+.55,'#ac8555');for(const side of [-1,1])box(.3,.18,.25,side*ww*.25,.67,dd/2+.55,side<0?'#c78350':'#90a55f');
 }
 if(kind==='warehouse')for(const side of [-1,1]){box(.4,.38,.45,side*ww*.36,.36,dd/2+.4,'#a47f53');box(.42,.055,.47,side*ww*.36,.5,dd/2+.4,timber)}
 if(kind==='school'||kind==='hospital'){const bed=flowerBed(w*.55);bed.scale.setScalar(.7);bed.position.set(0,.16,dd/2+.5);g.add(bed);box(.55,.4,.55,0,h+.72,0,stone);roof(.75,.48,.75,0,h+.92,0,flag.primary);if(kind==='hospital'){box(.33,.09,.04,0,h+.45,dd/2+.1,'#53785d');box(.09,.33,.04,0,h+.45,dd/2+.1,'#53785d')}}
 if(publicHall){box(ww*.67,.12,.6,0,1.2,dd/2+.35,'#e9dcbc');for(const x of [-ww*.25,ww*.25]){const column=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,1,8),mat('#eee0c4'));column.position.set(x,.67,dd/2+.4);g.add(column)}gable(ww*.72,.45,.6,0,1.28,dd/2+.35,'#c5b899');}
 if(level>1){box(ww*.3,h*.75,dd*.7,-ww*.6,h*.375+.17,-dd*.08,stone);gable(ww*.34,.45,dd*.76,-ww*.6,h*.75+.17,-dd*.08,flag.primary);window(-ww*.6,.8,dd*.27,.24,.32)}
 if(military){const towerH=kind==='watchtower'?h+1.3:h+.4;box(.9,towerH,.9,ww*.3,towerH/2+.17,-dd*.26,'#c6b998');box(1.07,.2,1.07,ww*.3,towerH+.17,-dd*.26,'#b7a787');for(const side of [-1,1])for(const z of [-.4,.4])box(.2,.28,.2,ww*.3+side*.4,towerH+.39,-dd*.26+z,'#d8c9aa');}
 if(harbor){
  for(let i=0;i<12;i++)box(w*.88,.06,d*.24/12,0,.19,dd/2+.13+i*d*.24/12,'#a8865b');
  for(const side of [-1,1]){box(.13,1.3,.13,side*w*.39,.3,d*.38,timber);box(.24,.12,.24,side*w*.39,.97,d*.38,'#d8bf8a')}
  const craneX=-ww*.35;box(.15,2.4,.15,craneX,1.4,dd*.18,timber);box(ww*.5,.12,.14,craneX+ww*.2,2.55,dd*.18,timber);beam(craneX,1.8,craneX+ww*.38,2.55,dd*.18,timber,.08);box(.025,1,.025,craneX+ww*.42,2,dd*.18,'#5a5340');box(.42,.4,.42,craneX+ww*.42,1.3,dd*.18,'#ab8555');
 }
 if(kind==='bakery'||kind==='tavern'){box(.3,1.1,.35,-ww*.3,h+.5,-dd*.22,'#b18465');box(.4,.1,.45,-ww*.3,h+1.06,-dd*.22,'#d6b992');for(let i=0;i<3;i++)box(.23,.12,.13,(i-1)*.28,.37,dd/2+.32,'#d8aa58')}
 if(kind==='fire_station'){box(.65,h+1.2,.65,0,(h+1.2)/2+.17,-dd*.27,stone);roof(.88,.8,.88,0,h+1.37,-dd*.27,flag.primary);window(0,h+.55,-dd*.27+.34,.24,.38);box(.32,.18,.3,0,h+1.03,-dd*.27,'#d1b16c')}
 if(kind==='apothecary'){const herbs=flowerBed(w*.5);herbs.position.set(0,.14,dd/2+.35);g.add(herbs)}
 g.userData.visualLevel=level;g.userData.structureKind=kind;return finish(g);
}
export function buildingDress(model:THREE.Group,b:BuildingState,flag:Heraldry){
 const {g,box,roof}=workshop(),[w,d]=BUILDINGS[b.kind].size,scale=.76+(b.level-1)*.09;
 model.scale.multiplyScalar(scale);model.scale.y*=1+(b.level-1)*.16;g.add(model);
 if(b.level>1&&!['garden','plaza','well','flagpole'].includes(b.kind)){
  const wingW=w*.22,wingD=d*.32,side=w*.32;box(wingW,.9+b.level*.3,wingD,side,.45+b.level*.15,-d*.12,'#cbb998');roof(wingW+.18,.55,wingD+.2,side,.9+b.level*.3,-d*.12,flag.primary);
 }
 if(b.level===3){for(const side of [-1,1])box(.18,2.1,.18,side*w*.35,1.05,-d*.28,'#9d8061')}
 g.userData.visualLevel=b.level;return g;
}
/** Real foundation, lumber piles, scaffolding and staged walls; no flattened finished model. */
export function constructionSite(b:BuildingState,completed:THREE.Group){
 const {g,box}=workshop(),[w,d]=BUILDINGS[b.kind].size,progress=1-b.construction!.remaining/Math.max(1,b.construction!.total),stage=progress<.3?0:progress<.72?1:2;
 box(w*.97,.15,d*.97,0,.08,0,'#91806a');box(w*.8,.12,d*.8,0,.19,0,'#c3b28d');
 for(let i=0;i<4;i++)box(w*.28,.13,.14,-w*.22,.3+i*.14,d*.3,'#b38c5f');
 for(const side of [-1,1])for(const z of [-d*.42,0,d*.42]){box(.09,2.1,.09,side*w*.43,1.05,z,'#8e6945');for(const y of [.55,1.25,1.9])box(.12,.08,d*.87,side*w*.43,y,0,'#b29061')}
 for(const y of [.65,1.4]){box(w*.9,.08,.3,0,y,-d*.43,'#ac8555');box(w*.9,.08,.3,0,y,d*.43,'#ac8555')}
 if(stage===0){completed.visible=false;g.add(completed);for(const side of [-1,1])box(w*.72,.35,.12,0,.42,side*d*.29,'#d7c6a4')}
 else{completed.scale.y*=stage===1?.48:.87;g.add(completed)}
 const ladder=box(.08,2.4,.08,-w*.46,1.1,d*.17,'#d1ab74');ladder.rotation.z=-.18;
 g.userData.constructionStage=stage;return g;
}
