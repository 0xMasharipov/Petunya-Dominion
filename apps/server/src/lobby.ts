import {randomBytes,randomInt,scryptSync,timingSafeEqual} from 'node:crypto';
import type {CampaignState} from '../../../packages/simulation/src/types.ts';
import {CONTENT_VERSION} from '../../../packages/content/src/index.ts';
import {profileSchema,ROOM_CODE_ALPHABET,ROOM_CODE_LENGTH} from '../../../packages/protocol/src/index.ts';

export interface RoomAccess {visibility:'public'|'private';passwordHash?:string;code?:string}
/** One code per room, shared by every player. It is the only key a private room needs. */
export function newRoomCode(){return Array.from({length:ROOM_CODE_LENGTH},()=>ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)]).join('')}
export function roomAccess(visibility?:'public'|'private',password?:string):RoomAccess {
 const access:RoomAccess={visibility:visibility??'private',code:newRoomCode()};
 if(password){const salt=randomBytes(16).toString('hex');access.passwordHash=salt+':'+scryptSync(password,salt,32).toString('hex')}
 return access;
}
/** A matching room code always admits. Without one, only public rooms open, and older rooms still ask for their password. */
export function checkRoomEntry(access:RoomAccess|undefined,code:string|undefined,password:unknown){
 if(!access)throw Object.assign(new Error('error.lobby'),{status:409});
 if(code!==undefined){
  const expected=Buffer.from(access.code??''),given=Buffer.from(code);
  if(!access.code||expected.length!==given.length||!timingSafeEqual(expected,given))throw Object.assign(new Error('error.room_code'),{status:403});
  return;
 }
 if(access.passwordHash)return checkRoomPassword(access,password);
 if(access.visibility==='private')throw Object.assign(new Error('error.room_code'),{status:403});
}
export function checkRoomPassword(access:RoomAccess|undefined,password:unknown){
 if(!access?.passwordHash)return;
 if(typeof password!=='string'||password.length>128)throw Object.assign(new Error('error.room_password'),{status:403});
 const [salt,digest]=access.passwordHash.split(':');
 if(!timingSafeEqual(scryptSync(password,salt,32),Buffer.from(digest,'hex')))throw Object.assign(new Error('error.room_password'),{status:403});
}
export function configurePlayer(state:CampaignState,seatId:string,value:unknown){
 if(value===undefined)return;
 const parsed=profileSchema.safeParse(value);if(!parsed.success)throw new Error('error.command');
 const nation=state.nations[state.seats[seatId].nationId];Object.assign(nation,parsed.data);
}
export function roomSummary(state:CampaignState,now:number){
 if(state.config.mode==='solo'||state.config.contentVersion!==CONTENT_VERSION||!state.room)return null;
 const seats=Object.values(state.seats);
 return {id:state.id,name:state.name,map:state.config.map,status:state.status,visibility:state.room?.visibility??'private',passwordRequired:!!state.room?.passwordHash,codeRequired:state.room.visibility==='private',players:seats.filter(s=>s.human).length,maxPlayers:seats.length,updatedAt:now};
}
