// Offline remaster of the project's recorded/generated acoustic assets. No oscillators or API calls.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile);
import {createHash} from 'node:crypto';
const file='docs/audio-assets.json',manifest=JSON.parse(readFileSync(file,'utf8')),backup='artifacts/audio-before-polish';mkdirSync(backup,{recursive:true});
for(const asset of manifest.assets){
 if(asset.processingRevision>=3)continue; // Later effects are mastered once by tools/audio-assets.mjs.
 const original=`${backup}/${asset.id}.mp3`;if(!existsSync(original))copyFileSync(asset.path,original);
 const sourceId=asset.id==='select'?'build':asset.id==='research'?'ship_move':asset.id==='diplomacy'?'coins':asset.id;
 const source=`${backup}/${sourceId}.mp3`;if(!existsSync(source))copyFileSync(`apps/web/public/assets/audio/${sourceId}.mp3`,source);
 const short={select:.22,error:.42,research:.9,diplomacy:.8}[asset.id],category=asset.category;
 const filters=['highpass=f=75',`lowpass=f=${category==='music'?8500:category==='ambience'?7200:asset.id==='error'?1400:6200}`];
 if(short)filters.push(`atrim=0:${short}`,'asetpts=PTS-STARTPTS');
 if(category==='music')filters.push('bass=g=1.3:f=170:w=.6','treble=g=-1.4:f=5500:w=.6');
 if(category==='effects')filters.push('acompressor=threshold=.12:ratio=2.4:attack=9:release=140');
 const level=category==='music'?-25:category==='ambience'?-29:asset.id==='select'?-30:asset.id==='error'?-28:-23;
 filters.push(`loudnorm=I=${level}:TP=-5:LRA=6`,'alimiter=limit=.65:level=false');
 if(short)filters.push('afade=t=in:d=0.012',`afade=t=out:st=${short-.08}:d=0.08`);
 await run('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',source,'-af',filters.join(','),'-ar','44100','-ac',category==='music'?'2':'1','-codec:a','libmp3lame','-b:a',category==='music'?'128k':'80k','-map_metadata','-1',asset.path]);
 const duration=Number(JSON.parse((await run('ffprobe',['-v','error','-show_entries','format=duration','-of','json',asset.path],{encoding:'utf8'})).stdout).format.duration);
 const probe=await run('ffmpeg',['-hide_banner','-nostats','-i',asset.path,'-af','volumedetect','-f','null','-'],{encoding:'utf8'});
 asset.peakDb=Number(probe.stderr.match(/max_volume: ([-\d.]+) dB/)?.[1]);asset.meanDb=Number(probe.stderr.match(/mean_volume: ([-\d.]+) dB/)?.[1]);if(!Number.isFinite(asset.peakDb)||asset.peakDb>-1||!Number.isFinite(asset.meanDb)||asset.meanDb<=-60)throw new Error('Audio level check failed: '+asset.id);asset.sha256=createHash('sha256').update(readFileSync(asset.path)).digest('hex');asset.bytes=readFileSync(asset.path).length;asset.durationSeconds=Number(duration.toFixed(3));
 asset.processingRevision=2;asset.processing='Offline acoustic remaster: softened high frequencies, warm music EQ, controlled dynamics and peaks. Interface cues use short organic wood, sailcloth and coin stems, without electronic chimes.';
 if(sourceId!==asset.id)asset.remasterSource={id:sourceId,sha256:createHash('sha256').update(readFileSync(source)).digest('hex')};
 console.log('Remastered '+asset.id);
}
manifest.revision=Math.max(2,manifest.revision??0);manifest.verification='All remastered files decoded with FFmpeg and measured with FFprobe. Browser listening acceptance remains pending.';writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');
