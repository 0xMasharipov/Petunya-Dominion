import {useCallback,useEffect,useRef,useState} from 'react';
import {GameAudio} from './engine';
import {audioPreferences,DEFAULT_AUDIO,type AudioPreferences,type AudioScene} from './catalog';
export const AUDIO_STORAGE_KEY='petunya-audio-v1';
export function useGameAudio(scene:AudioScene,paused=false) {
  const [preferences,setPreferences]=useState<AudioPreferences>(()=>{try{return audioPreferences(JSON.parse(localStorage.getItem(AUDIO_STORAGE_KEY)??'null'));}catch{return {...DEFAULT_AUDIO};}});
  const [unavailable,setUnavailable]=useState(false);
  const engine=useRef<GameAudio|null>(null),current=useRef({preferences,scene,paused});current.current={preferences,scene,paused};
  useEffect(()=>{
    const audio=new GameAudio({onError:()=>setUnavailable(true)});engine.current=audio;audio.setPreferences(current.current.preferences);audio.setScene(current.current.scene,current.current.paused);
    const gesture=()=>{if(current.current.preferences.enabled)void audio.unlock();};
    const visibility=()=>audio.setVisible(!document.hidden);
    const click=(event:MouseEvent)=>{if(event.target instanceof Element&&event.target.closest('button:not([disabled])')&&!event.target.closest('[data-audio-skip]'))void audio.cue('select');};
    visibility();document.addEventListener('pointerdown',gesture,{capture:true});document.addEventListener('keydown',gesture,{capture:true});document.addEventListener('click',click);document.addEventListener('visibilitychange',visibility);
    return()=>{document.removeEventListener('pointerdown',gesture,{capture:true});document.removeEventListener('keydown',gesture,{capture:true});document.removeEventListener('click',click);document.removeEventListener('visibilitychange',visibility);audio.dispose();engine.current=null;};
  },[]);
  useEffect(()=>{engine.current?.setScene(scene,paused);},[scene,paused]);
  const update=useCallback((patch:Partial<AudioPreferences>)=>{
    const next=audioPreferences({...current.current.preferences,...patch});current.current.preferences=next;setPreferences(next);setUnavailable(false);
    try{localStorage.setItem(AUDIO_STORAGE_KEY,JSON.stringify(next));}catch{/* Browser storage is optional. */}
    engine.current?.setPreferences(next);if(next.enabled)void engine.current?.unlock();
  },[]);
  return {engine,preferences,update,unavailable};
}
export type GameAudioControls=ReturnType<typeof useGameAudio>;
