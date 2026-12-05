// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
// Offline preparation only. Paid generation is never part of a build.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const base='.local-authoring/festival/audio',output='apps/web/public/assets/audio',manifestFile='docs/audio-assets.json';
const manifest=JSON.parse(await readFile(manifestFile,'utf8'));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const run=(command,args)=>execFileSync(command,args,{encoding:'utf8',stdio:['ignore','pipe','pipe']});
await mkdir(output,{recursive:true});
for(const [id,category,loop]of [['festival_music','music',true],['festival_crowd','ambience',true],['children_play','effects',false],['parade_steps','effects',false]]){
 const raw=base+'/'+id+'.raw',job=JSON.parse(await readFile(base+'/'+id+'-job.json','utf8')),duration=Number(JSON.parse(run('ffprobe',['-v','error','-show_entries','format=duration','-of','json',raw])).format.duration),target=output+'/'+id+'.mp3',fade=category==='music'?.15:.5;
 const filter=['highpass=f=65','lowpass=f=9500',`loudnorm=I=${category==='music'?-24:category==='ambience'?-31:-26}:TP=-5:LRA=6`,'alimiter=limit=.68:level=false'].join(',');
 const args=['-hide_banner','-loglevel','error','-y','-i',raw];
 if(loop){args.push('-filter_complex',`[0:a]asplit=3[mid][tail][head];[mid]atrim=start=${fade}:end=${duration-fade},asetpts=PTS-STARTPTS[m];[tail]atrim=start=${duration-fade},asetpts=PTS-STARTPTS[t];[head]atrim=end=${fade},asetpts=PTS-STARTPTS[h];[t][h]acrossfade=d=${fade}:c1=tri:c2=tri[seam];[m][seam]concat=n=2:v=0:a=1,${filter}[out]`,'-map','[out]')}
 else args.push('-af',filter+',afade=t=in:d=0.03,afade=t=out:st='+Math.max(0,duration-.15)+':d=0.15');
 args.push('-ar','44100','-ac',category==='music'?'2':'1','-codec:a','libmp3lame','-b:a',category==='music'?'128k':'80k','-map_metadata','-1',target);run('ffmpeg',args);
 const info=JSON.parse(run('ffprobe',['-v','error','-show_entries','format=duration','-of','json',target])),bytes=await readFile(target);
 // volumedetect writes to stderr, so capture both streams separately.
 const {spawnSync}=await import('node:child_process'),levels=spawnSync('ffmpeg',['-hide_banner','-nostats','-i',target,'-af','volumedetect','-f','null','-'],{encoding:'utf8'}).stderr;
 const peakDb=Number(levels.match(/max_volume: ([-\d.]+) dB/)?.[1]),meanDb=Number(levels.match(/mean_volume: ([-\d.]+) dB/)?.[1]);if(!Number.isFinite(peakDb)||peakDb>-1||!Number.isFinite(meanDb)||meanDb<=-60)throw Error('Audio level check failed: '+id);
 const record={id,category,path:target,provider:'higgsfield',model:job.job_type,taskId:job.id,generationInputSha256:hash(Buffer.from(job.params.prompt)),provenance:'Owner-requested audio generated through Higgsfield '+job.job_type+'; source and job records retained locally. No external soundtrack or cloned voice used.',url:'/assets/audio/'+id+'.mp3',sourceSha256:hash(await readFile(raw)),sha256:hash(bytes),bytes:bytes.length,durationSeconds:Number(Number(info.format.duration).toFixed(3)),loop,peakDb,meanDb,processingRevision:4,processing:'Offline acoustic mastering with limited peaks; looping tracks have a circular tail-to-head crossfade. No electronic synthesis.',consumedCredits:null,rights:'Generated audio; provider job and raw source retained locally. No independent authorship or exclusive copyright determination.'};
 const index=manifest.assets.findIndex(a=>a.id===id);if(index<0)manifest.assets.push(record);else manifest.assets[index]=record;console.log('Prepared',id,record.durationSeconds+'s',peakDb+' dB peak');
}
manifest.revision=Math.max(4,manifest.revision??0);manifest.generatedAt='2026-12-05';await writeFile(manifestFile,JSON.stringify(manifest,null,2)+'\n');
