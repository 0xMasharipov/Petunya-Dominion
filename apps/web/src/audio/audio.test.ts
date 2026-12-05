import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {GameAudio,MAX_EFFECT_VOICES,COMBAT_LINGER_MS} from './engine.ts';
import {AUDIO_ASSETS,DEFAULT_AUDIO,audioPreferences,commandSound,cueSettings,eventSound,unitSoundClass,UNIT_SOUNDS,type AudioId} from './catalog.ts';
import {CampaignSoundObserver} from './campaign.ts';
import type {PlayerView} from '../../../../packages/simulation/src/types.ts';

class FakeParam {value=1;setTargetAtTime(value:number){this.value=value;}setValueAtTime(value:number){this.value=value;}linearRampToValueAtTime(value:number){this.value=value;}cancelScheduledValues(){}}
class FakeNode {gain=new FakeParam();connect(){}disconnect(){}}
class FakeCompressor extends FakeNode {threshold=new FakeParam();knee=new FakeParam();ratio=new FakeParam();attack=new FakeParam();release=new FakeParam();}
class FakeSource extends FakeNode {loop=false;buffer:unknown;onended:(()=>void)|null=null;started=false;stopped=false;start(){this.started=true;}stop(){this.stopped=true;this.onended?.();}}
class FakeContext {
  state='suspended';currentTime=0;destination=new FakeNode();sources:FakeSource[]=[];gains:FakeNode[]=[];compressor:FakeCompressor|null=null;
  createDynamicsCompressor(){this.compressor=new FakeCompressor();return this.compressor;}
  createGain(){const gain=new FakeNode();this.gains.push(gain);return gain;}
  createBufferSource(){const source=new FakeSource();this.sources.push(source);return source;}
  async resume(){this.state='running';}async suspend(){this.state='suspended';}async close(){this.state='closed';}
  async decodeAudioData(){return {duration:3} as AudioBuffer;}
}
const flush=()=>new Promise<void>(resolve=>setImmediate(resolve));
function fixture(){const context=new FakeContext(),requests:string[]=[];let now=0;const engine=new GameAudio({context:()=>context as unknown as AudioContext,fetch:(async url=>{requests.push(String(url));return new Response(new Uint8Array([1,2,3]));}) as typeof fetch,now:()=>now});return {context,requests,engine,advance:(ms=3000)=>{now+=ms;}};}

