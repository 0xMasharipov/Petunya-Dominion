import {AUDIO_ASSETS,DEFAULT_AUDIO,audioPreferences,audioUrl,cueSettings,type AudioBus,type AudioId,type AudioPreferences,type AudioScene} from './catalog.ts';

interface Voice {source:AudioBufferSourceNode;gain:GainNode}
interface Dependencies {context?:()=>AudioContext;fetch?:typeof fetch;now?:()=>number;random?:()=>number;onError?:()=>void}
/** How long the distant-battle ambience lingers after the last nearby exchange of fire. */
export const COMBAT_LINGER_MS=14_000;
export const MAX_EFFECT_VOICES=6;
export class GameAudio {
  private context:AudioContext|null=null;
  private master:GainNode|null=null;
  private buses:Partial<Record<AudioBus,GainNode>>={};
  private buffers=new Map<AudioId,Promise<AudioBuffer>>();
  private effects=new Set<Voice>();
  private loops=new Map<AudioBus,{id:AudioId;voice:Voice}>();
  private pendingLoops=new Map<AudioBus,AudioId>();
  private cooldowns=new Map<AudioId,number>();
  private preferences:AudioPreferences={...DEFAULT_AUDIO};
  private scene:AudioScene='menu';
  private visible=true;
  private paused=false;
  private disposed=false;
  private epoch=0;
  private duckTimer:ReturnType<typeof setTimeout>|undefined;
  private duckUntil=0;
  private combatUntil=0;
  private combatTimer:ReturnType<typeof setTimeout>|undefined;
  constructor(private deps:Dependencies={}){}

