import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
import type {CampaignState} from '../../../packages/simulation/src/types.ts';
import {CONTENT_VERSION} from '../../../packages/content/src/index.ts';
import {profileSchema} from '../../../packages/protocol/src/index.ts';

export interface RoomAccess {visibility:'public'|'private';passwordHash?:string}
export function roomAccess(visibility?:'public'|'private',password?:string):RoomAccess {
 if(visibility==='private'&&(!password||password.length<6))throw Object.assign(new Error('error.room_password'),{status:400});
 if(visibility!=='private')return {visibility:visibility??'private'};
 const salt=randomBytes(16).toString('hex');
 return {visibility,passwordHash:salt+':'+scryptSync(password!,salt,32).toString('hex')};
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
 if(state.config.mode==='solo'||state.config.contentVersion!==CONTENT_VERSION||!state.room||(state.room.visibility==='private'&&!state.room.passwordHash))return null;
 const seats=Object.values(state.seats);
 return {id:state.id,name:state.name,map:state.config.map,status:state.status,visibility:state.room?.visibility??'private',passwordRequired:!!state.room?.passwordHash,players:seats.filter(s=>s.human).length,maxPlayers:seats.length,updatedAt:now};
}
