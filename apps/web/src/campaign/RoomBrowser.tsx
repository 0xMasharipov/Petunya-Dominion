import {useEffect,useState} from 'react';
import {Lock,GlobeHemisphereWest,ArrowClockwise,UsersThree} from '@phosphor-icons/react';
import {MAPS,type MapId} from '../../../../packages/content/src/maps.ts';
import type {Locale} from '../../../../packages/content/src/index.ts';
import {api} from './api';
interface Room {id:string;name:string;map:MapId;visibility:'public'|'private';passwordRequired:boolean;players:number;maxPlayers:number}
export function RoomBrowser({locale,busy,onJoin}:{locale:Locale;busy:boolean;onJoin:(id:string,password:string)=>void}){
 const [rooms,setRooms]=useState<Room[]>([]),[selected,setSelected]=useState<Room|null>(null),[password,setPassword]=useState(''),[error,setError]=useState(false),[loading,setLoading]=useState(true);const en=locale==='en';
 useEffect(()=>{let active=true;async function refresh(){try{const result=await api('rooms');if(active){setRooms(result);setError(false)}}catch{if(active)setError(true)}finally{if(active)setLoading(false)}}void refresh();const timer=setInterval(()=>void refresh(),10000);return()=>{active=false;clearInterval(timer)}},[]);
 return <section className="pd-room-browser" aria-label={en?'Active rooms':'Aktif odalar'}><div className="pd-room-heading"><div><small>{en?'Harbor exchange':'Liman buluşması'}</small><h3>{en?'Active rooms':'Aktif odalar'}</h3></div><button type="button" aria-label={en?'Refresh rooms':'Odaları yenile'} onClick={()=>{setLoading(true);void api('rooms').then(r=>{setRooms(r);setError(false)}).catch(()=>setError(true)).finally(()=>setLoading(false))}}><ArrowClockwise/></button></div>
  <p role="status">{error?(en?'Rooms could not be loaded. Try refreshing.':'Odalar yüklenemedi. Yenilemeyi deneyin.'):loading?(en?'Looking for captains…':'Kaptanlar aranıyor…'):!rooms.length?(en?'No open lobbies yet. Create a room and invite your friends.':'Henüz açık lobi yok. Bir oda oluşturup arkadaşlarınızı davet edin.'):(en?'Choose a room to sail together.':'Birlikte yelken açmak için bir oda seçin.')}</p>
  <div className="pd-rooms">{rooms.map(room=><button type="button" key={room.id} className={selected?.id===room.id?'selected':''} onClick={()=>{setSelected(room);setPassword('')}} aria-pressed={selected?.id===room.id}>{room.passwordRequired?<Lock/>:<GlobeHemisphereWest/>}<span><b>{room.name}</b><small>{MAPS[room.map]?.name[locale]} · {room.passwordRequired?(en?'Private':'Özel'):(en?'Public':'Herkese açık')}</small></span><span><UsersThree/>{room.players}/{room.maxPlayers}</span></button>)}</div>
  {selected&&<div className="pd-room-join">{selected.passwordRequired&&<label>{en?'Room password':'Oda şifresi'}<input type="password" autoComplete="off" value={password} maxLength={128} onChange={e=>setPassword(e.target.value)}/></label>}<button type="button" className="mp-primary" disabled={busy||selected.passwordRequired&&!password} onClick={()=>onJoin(selected.id,password)}>{en?'Join':'Katıl'} · {selected.name}</button></div>}
 </section>;
}