  // Only a user gesture calls unlock. Constructing the engine never opens audio or fetches assets.
  async unlock() {
    if(this.disposed||!this.preferences.enabled)return;
    try{
      if(!this.context){
        const context=this.deps.context?.()??new AudioContext();this.context=context;
        this.master=context.createGain();
        if(typeof context.createDynamicsCompressor==='function'){
          const limiter=context.createDynamicsCompressor();limiter.threshold.value=-8;limiter.knee.value=6;limiter.ratio.value=12;limiter.attack.value=.003;limiter.release.value=.18;this.master.connect(limiter);limiter.connect(context.destination);
        }else this.master.connect(context.destination);
        for(const bus of ['music','ambience','effects'] as const){const gain=context.createGain();gain.connect(this.master);this.buses[bus]=gain;}
      }
      await this.context.resume();
      if(this.disposed)return;
      this.applyVolumes();this.syncLoops();
    }catch{if(!this.disposed)this.deps.onError?.();}
  }
  setPreferences(value:AudioPreferences) {
    this.preferences=audioPreferences(value);this.applyVolumes();
    if(!this.preferences.enabled||!this.preferences.master)this.stopAll();else this.syncLoops();
  }
  setScene(scene:AudioScene,paused=false) {
    if(scene===this.scene&&paused===this.paused)return;
    this.scene=scene;this.paused=paused;this.applyVolumes();this.syncLoops();
  }
  setVisible(visible:boolean) {
    this.visible=visible;
    if(!visible){this.stopAll();void this.context?.suspend().catch(()=>{});}
    else if(this.preferences.enabled&&this.context)void this.context.resume().then(()=>{if(!this.disposed){this.applyVolumes();this.syncLoops();}}).catch(()=>{});
  }
  private clock(){return this.deps.now?.()??Date.now();}
  /** Fighting close to the player's focus swaps the ambience for a distant battlefield until it has been quiet for a while. */
  combat() {
    this.combatUntil=this.clock()+COMBAT_LINGER_MS;if(this.combatTimer)clearTimeout(this.combatTimer);
    this.combatTimer=setTimeout(()=>{this.combatTimer=undefined;if(!this.disposed)this.syncLoops();},COMBAT_LINGER_MS+50);this.syncLoops();
  }
  private available(){return !this.disposed&&this.visible&&this.preferences.enabled&&this.preferences.master>0&&this.context?.state==='running';}
  private applyVolumes(){
    const context=this.context;if(!context||!this.master)return;
    this.master.gain.setTargetAtTime(this.preferences.enabled&&this.visible?this.preferences.master:0,context.currentTime,.05);
    for(const bus of ['music','ambience','effects'] as const)this.buses[bus]?.gain.setTargetAtTime(this.preferences[bus]*(this.paused&&bus==='ambience'?0:1),context.currentTime,.12);
  }
  private buffer(id:AudioId) {
    let pending=this.buffers.get(id);
    if(!pending){
      const context=this.context!;
      pending=(this.deps.fetch??fetch)(audioUrl(id),{cache:'force-cache'}).then(response=>{if(!response.ok)throw new Error('Audio asset unavailable');return response.arrayBuffer();}).then(bytes=>context.decodeAudioData(bytes));
      this.buffers.set(id,pending);
      void pending.catch(()=>{this.buffers.delete(id);if(!this.disposed)this.deps.onError?.();});
    }
    return pending;
  }
  private voice(buffer:AudioBuffer,bus:AudioBus,loop:boolean) {
    const context=this.context!,gain=context.createGain(),source=context.createBufferSource();source.buffer=buffer;source.loop=loop;source.connect(gain);gain.connect(this.buses[bus]!);return {source,gain};
  }
  private release(voice:Voice,fade=0) {
    const context=this.context;if(!context)return;
    voice.gain.gain.cancelScheduledValues(context.currentTime);voice.gain.gain.setTargetAtTime(0,context.currentTime,Math.max(.01,fade/4));
    try{voice.source.stop(context.currentTime+fade);}catch{/* Already ended. */}
  }
  private syncLoops() {
    if(!this.available())return;
    const fighting=this.scene!=='menu'&&this.clock()<this.combatUntil;
    const music:AudioId=this.scene==='menu'?'menu_music':fighting||this.scene==='battle'?'battle_music':this.scene==='festival'?'festival_music':'settlement_music';
    const ambience:AudioId=fighting?'battle_ambience':this.scene==='festival'?'festival_crowd':this.scene==='village'||this.scene==='battle'?'village_ambience':this.scene==='voyage'?'open_sea_ambience':'harbor_ambience';
    for(const [bus,id] of [['music',music],['ambience',ambience]] as const){
      if(!this.preferences[bus]||(this.paused&&(bus==='ambience'||this.scene==='festival'))){const old=this.loops.get(bus);if(old)this.release(old.voice,.3);this.loops.delete(bus);this.pendingLoops.delete(bus);continue;}
      if(this.loops.get(bus)?.id===id||this.pendingLoops.get(bus)===id)continue;
      this.pendingLoops.set(bus,id);const epoch=this.epoch;
      void this.buffer(id).then(buffer=>{
        if(!this.available()||epoch!==this.epoch||this.pendingLoops.get(bus)!==id)return;
        this.pendingLoops.delete(bus);const old=this.loops.get(bus),voice=this.voice(buffer,bus,true),time=this.context!.currentTime;
        voice.gain.gain.setValueAtTime(0,time);voice.gain.gain.linearRampToValueAtTime(1,time+1.25);
        voice.source.onended=()=>{voice.source.disconnect();voice.gain.disconnect();if(this.loops.get(bus)?.voice!==voice)this.buffers.delete(id);};voice.source.start();this.loops.set(bus,{id,voice});if(old)this.release(old.voice,1.25);
      }).catch(()=>{if(this.pendingLoops.get(bus)===id)this.pendingLoops.delete(bus);});
    }
  }
  async cue(id:AudioId) {
    if(!this.available()||!this.preferences.effects||AUDIO_ASSETS[id].bus!=='effects')return;
    const now=this.clock(),{gain,cooldown,vary,duck}=cueSettings(id);
    if(now-(this.cooldowns.get(id)??-Infinity)<cooldown)return;
    this.cooldowns.set(id,now);const epoch=this.epoch;
    try{
      const buffer=await this.buffer(id);if(!this.available()||!this.preferences.effects||epoch!==this.epoch)return;
      if(this.effects.size>=MAX_EFFECT_VOICES){const first=this.effects.values().next().value!;this.effects.delete(first);this.release(first,.02);}
      const voice=this.voice(buffer,'effects',false);this.effects.add(voice);
      voice.gain.gain.value=gain;if(voice.source.playbackRate&&vary)voice.source.playbackRate.value=1+((this.deps.random?.()??Math.random())*2-1)*vary;
      voice.source.onended=()=>{this.effects.delete(voice);voice.source.disconnect();voice.gain.disconnect();};voice.source.start();
      if(duck&&now+duck*1000>this.duckUntil){
        // Stings step in front of the music; a longer duck already in progress is never cut short.
        this.duckUntil=now+duck*1000;if(this.duckTimer)clearTimeout(this.duckTimer);this.buses.music?.gain.setTargetAtTime(this.preferences.music*.5,this.context!.currentTime,.05);
        this.duckTimer=setTimeout(()=>{this.duckTimer=undefined;this.duckUntil=0;if(!this.disposed)this.applyVolumes();},duck*1000);
      }
    }catch{/* Missing audio must never interrupt a game command. */}
  }
  private stopAll(){this.epoch++;this.pendingLoops.clear();for(const entry of this.loops.values())this.release(entry.voice);this.loops.clear();for(const voice of this.effects)this.release(voice);this.effects.clear();}
  dispose(){if(this.disposed)return;this.disposed=true;this.stopAll();if(this.duckTimer)clearTimeout(this.duckTimer);if(this.combatTimer)clearTimeout(this.combatTimer);this.buffers.clear();void this.context?.close().catch(()=>{});this.context=null;}
}
