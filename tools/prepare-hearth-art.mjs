import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const [buildings,icons]=process.argv.slice(2);
if(!buildings||!icons)throw new Error('Pass the two generated atlas paths.');
const families=['cottage','townhouse','town-hall','palace','market','warehouse','harbor','farm','lumber','quarry','windmill','bakery','barracks','watchtower','school','hospital'];
const navigation=['build','needs','research','trade','diplomacy','finance','army','events'];
const assets=[],base='apps/web/public/assets/campaign',source='docs/art-source';
await mkdir(source,{recursive:true});
for(const [file,names,folder,rows,size]of [[buildings,families,'construction',4,288],[icons,navigation,'navigation',2,128]]){
 const original=`${source}/hearth-${folder}-atlas-v2.png`;await copyFile(file,original);
 const dimensions=execFileSync('magick',['identify','-format','%w %h',file],{encoding:'utf8'}).trim().split(' ').map(Number);
 await mkdir(`${base}/${folder}`,{recursive:true});
 for(const [i,name]of names.entries()){
  const x=Math.round((i%4)*dimensions[0]/4),y=Math.round(Math.floor(i/4)*dimensions[1]/rows),w=Math.round((i%4+1)*dimensions[0]/4)-x,h=Math.round((Math.floor(i/4)+1)*dimensions[1]/rows)-y;
  const output=`${base}/${folder}/${name}-v2.png`;
  execFileSync('magick',[file,'-crop',`${w}x${h}+${x}+${y}`,'+repage','-resize',`${size}x${size}!`,'-strip',...(folder==='navigation'?['PNG32:'+output]:[output])]);
  const bytes=await readFile(output);assets.push({path:output,source:original,crop:[x,y,w,h],dimensions:[size,size],sha256:createHash('sha256').update(bytes).digest('hex')});
 }
}
await writeFile(`${source}/hearth-assets.json`,JSON.stringify({generator:'built-in image_gen.imagegen',derivation:'Regular atlas cell extraction and resizing with ImageMagick; generated alpha preserved.',assets},null,2)+'\n');
console.log(`Prepared ${assets.length} illustrated building and navigation assets.`);
