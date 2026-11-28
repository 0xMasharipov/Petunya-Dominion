import {SpeakerHigh,SpeakerSlash} from '@phosphor-icons/react';
import type {GameAudioControls} from './useGameAudio';
import './audio.css';
const labels={en:{title:'Sound & music',enable:'Enable sound',mute:'Mute all sound',master:'Master volume',music:'Music',ambience:'Harbor & village',effects:'Troops & effects',note:'Sound starts after you enable it. Hidden tabs are silent. Your preferences stay on this browser.',unavailable:'Some audio could not load. The game remains playable.'},tr:{title:'Ses ve müzik',enable:'Sesi aç',mute:'Tüm sesleri kapat',master:'Ana ses',music:'Müzik',ambience:'Liman ve köy',effects:'Birlikler ve efektler',note:'Ses, etkinleştirdikten sonra başlar. Gizli sekmeler sessizdir. Tercihleriniz bu tarayıcıda saklanır.',unavailable:'Bazı sesler yüklenemedi. Oyuna devam edebilirsiniz.'}};
export function AudioToggle({audio,locale='en',className=''}:{audio:GameAudioControls;locale?:'en'|'tr';className?:string}) {
  const text=labels[locale],enabled=audio.preferences.enabled;
  return <button type="button" data-audio-skip className={className} aria-label={enabled?text.mute:text.enable} title={enabled?text.mute:text.enable} aria-pressed={enabled} onClick={()=>audio.update({enabled:!enabled})}>{enabled?<SpeakerHigh size={21}/>:<SpeakerSlash size={21}/>}</button>;
}
export function AudioControls({audio,locale='en'}:{audio:GameAudioControls;locale?:'en'|'tr'}) {
  const text=labels[locale];
  return <section className="petunya-audio" aria-label={text.title} data-audio-skip><div className="petunya-audio-heading"><h3>{text.title}</h3><AudioToggle audio={audio} locale={locale}/><span>{audio.preferences.enabled?text.mute:text.enable}</span></div>{(['master','music','ambience','effects'] as const).map(key=><label key={key}><span>{text[key]}<output>{Math.round(audio.preferences[key]*100)}%</output></span><input type="range" min="0" max="100" step="1" value={Math.round(audio.preferences[key]*100)} onChange={event=>audio.update({[key]:Number(event.target.value)/100})}/></label>)}<p>{audio.unavailable?text.unavailable:text.note}</p></section>;
}
