export const REPOSITORY={owner:'0xMasharipov',repo:'Petunya-Dominion'};
export const RELEASES_URL=`https://github.com/${REPOSITORY.owner}/${REPOSITORY.repo}/releases/latest`;
export function trustedExternal(value){
 try{const url=new URL(value);return url.protocol==='https:'&&['github.com','petunya.online'].includes(url.hostname)?url.href:null}catch{return null}
}
/** Installs are explicit; a background download never interrupts a campaign. */
export const LATEST_RELEASE_API=`https://api.github.com/repos/${REPOSITORY.owner}/${REPOSITORY.repo}/releases/latest`;
/** True when release tag `next` (with or without a leading v) is a later x.y.z than `current`. Anything unparseable is never newer. */
export function newerVersion(next,current){
 const parse=value=>/^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(value??'').trim())?.slice(1).map(Number),a=parse(next),b=parse(current);if(!a||!b)return false;
 for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]>b[i];return false;
}
/** Reads the newest published version for builds that cannot update themselves. */
export async function latestRelease(fetcher=fetch){
 const response=await fetcher(LATEST_RELEASE_API,{headers:{accept:'application/vnd.github+json'}});if(!response.ok)throw new Error('Release lookup failed');
 const tag=String((await response.json()).tag_name??'');return tag.replace(/^v/,'');
}
/** Builds without automatic updates may pass `latest` to learn of a new release; they report it as `available` and the player downloads it by hand. */
export function configureUpdates(updater,{version,packaged,onState=()=>{},supported=true,latest}){
 let state={status:packaged&&supported?'idle':'manual',version};const emit=patch=>{state={...state,...patch};onState(state)};
 updater.autoDownload=true;updater.autoInstallOnAppQuit=false;updater.allowPrerelease=false;
 updater.on('checking-for-update',()=>emit({status:'checking',error:undefined}));
 updater.on('update-available',info=>emit({status:'downloading',nextVersion:info.version,progress:0}));
 updater.on('download-progress',p=>emit({status:'downloading',progress:Math.floor(p.percent)}));
 updater.on('update-not-available',()=>emit({status:'current',error:undefined}));
 updater.on('update-downloaded',info=>emit({status:'ready',nextVersion:info.version,progress:100}));
 updater.on('error',()=>emit({status:'error',error:'Could not reach GitHub for updates. You can keep playing and try again.'}));
 return {state:()=>state,check:async()=>{if(packaged&&!supported&&latest){try{const next=await latest();if(newerVersion(next,version)&&state.nextVersion!==next)emit({status:'available',nextVersion:next})}catch{/* Offline: the manual download link still works. */}return state}if(!packaged||!supported)return state;if(['checking','downloading','ready'].includes(state.status))return state;try{await updater.checkForUpdates()}catch{emit({status:'error',error:'Could not reach GitHub for updates. You can keep playing and try again.'})}return state},install:()=>{if(state.status==='ready')updater.quitAndInstall(false,true)}};
}

/** macOS builds currently use manual downloads; automatic updates require a Developer ID signed Mac release. */
export function supportsAutomaticUpdates(platform,appImage){return platform==='win32'||platform==='linux'&&!!appImage}
