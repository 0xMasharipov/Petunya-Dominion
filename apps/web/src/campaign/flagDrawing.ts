import {FLAG_ARTWORK,resolveHeraldry,type Heraldry} from '../../../../packages/content/src/heraldry.ts';
type Emblem=Heraldry['emblem'];
const images=new Map<Emblem,HTMLImageElement>(),pending=new Map<Emblem,Promise<HTMLImageElement|null>>();
export function loadFlagArtwork(emblem:Emblem){
 const src=FLAG_ARTWORK[emblem as keyof typeof FLAG_ARTWORK];if(!src||typeof Image==='undefined')return Promise.resolve(null);const cached=images.get(emblem);if(cached)return Promise.resolve(cached);let promise=pending.get(emblem);
 if(!promise){promise=new Promise<HTMLImageElement|null>(resolve=>{const img=new Image();img.onload=()=>{images.set(emblem,img);resolve(img)};img.onerror=()=>{pending.delete(emblem);resolve(null)};img.src=src});pending.set(emblem,promise)}return promise;
}
export function flagDimensions(shape:Heraldry['shape'],width=320){return {width,height:Math.round(width*(shape==='square'?1:shape==='gonfalon'?1.25:.625))}}
function outline(c:CanvasRenderingContext2D,shape:Heraldry['shape']){
 c.beginPath();if(shape==='rounded'){c.roundRect(0,0,320,200,18);return}c.moveTo(0,0);c.lineTo(320,shape==='pennant'?100:0);
 if(shape==='pennant'){c.lineTo(0,200)}else if(shape==='swallowtail'||shape==='guidon'){c.lineTo(320,shape==='guidon'?55:0);c.lineTo(shape==='guidon'?255:260,100);c.lineTo(320,shape==='guidon'?145:200);c.lineTo(0,200)}
 else if(shape==='pointed'){c.lineTo(320,155);c.lineTo(160,200);c.lineTo(0,155)}
 else if(shape==='gonfalon'){c.lineTo(320,180);c.lineTo(270,180);c.lineTo(270,200);c.lineTo(210,200);c.lineTo(210,180);c.lineTo(110,180);c.lineTo(110,200);c.lineTo(50,200);c.lineTo(50,180);c.lineTo(0,180)}
 else{c.lineTo(320,200);c.lineTo(0,200)}c.closePath();
}
function polygon(c:CanvasRenderingContext2D,points:number[][]){c.beginPath();for(const [i,p]of points.entries())i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]);c.closePath();c.fill()}
function star(c:CanvasRenderingContext2D,points:number,outer:number,inner:number){const list:number[][]=[];for(let i=0;i<points*2;i++){const a=i*Math.PI/points-Math.PI/2,r=i%2?inner:outer;list.push([Math.cos(a)*r,Math.sin(a)*r])}polygon(c,list)}
function vectorEmblem(c:CanvasRenderingContext2D,emblem:Emblem,accent:string,secondary:string){
 c.fillStyle=c.strokeStyle=accent;c.lineWidth=5;c.lineJoin='round';c.lineCap='round';
 if(emblem==='compass')star(c,8,38,10);
 if(emblem==='star')star(c,5,36,15);
 if(emblem==='sun'){c.beginPath();c.arc(0,0,19,0,7);c.fill();for(let i=0;i<12;i++){const a=i*Math.PI/6;c.beginPath();c.moveTo(Math.cos(a)*27,Math.sin(a)*27);c.lineTo(Math.cos(a)*37,Math.sin(a)*37);c.stroke()}}
 if(emblem==='flower'){for(let i=0;i<6;i++){const a=i*Math.PI/3;c.beginPath();c.ellipse(Math.cos(a)*17,Math.sin(a)*17,15,12,a,0,7);c.fill()}c.fillStyle=secondary;c.beginPath();c.arc(0,0,8,0,7);c.fill()}
 if(emblem==='crown'){polygon(c,[[-33,-20],[-26,23],[26,23],[33,-20],[14,-4],[0,-30],[-14,-4]]);c.fillRect(-26,29,52,6)}
 if(emblem==='anchor'){c.beginPath();c.arc(0,-25,7,0,7);c.moveTo(0,-17);c.lineTo(0,30);c.moveTo(-19,-7);c.lineTo(19,-7);c.moveTo(-29,4);c.bezierCurveTo(-25,37,25,37,29,4);c.stroke();for(const side of [-1,1])polygon(c,[[side*29,2],[side*18,12],[side*35,15]])}
 if(emblem==='crescent'){c.beginPath();c.arc(0,0,34,.42*Math.PI,1.58*Math.PI);c.bezierCurveTo(9,-31,4,-19,4,0);c.bezierCurveTo(4,19,9,31,10,32);c.closePath();c.fill();c.save();c.translate(29,-6);star(c,5,12,5);c.restore()}
 if(emblem==='tower'){polygon(c,[[-26,33],[-22,-19],[-30,-19],[-30,-34],[-18,-34],[-18,-24],[-7,-24],[-7,-36],[7,-36],[7,-24],[18,-24],[18,-34],[30,-34],[30,-19],[22,-19],[26,33]]);c.fillStyle=secondary;c.fillRect(-7,12,14,21);c.fillRect(-6,-13,12,12)}
 if(emblem==='laurel'){for(const side of [-1,1]){c.beginPath();c.moveTo(side*4,35);c.bezierCurveTo(side*41,12,side*37,-14,side*19,-32);c.stroke();for(let i=0;i<7;i++){const y=25-i*8,x=side*(13+Math.sin(i/6*Math.PI)*16);c.beginPath();c.ellipse(x,y,6,11,side*.65,0,7);c.fill()}}}
 if(emblem==='crossed_swords'){for(const side of [-1,1]){c.save();c.rotate(side*.62);polygon(c,[[-4,24],[-4,-27],[0,-39],[4,-27],[4,24]]);c.fillRect(-14,18,28,5);c.fillRect(-3,24,6,15);c.restore()}}
 if(emblem==='cog'){star(c,12,37,30);c.fillStyle=secondary;c.beginPath();c.arc(0,0,15,0,7);c.fill()}
 if(emblem==='wheat'){for(const side of [-1,1]){c.beginPath();c.moveTo(0,37);c.lineTo(side*11,-32);c.stroke();for(let i=0;i<5;i++){c.beginPath();c.ellipse(side*(5+i*2),17-i*10,5,10,side*.55,0,7);c.fill()}}}
 if(emblem==='mountains'){polygon(c,[[-42,30],[-14,-29],[9,9],[21,-16],[44,30]]);c.fillStyle=secondary;polygon(c,[[-14,-29],[-24,-8],[-14,-13],[-5,-7]])}
 if(emblem==='fleur_de_lis'){c.beginPath();c.moveTo(0,37);c.bezierCurveTo(-9,16,-10,7,-8,-3);c.bezierCurveTo(-37,-29,-46,16,-17,17);c.bezierCurveTo(-37,34,-52,-10,-29,-17);c.bezierCurveTo(-12,-23,-9,-7,-7,0);c.bezierCurveTo(-16,-19,-8,-33,0,-41);c.bezierCurveTo(8,-33,16,-19,7,0);c.bezierCurveTo(9,-7,12,-23,29,-17);c.bezierCurveTo(52,-10,37,34,17,17);c.bezierCurveTo(46,16,37,-29,8,-3);c.bezierCurveTo(10,7,9,16,0,37);c.fill();c.fillRect(-18,12,36,6)}
 if(emblem==='trident'){c.beginPath();c.moveTo(0,37);c.lineTo(0,-34);c.moveTo(-23,-29);c.lineTo(-23,-4);c.quadraticCurveTo(0,14,23,-4);c.lineTo(23,-29);c.stroke();for(const x of [-23,0,23])polygon(c,[[x,-40],[x-7,-25],[x+7,-25]])}
 // Offline silhouettes keep a generated charge identifiable before its image has loaded.
 if(emblem==='imperial_eagle'){polygon(c,[[0,-35],[10,-17],[39,-34],[33,3],[15,17],[7,35],[0,26],[-7,35],[-15,17],[-33,3],[-39,-34],[-10,-17]]);c.fillStyle=secondary;c.fillRect(-3,-14,6,27)}
 if(emblem==='rampant_lion'){polygon(c,[[-19,34],[-7,6],[-13,-12],[-6,-29],[9,-35],[20,-24],[9,-15],[14,-2],[31,-12],[35,-3],[18,13],[5,12],[5,32]]);c.beginPath();c.moveTo(-8,14);c.bezierCurveTo(-39,-4,-36,-30,-19,-27);c.stroke()}
 if(emblem==='white_stag'){c.fillRect(-25,-2,44,18);c.fillRect(-25,10,7,25);c.fillRect(9,10,7,25);polygon(c,[[12,0],[18,-24],[30,-28],[33,-17],[22,7]]);for(const side of [-1,1]){c.beginPath();c.moveTo(22,-24);c.lineTo(22+side*10,-39);c.moveTo(22+side*6,-33);c.lineTo(22+side*16,-34);c.stroke()}}
 if(emblem==='royal_caravel'){polygon(c,[[-40,15],[40,15],[28,32],[-27,32]]);for(const x of [-21,0,21]){c.fillRect(x,-35,3,48);polygon(c,[[x+5,-31],[x+21,-17],[x+5,2]])}}
}
function field(c:CanvasRenderingContext2D,flag:ReturnType<typeof resolveHeraldry>){
 const {pattern,primary,secondary,tertiary}=flag;c.fillStyle=primary;c.fillRect(0,0,320,200);c.fillStyle=secondary;
 switch(pattern){
 case 'vertical':c.fillRect(320/3,0,320/3,200);c.fillStyle=tertiary;c.fillRect(640/3,0,320/3,200);break;
 case 'horizontal':c.fillRect(0,200/3,320,200/3);c.fillStyle=tertiary;c.fillRect(0,400/3,320,200/3);break;
 case 'bicolor_vertical':c.fillRect(160,0,160,200);break;
 case 'bicolor_horizontal':c.fillRect(0,100,320,100);break;
 case 'cross':c.fillRect(83,0,40,200);c.fillRect(0,80,320,40);break;
 case 'diagonal':polygon(c,[[0,0],[320,200],[0,200]]);break;
 case 'quartered':c.fillRect(0,0,160,100);c.fillRect(160,100,160,100);break;
 case 'saltire':for(const points of [[[0,0],[30,0],[320,180],[320,200],[290,200],[0,20]],[[320,0],[290,0],[0,180],[0,200],[30,200],[320,20]]])polygon(c,points);break;
 case 'chevron':polygon(c,[[0,30],[160,115],[320,30],[320,85],[160,170],[0,85]]);break;
 case 'bend':polygon(c,[[0,0],[66,0],[320,158],[320,200],[254,200],[0,42]]);break;
 case 'stripes':for(let i=1;i<7;i+=2)c.fillRect(0,i*200/7,320,200/7);break;
 case 'vertical_stripes':for(let i=1;i<7;i+=2)c.fillRect(i*320/7,0,320/7,200);break;
 case 'canton':c.fillRect(0,0,140,105);c.fillStyle=tertiary;c.fillRect(0,160,320,40);break;
 case 'diamond':polygon(c,[[160,8],[305,100],[160,192],[15,100]]);break;
 case 'lozenges':for(let y=-1;y<5;y++)for(let x=-1;x<6;x++)polygon(c,[[x*64+32,y*50],[x*64+64,y*50+25],[x*64+32,y*50+50],[x*64,y*50+25]]);break;
 case 'gyronny':case 'sunburst':for(let i=0;i<16;i++){if(pattern==='gyronny'&&i%2===0)continue;c.fillStyle=i%2?secondary:tertiary;const a=i*Math.PI/8,b=(i+1)*Math.PI/8;polygon(c,[[160,100],[160+Math.cos(a)*400,100+Math.sin(a)*400],[160+Math.cos(b)*400,100+Math.sin(b)*400]])}break;
 case 'checker':for(let y=0;y<5;y++)for(let x=0;x<8;x++)if((x+y)%2)c.fillRect(x*40,y*40,40,40);break;
 case 'waves':for(let row=0;row<5;row++){c.beginPath();c.moveTo(0,row*40+13);for(let x=0;x<=320;x+=8)c.lineTo(x,row*40+13+Math.sin(x/29)*8);for(let x=320;x>=0;x-=8)c.lineTo(x,row*40+30+Math.sin(x/29)*8);c.closePath();c.fill()}break;
 case 'pall':polygon(c,[[0,0],[35,0],[160,76],[285,0],[320,0],[320,25],[181,112],[181,200],[139,200],[139,112],[0,25]]);break;
 case 'triangles':polygon(c,[[0,0],[160,100],[0,200]]);c.fillStyle=tertiary;polygon(c,[[320,0],[160,100],[320,200]]);break;
 }
}
export function drawFlag(canvas:HTMLCanvasElement,design:Heraldry,width=320){
 const flag=resolveHeraldry(design),size=flagDimensions(flag.shape,width);canvas.width=size.width;canvas.height=size.height;const c=canvas.getContext('2d');if(!c)return;const sx=size.width/320,sy=size.height/200;c.scale(sx,sy);c.save();outline(c,flag.shape);c.clip();field(c,flag);
 // Fine, deterministic woven grain reads as cloth without changing the design's colours.
 c.fillStyle='rgba(255,250,225,.035)';for(let y=1;y<200;y+=3)c.fillRect(0,y,320,.35);
 if(flag.border!=='none'){
  c.save();c.translate(6,6);c.scale(308/320,188/200);outline(c,flag.shape);c.strokeStyle=flag.accent;c.lineWidth=flag.border==='double'?3:flag.border==='rope'?5:4;if(flag.border==='rope')c.setLineDash([8,4]);c.stroke();c.restore();
  if(flag.border==='double'){c.save();c.translate(13,13);c.scale(294/320,174/200);outline(c,flag.shape);c.strokeStyle=flag.accent;c.lineWidth=1.8;c.stroke();c.restore()}
  if(flag.border==='laurel'){c.fillStyle=flag.accent;for(const side of [15,305])for(let i=0;i<10;i++){c.beginPath();c.ellipse(side,20+i*16,3.3,6,side<160?-.55:.55,0,7);c.fill()}}
 }
 if(flag.emblem!=='none'){
  const x=flag.placement==='hoist'?87:flag.placement==='canton'?68:flag.placement==='fly'?236:160,y=flag.placement==='canton'?49:flag.shape==='gonfalon'?88:100;
  const limit=Math.min(46*flag.emblemScale/100,x-12,308-x,(y-9)*sy/sx,(191-y)*sy/sx,flag.shape==='pennant'?Math.max(12,100*(1-x/320)-8)*sy/sx:1000),scale=limit/46;
  c.save();c.translate(x,y);c.scale(scale*(flag.mirrored?-1:1),scale*sx/sy);c.rotate(flag.emblemRotation*Math.PI/180);
  if(flag.badge!=='none'){c.fillStyle=flag.primary;c.strokeStyle=flag.accent;c.lineWidth=2;
   if(flag.badge==='roundel'){c.beginPath();c.arc(0,0,49,0,7);c.fill();c.stroke()}
   else{c.beginPath();c.moveTo(-43,-46);c.lineTo(43,-46);c.lineTo(39,15);c.quadraticCurveTo(28,43,0,53);c.quadraticCurveTo(-28,43,-39,15);c.closePath();c.fill();c.stroke()}
  }
  const image=images.get(flag.emblem);
  if(image){const iw=image.naturalWidth,ih=image.naturalHeight,fit=88/Math.max(iw,ih),w=iw*fit,h=ih*fit;
   if(flag.finish==='metallic')c.drawImage(image,-w/2,-h/2,w,h);
   else{const tint=document.createElement('canvas');tint.width=iw;tint.height=ih;const ctx=tint.getContext('2d')!;ctx.drawImage(image,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle=flag.accent;ctx.fillRect(0,0,iw,ih);c.drawImage(tint,-w/2,-h/2,w,h)}
  }else vectorEmblem(c,flag.emblem,flag.accent,flag.badge==='none'?flag.primary:flag.secondary);
  c.restore();
 }
 c.restore();
}