test('audio is opt-in and malformed persisted volume settings are clamped',async()=>{
 const {engine,context,requests}=fixture();await engine.unlock();await engine.cue('build');assert.equal(context.state,'suspended');assert.equal(requests.length,0);
 assert.deepEqual(audioPreferences({enabled:'yes',master:Infinity,music:-10,ambience:2,effects:'loud'}),{...DEFAULT_AUDIO,enabled:false,music:0,ambience:1});engine.dispose();
});
test('audio loads lazily, deduplicates loops, rate-limits repeated effects and caps voices',async()=>{
 const {engine,context,requests,advance}=fixture();engine.setPreferences({...DEFAULT_AUDIO,enabled:true});await engine.unlock();await flush();assert.equal(context.sources.filter(s=>s.loop).length,2);assert.equal(context.compressor?.ratio.value,12);
 engine.setScene('menu');await flush();assert.equal(requests.length,2);
 await Promise.all([engine.cue('build'),engine.cue('build')]);assert.equal(context.sources.filter(s=>!s.loop).length,1);
 for(const id of ['coins','research','diplomacy','error','select','victory','ship_move'] as AudioId[]){advance();await engine.cue(id);}
 assert.equal(context.sources.filter(s=>!s.loop&&s.started&&!s.stopped).length,MAX_EFFECT_VOICES);engine.dispose();assert.equal(context.state,'closed');
});
test('muting while assets are loading prevents late audio playback',async()=>{
 const context=new FakeContext(),pending:((response:Response)=>void)[]=[];const engine=new GameAudio({context:()=>context as unknown as AudioContext,fetch:(()=>new Promise<Response>(resolve=>pending.push(resolve))) as typeof fetch});
 engine.setPreferences({...DEFAULT_AUDIO,enabled:true});await engine.unlock();const cue=engine.cue('build');engine.setPreferences({...DEFAULT_AUDIO,enabled:false});for(const resolve of pending)resolve(new Response(new Uint8Array([1])));await cue;await flush();assert.equal(context.sources.length,0);engine.dispose();
});
test('hidden tabs stop all voices and scene changes replace both looping layers',async()=>{
 const {engine,context,requests}=fixture();engine.setPreferences({...DEFAULT_AUDIO,enabled:true});await engine.unlock();await flush();const first=context.sources.slice();engine.setScene('battle');await flush();assert.ok(first.every(source=>source.stopped));assert.ok(requests.includes('/assets/audio/battle_music.mp3'));assert.ok(requests.includes('/assets/audio/village_ambience.mp3'));
 engine.setVisible(false);assert.ok(context.sources.every(source=>source.stopped));assert.equal(context.state,'suspended');const count=requests.length;await engine.cue('cannon');assert.equal(requests.length,count);engine.dispose();
});
test('failed asset decoding does not reject gameplay effects or start a source',async()=>{
 const context=new FakeContext();let errors=0;const engine=new GameAudio({context:()=>context as unknown as AudioContext,fetch:(async()=>new Response('unavailable',{status:404})) as typeof fetch,onError:()=>errors++});engine.setPreferences({...DEFAULT_AUDIO,enabled:true,music:0,ambience:0});await engine.unlock();await assert.doesNotReject(()=>engine.cue('build'));assert.equal(context.sources.length,0);assert.equal(errors,1);engine.dispose();
});
function view(tick:number,time:number,events:{id:string;key:string}[]=[],units:unknown[]=[]){return {id:'sound-test',tick,time,status:'running',winner:null,events,nation:{id:'nation-1'},buildings:[],units,settlements:[]} as unknown as PlayerView;}
test('campaign audio never replays historical or duplicate events after reconnect',()=>{
 const observer=new CampaignSoundObserver(),played:AudioId[]=[];observer.update(view(20,1,[{id:'old',key:'event.research'}]),[],id=>played.push(id));assert.deepEqual([...played],[]);
 const next=view(40,2,[{id:'old',key:'event.research'},{id:'new',key:'event.contract_fulfilled'}]);observer.update(next,[],id=>played.push(id));observer.update(next,[],id=>played.push(id));assert.deepEqual([...played],['contract']);
 observer.update(view(2000,100,[{id:'missed',key:'event.research'}]),[],id=>played.push(id));assert.deepEqual([...played],['contract']);assert.equal(commandSound({type:'build'}),'place');assert.equal(commandSound({type:'pause_vote'}),null);
});
test('every command, event and unit sound names a catalogued effect with sane voicing',()=>{
 for(const type of ['build','road_stroke','upgrade','demolish','repair','found_port','treaty_accept','war','recruit','spy_mission','advance_age','npc_trade'])assert.equal(AUDIO_ASSETS[commandSound({type})!]?.bus,'effects',type);
 assert.deepEqual(new Set(['build','road_stroke','upgrade','demolish','repair'].map(type=>commandSound({type}))).size,5,'each construction action has its own sound');
 for(const key of ['event.age','event.research','event.ship_sunk','event.pirate_attack','event.unrest_rebellion','event.incident_festival','event.objective_completed','event.sabotage'])assert.equal(AUDIO_ASSETS[eventSound(key)!]?.bus,'effects',key);
 assert.equal(eventSound('event.saved'),null);assert.equal(eventSound('event.unknown_future_event'),null);
 assert.equal(unitSoundClass('ironclad',true),'steam');assert.equal(unitSoundClass('frigate',true),'ship');assert.equal(unitSoundClass('dragoons',false),'mounted');assert.equal(unitSoundClass('siege_battery',false),'guns');assert.equal(unitSoundClass('caravan',false),'wagon');assert.equal(unitSoundClass('line_infantry',false),'foot');
 for(const entry of Object.values(UNIT_SOUNDS))for(const id of [entry.select,entry.move,entry.fire])if(id)assert.equal(AUDIO_ASSETS[id].bus,'effects');
 for(const id of Object.keys(AUDIO_ASSETS) as AudioId[]){const cue=cueSettings(id);assert.ok(cue.gain>0&&cue.gain<=1&&cue.cooldown>=100&&cue.vary>=0&&cue.vary<=.1&&cue.duck>=0&&cue.duck<=5,id);}
 for(const id of ['age_advance','victory','defeat','objective','notify','town_bell'] as AudioId[])assert.equal(cueSettings(id).vary,0,`${id} is tuned and must not be detuned`);
});
test('open water, nearby fighting and its aftermath each choose their own ambience',async()=>{
 const {engine,requests,advance}=fixture();engine.setPreferences({...DEFAULT_AUDIO,enabled:true});await engine.unlock();await flush();
 engine.setScene('voyage');await flush();assert.ok(requests.includes('/assets/audio/open_sea_ambience.mp3'));
 engine.setScene('village');await flush();assert.ok(requests.includes('/assets/audio/village_ambience.mp3'));assert.equal(requests.includes('/assets/audio/battle_ambience.mp3'),false);
 engine.combat();await flush();assert.ok(requests.includes('/assets/audio/battle_ambience.mp3'));
 advance(COMBAT_LINGER_MS+1);engine.setScene('voyage');await flush();assert.equal(requests.at(-1),'/assets/audio/open_sea_ambience.mp3','once the guns fall silent the scene ambience returns');engine.dispose();
});
test('stings duck the music and a longer duck is not shortened by a later short one',async()=>{
 const {engine,context,advance}=fixture();engine.setPreferences({...DEFAULT_AUDIO,enabled:true});await engine.unlock();await flush();const music=context.gains[1];
 await engine.cue('age_advance');assert.equal(music.gain.value,DEFAULT_AUDIO.music*.5);advance(500);await engine.cue('place');assert.equal(music.gain.value,DEFAULT_AUDIO.music*.5);engine.dispose();
});
test('combat reports follow the firing company, losses are mourned and embarking is silent',()=>{
 const observer=new CampaignSoundObserver(),played:AudioId[]=[];let fights=0;const emit=(id:AudioId)=>played.push(id),combat=()=>fights++;
 const unit=(id:string,nationId:string,kind:string,health:number,x:number)=>({id,nationId,kind,health,x,y:0,orders:[]});
 observer.update(view(10,1,[],[unit('mine','nation-1','line_infantry',100,0),unit('guns','nation-2','field_guns',100,20),unit('healthy','nation-1','militia',100,5)]),[],emit,combat);
 observer.update(view(20,2,[],[unit('mine','nation-1','line_infantry',40,0),unit('guns','nation-2','field_guns',100,20),unit('healthy','nation-1','militia',100,5)]),[],emit,combat);
 assert.deepEqual([...played],['artillery']);assert.equal(fights,1);
 observer.update(view(30,3,[],[unit('guns','nation-2','field_guns',100,20)]),[],emit,combat);assert.deepEqual([...played],['artillery','unit_lost'],'the wounded company fell; the healthy one only left the map');
 const finished={...view(40,4),status:'finished',winner:'nation-2'} as unknown as PlayerView;observer.update(finished,[],emit,combat);assert.equal(played.at(-1),'defeat');
});
test('all generated audio assets match their catalog, provenance and file hashes',async()=>{
 const manifest=JSON.parse(await readFile(new URL('../../../../docs/audio-assets.json',import.meta.url),'utf8'));
 assert.deepEqual(manifest.assets.map((a:{id:string})=>a.id).sort(),Object.keys(AUDIO_ASSETS).sort());
 const providers=new Set<string>();for(const asset of manifest.assets){const bytes=await readFile(new URL('../../../../'+asset.path,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256);assert.ok(asset.durationSeconds>.1&&asset.durationSeconds<90);assert.ok(asset.peakDb<=-1&&asset.meanDb>-60);assert.ok(asset.provenance);assert.equal('prompt' in asset,false,'Published audio metadata must not contain generation prompts');assert.ok(bytes.length>1000&&bytes.length<1_500_000);providers.add(asset.provider);}assert.deepEqual([...providers].sort(),['elevenlabs','higgsfield','pollinations']);
});

test('festival music and crowd fade out when paused, resume, and leave when the celebration ends',async()=>{
 const {engine,context,requests}=fixture();engine.setPreferences({...DEFAULT_AUDIO,enabled:true});engine.setScene('festival');await engine.unlock();await flush();assert.ok(requests.includes('/assets/audio/festival_music.mp3'));assert.ok(requests.includes('/assets/audio/festival_crowd.mp3'));
 const festival=context.sources.slice();engine.setScene('festival',true);await flush();assert.ok(festival.every(s=>s.stopped));const paused=context.sources.length;await flush();assert.equal(context.sources.length,paused);
 engine.setScene('festival',false);await flush();assert.ok(context.sources.length>paused);engine.setScene('village');await flush();assert.ok(requests.includes('/assets/audio/settlement_music.mp3'));assert.ok(requests.includes('/assets/audio/village_ambience.mp3'));engine.dispose();
});
