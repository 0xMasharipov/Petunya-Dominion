export const REPOSITORY={owner:'0xMasharipov',repo:'Petunya-Dominion'};
export const RELEASES_URL=`https://github.com/${REPOSITORY.owner}/${REPOSITORY.repo}/releases/latest`;
export function invitationFromURL(value){
 try{const url=new URL(value);if(url.protocol!=='petunya:'||url.hostname!=='join')return null;const token=url.searchParams.get('invite');return token&&/^(?:[A-Za-z0-9_-]{16,160}|[a-f0-9-]{36}\.[A-Za-z0-9_-]{32})$/.test(token)?token:null}catch{return null}
}
export function trustedExternal(value){
 try{const url=new URL(value);return url.protocol==='https:'&&['github.com','petunya.online'].includes(url.hostname)?url.href:null}catch{return null}
}
/** Installs are explicit; a background download never interrupts a campaign. */
export function configureUpdates(updater,{version,packaged,onState=()=>{},supported=true}){
 let state={status:packaged&&supported?'idle':'manual',version};const emit=patch=>{state={...state,...patch};onState(state)};
 updater.autoDownload=true;updater.autoInstallOnAppQuit=false;updater.allowPrerelease=false;
 updater.on('checking-for-update',()=>emit({status:'checking',error:undefined}));
 updater.on('update-available',info=>emit({status:'downloading',nextVersion:info.version,progress:0}));
 updater.on('download-progress',p=>emit({status:'downloading',progress:Math.floor(p.percent)}));
 updater.on('update-not-available',()=>emit({status:'current',error:undefined}));
 updater.on('update-downloaded',info=>emit({status:'ready',nextVersion:info.version,progress:100}));
 updater.on('error',()=>emit({status:'error',error:'Could not reach GitHub for updates. You can keep playing and try again.'}));
 return {state:()=>state,check:async()=>{if(!packaged||!supported)return state;if(['checking','downloading','ready'].includes(state.status))return state;try{await updater.checkForUpdates()}catch{emit({status:'error',error:'Could not reach GitHub for updates. You can keep playing and try again.'})}return state},install:()=>{if(state.status==='ready')updater.quitAndInstall(false,true)}};
}
