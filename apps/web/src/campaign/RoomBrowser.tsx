import {useEffect,useRef,useState} from 'react';
import {Lock,GlobeHemisphereWest,ArrowClockwise,UsersThree,Key} from '@phosphor-icons/react';
import {MAPS,type MapId} from '../../../../packages/content/src/maps.ts';
import type {Locale} from '../../../../packages/content/src/index.ts';
import {normalizeRoomCode,ROOM_CODE_ALPHABET,ROOM_CODE_LENGTH} from '../../../../packages/protocol/src/index.ts';
import {api} from './api';
interface Room {id:string;name:string;map:MapId;visibility:'public'|'private';passwordRequired:boolean;codeRequired?:boolean;players:number;maxPlayers:number}
/** Shown in groups of three so nine characters are easy to read aloud and to type. */
export const formatRoomCode=(code:string)=>code.replace(/(.{3})(?=.)/g,'$1 ');
const validCode=(code:string)=>code.length===ROOM_CODE_LENGTH&&[...code].every(c=>ROOM_CODE_ALPHABET.includes(c));
export function RoomBrowser({locale,busy,onJoin}:{locale:Locale;busy:boolean;onJoin:(room:{campaignId?:string;code?:string})=>void}){
 const [rooms,setRooms]=useState<Room[]>([]),[selected,setSelected]=useState<Room|null>(null),[code,setCode]=useState(''),[error,setError]=useState(false),[loading,setLoading]=useState(true);const en=locale==='en',codeInput=useRef<HTMLInputElement>(null);
 async function refresh(active:()=>boolean=()=>true){try{const result=await api('rooms');if(active()){setRooms(result);setError(false);setSelected(old=>old&&result.some((r:Room)=>r.id===old.id)?old:null)}}catch{if(active())setError(true)}finally{if(active())setLoading(false)}}
 useEffect(()=>{let active=true;void refresh(()=>active);const timer=setInterval(()=>void refresh(()=>active),10000);return()=>{active=false;clearInterval(timer)}},[]);
 const locked=(room:Room)=>room.codeRequired||room.passwordRequired,ready=validCode(code),joinByCode=()=>{if(ready&&!busy)onJoin({code,...(selected&&locked(selected)?{campaignId:selected.id}:{})})};
 return <section className="pd-room-browser" aria-label={en?'Multiplayer rooms':'Çok oyunculu odalar'}>
  <div className="pd-room-code-entry"><label htmlFor="pd-room-code-input"><Key/>{en?'Join with a room code':'Oda koduyla katıl'}</label><div><input id="pd-room-code-input" ref={codeInput} value={formatRoomCode(code)} placeholder="ABC DEF 234" autoComplete="off" autoCapitalize="characters" spellCheck={false} inputMode="text" maxLength={ROOM_CODE_LENGTH+4} aria-describedby="pd-room-code-help" onChange={e=>setCode(normalizeRoomCode(e.target.value).slice(0,ROOM_CODE_LENGTH))} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();joinByCode()}}}/><button type="button" className="mp-primary" disabled={busy||!ready} onClick={joinByCode}>{en?'Join':'Katıl'}</button></div><small id="pd-room-code-help">{selected&&locked(selected)?(en?`${selected.name} is private. Ask its host for the room code.`:`${selected.name} özel bir oda. Oda kodunu kurucusundan isteyin.`):(en?'9 letters and digits. Everyone in a room uses the same code.':'9 harf ve rakam. Odadaki herkes aynı kodu kullanır.')}</small></div>
  <div className="pd-room-heading"><div><small>{en?'Harbor exchange':'Liman buluşması'}</small><h3>{en?'Open rooms':'Açık odalar'}</h3></div><button type="button" aria-label={en?'Refresh rooms':'Odaları yenile'} onClick={()=>{setLoading(true);void refresh()}}><ArrowClockwise/></button></div>
  <p role="status">{error?(en?'Rooms could not be loaded. Try refreshing.':'Odalar yüklenemedi. Yenilemeyi deneyin.'):loading?(en?'Looking for captains…':'Kaptanlar aranıyor…'):!rooms.length?(en?'No rooms are waiting for players yet. Create one and share its code.':'Henüz oyuncu bekleyen oda yok. Bir oda oluşturup kodunu paylaşın.'):(en?'Choose a room to sail together.':'Birlikte yelken açmak için bir oda seçin.')}</p>
  <div className="pd-rooms">{rooms.map(room=><button type="button" key={room.id} className={selected?.id===room.id?'selected':''} onClick={()=>{setSelected(room);if(locked(room))codeInput.current?.focus()}} aria-pressed={selected?.id===room.id}>{locked(room)?<Lock/>:<GlobeHemisphereWest/>}<span><b>{room.name}</b><small>{MAPS[room.map]?.name[locale]} · {locked(room)?(en?'Private · code needed':'Özel · kod gerekli'):(en?'Public':'Herkese açık')}</small></span><span><UsersThree/>{room.players}/{room.maxPlayers}</span></button>)}</div>
  {selected&&!locked(selected)&&<div className="pd-room-join"><button type="button" className="mp-primary" disabled={busy} onClick={()=>onJoin({campaignId:selected.id})}>{en?'Join':'Katıl'} · {selected.name}</button></div>}
 </section>;
}
