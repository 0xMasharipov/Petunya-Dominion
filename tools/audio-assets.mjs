// Explicit authoring tool. Never imported by the app or invoked by a production build.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const plan=JSON.parse(readFileSync(resolve(root,'docs/audio-plan.json'),'utf8'));
const rawDirectory=resolve(root,'artifacts/audio-generation'),publicDirectory=resolve(root,'apps/web/public/assets/audio');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const probe=path=>Number(JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','json',path],{encoding:'utf8',stdio:['ignore','pipe','pipe']})).format.duration);
const request=asset=>asset.provider==='elevenlabs'?{text:asset.prompt,model_id:asset.model,duration_seconds:asset.seconds,loop:asset.loop,prompt_influence:.65}:{input:asset.prompt,model:asset.model,response_format:'mp3',seed:412,...(asset.category==='music'?{seconds:asset.seconds,steps:40,negative_prompt:'vocals, speech, clipping, abrupt ending, harsh noise'}:{duration:asset.seconds,loop:asset.loop})};
mkdirSync(rawDirectory,{recursive:true});mkdirSync(publicDirectory,{recursive:true});
if(!process.argv.includes('--generate')&&!process.argv.includes('--export')){
  console.log('Use --generate to make missing assets (billable), or --export to process existing originals only. Requires FFmpeg/FFprobe.');process.exit(0);
}
if(process.argv.includes('--generate')){
  const variables={...process.env};
  const envFile=resolve(root,'env.local');if(existsSync(envFile))for(const line of readFileSync(envFile,'utf8').split(/\r?\n/)){const match=line.match(/^\s*(?:export\s+)?([\w]+)\s*=\s*(.*?)\s*$/);if(match&&!variables[match[1]])variables[match[1]]=match[2].replace(/^(['"])(.*)\1$/,'$2');}
  const keys={elevenlabs:variables.ELEVENLABS_API_KEY??variables.elevenlabs_api,pollinations:variables.POLLINATIONS_API_KEY};
  const models=await fetch('https://gen.pollinations.ai/audio/models').then(response=>{if(!response.ok)throw new Error('Could not check live model prices');return response.json();});
  const estimated=plan.assets.filter(a=>a.provider==='pollinations').reduce((sum,asset)=>{const model=models.find(model=>model.name===asset.model);if(!model)throw new Error('Planned model is unavailable');const price=model.pricing;const cost=price.completionAudioSeconds?Number(price.completionAudioSeconds)*asset.seconds:model.flat_rate?Number(price.completionAudioTokens):NaN;if(!Number.isFinite(cost))throw new Error('Model pricing needs review');return sum+cost;},0);
  if(estimated>.2||plan.assets.filter(a=>a.provider==='elevenlabs').reduce((sum,a)=>sum+a.seconds,0)>40)throw new Error('Generation plan exceeds the bounded authoring budget; review it before generating.');
  console.log(`Full-plan estimate: ${estimated.toFixed(4)} Pollen; at most 40 specified ElevenLabs seconds. Existing valid originals are reused.`);
  for(const asset of plan.assets){
    const raw=resolve(rawDirectory,asset.id+'.raw'),bodyPath=resolve(rawDirectory,asset.id+'.request.json'),body=request(asset);
    if(existsSync(raw)&&existsSync(bodyPath)){
      if(JSON.stringify(JSON.parse(readFileSync(bodyPath,'utf8')))!==JSON.stringify(body))throw new Error(`${asset.id}: existing request differs; retain the old asset and use a new id for a revision.`);
      try{if(probe(raw)>0){console.log('Reused '+asset.id);continue;}}catch{/* A prior error response is not an audio asset. */}
    }
    if(!keys[asset.provider])throw new Error(`Missing ${asset.provider} key in the environment or ignored env.local`);
    const url=asset.provider==='elevenlabs'?'https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128':'https://gen.pollinations.ai/v1/audio/speech';
    const headers={'content-type':'application/json',...(asset.provider==='elevenlabs'?{'xi-api-key':keys.elevenlabs}:{authorization:`Bearer ${keys.pollinations}`})};
    const response=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(240_000)});
    if(!response.ok)throw new Error(`${asset.provider} returned HTTP ${response.status} for ${asset.id}; stopped without automatic retries.`);
    writeFileSync(raw,Buffer.from(await response.arrayBuffer()));writeFileSync(bodyPath,JSON.stringify(body));
    writeFileSync(resolve(rawDirectory,asset.id+'.headers'),`content-type: ${response.headers.get('content-type')??''}\ncharacter-cost: ${response.headers.get('character-cost')??''}\n`);
    if(!(probe(raw)>0))throw new Error('Provider returned invalid audio');console.log('Generated '+asset.id);
  }
}
const assets=[];
for(const asset of plan.assets){
  const raw=resolve(rawDirectory,asset.id+'.raw'),path=`apps/web/public/assets/audio/${asset.id}.mp3`,target=resolve(root,path),duration=probe(raw),level=asset.category==='music'?-25:asset.category==='ambience'?-29:-20;
  const dynamics=`loudnorm=I=${level}:TP=-4.5:LRA=6,alimiter=limit=0.7:level=false`,args=['-hide_banner','-loglevel','error','-y','-i',raw];
  if(asset.loop&&asset.category!=='effects'){
    const cross=.6,end=duration-cross;
    args.push('-filter_complex',`[0:a]asplit=3[a][b][c];[a]atrim=start=${cross}:end=${end},asetpts=PTS-STARTPTS[body];[b]atrim=start=${end},asetpts=PTS-STARTPTS[tail];[c]atrim=end=${cross},asetpts=PTS-STARTPTS[head];[tail][head]acrossfade=d=${cross}:c1=tri:c2=tri[seam];[body][seam]concat=n=2:v=0:a=1,${dynamics}[out]`,'-map','[out]');
  }else args.push('-af',`${dynamics},afade=t=in:d=0.008,afade=t=out:st=${Math.max(0,duration-.04)}:d=0.04`);
  args.push('-ar','44100','-ac',asset.category==='music'?'2':'1','-codec:a','libmp3lame','-b:a',asset.category==='music'?'128k':'80k','-map_metadata','-1',target);
  execFileSync('ffmpeg',args,{stdio:['ignore','ignore','pipe']});
  const measured=spawnSync('ffmpeg',['-hide_banner','-nostats','-i',target,'-af','volumedetect','-f','null','-'],{encoding:'utf8'});
  const peakDb=Number(measured.stderr.match(/max_volume: ([-\d.]+) dB/)?.[1]),meanDb=Number(measured.stderr.match(/mean_volume: ([-\d.]+) dB/)?.[1]);
  if(measured.status!==0||!Number.isFinite(peakDb)||!Number.isFinite(meanDb)||peakDb>-1||meanDb<=-60)throw new Error(`${asset.id}: exported level check failed`);
  const credits=readFileSync(resolve(rawDirectory,asset.id+'.headers'),'utf8').match(/character-cost:\s*(\d+)/i);
  assets.push({...asset,path,url:`/assets/audio/${asset.id}.mp3`,durationSeconds:Number(probe(target).toFixed(3)),peakDb,meanDb,bytes:readFileSync(target).length,sha256:hash(readFileSync(target)),originalSha256:hash(readFileSync(raw)),originalPath:`artifacts/audio-generation/${asset.id}.raw`,billedCredits:credits?Number(credits[1]):null,processing:'44.1kHz MP3; normalized loudness and controlled peak; ambience/music have a 0.6s circular crossfade, effects have short edge fades.',provenance:`Original audio generated from the recorded prompt via ${asset.provider}. No external soundtrack or cloned voice used.`});
}
writeFileSync(resolve(root,'docs/audio-assets.json'),JSON.stringify({revision:plan.revision,generatedAt:new Date().toISOString().slice(0,10),assets,verification:'Files decoded and measured with FFmpeg; browser listening acceptance remains pending.'},null,2)+'\n');
console.log(`Exported ${assets.length} audio assets, ${assets.reduce((sum,a)=>sum+a.bytes,0)} bytes.`);
