import {useEffect,useState} from 'react';
import {X} from '@phosphor-icons/react';
import {ArrowClockwise,DownloadSimple,CheckCircle,WarningCircle,ArrowUpRight} from '@phosphor-icons/react';
interface DesktopUpdate {status:string;version:string;nextVersion?:string;progress?:number;error?:string;platform?:string;releases?:string}
declare global {interface Window {petunyaDesktop?:{info:()=>Promise<DesktopUpdate>;checkUpdates:()=>Promise<DesktopUpdate>;installUpdate:()=>Promise<void>;onUpdate:(callback:(state:DesktopUpdate)=>void)=>()=>void}}}
export function DesktopUpdates({locale}:{locale:'en'|'tr'}){
 const [update,setUpdate]=useState<DesktopUpdate|null>(null),desktop=window.petunyaDesktop,en=locale==='en';
 useEffect(()=>{if(!desktop)return;let active=true;void desktop.info().then(next=>{if(active)setUpdate(next)});const off=desktop.onUpdate(setUpdate);return()=>{active=false;off()}},[desktop]);
 if(!desktop||!update)return null;
 const busy=['checking','downloading'].includes(update.status),progress=Math.min(100,Math.max(0,Math.round(update.progress??0))),ready=update.status==='ready',available=update.status==='available';
 const message=available?(en?'A new version is out':'Yeni sürüm yayınlandı'):ready?(en?'A new chapter awaits':'Yeni bir dönem seni bekliyor'):update.status==='downloading'?(en?'Preparing your next voyage':'Yeni yolculuğun hazırlanıyor'):update.status==='checking'?(en?'Looking for a new release…':'Yeni sürüm aranıyor…'):update.status==='current'?(en?'Your dominion is up to date':'Oyunun güncel'):update.status==='error'?(en?'Could not check for updates':'Güncellemeler kontrol edilemedi'):update.status==='manual'?(en?'Manual updates':'Elle güncelleme'):(en?'Ready for your next voyage':'Yeni yolculuğuna hazır');
 return <aside className={`desktop-updates desktop-updates--${update.status}`} aria-label={en?'Game updates':'Oyun güncellemeleri'} aria-busy={busy}>
  <header><img src="/assets/brand/v4/icon-192.png" alt=""/><div><small>PETUNYA DOMINION</small><span>{en?'Captain’s dispatch':'Kaptanın günlüğü'}</span></div><em>v{update.version}</em></header>
  <div className="desktop-update-message" role="status">{update.status==='current'?<CheckCircle/>:update.status==='error'?<WarningCircle/>:ready?<DownloadSimple/>:<ArrowUpRight/>}<strong>{message}</strong></div>
  {available&&<p>{en?'Version':'Sürüm'} {update.nextVersion} · {en?'Download it from the releases page.':'Sürümler sayfasından indir.'}</p>}
  {ready&&<p>{en?'Version':'Sürüm'} {update.nextVersion} · {en?'Restart when you are ready.':'Hazır olduğunda yeniden başlat.'}</p>}
  {update.status==='manual'&&<p>{en?'Get new versions from GitHub Releases in the application menu.':'Uygulama menüsündeki GitHub Releases üzerinden yeni sürümleri indir.'}</p>}
  {update.status==='error'&&<p>{en?'Check your connection and try again.':'Bağlantını kontrol edip tekrar dene.'}</p>}
  {update.status==='downloading'&&<div className="desktop-update-download"><progress max="100" value={progress} aria-label={en?'Update download':'Güncelleme indirme'}/><span>{progress}%</span></div>}
  {available?<button onClick={()=>void desktop.installUpdate()}><ArrowUpRight/>{en?'Get the update':'Güncellemeyi al'}</button>:ready?<button onClick={()=>void desktop.installUpdate()}><DownloadSimple/>{en?'Restart and install':'Yeniden başlat ve yükle'}</button>:update.status!=='manual'&&<button disabled={busy} onClick={()=>void desktop.checkUpdates()}><ArrowClockwise className={busy?'desktop-update-spin':''}/>{update.status==='checking'?(en?'Checking…':'Kontrol ediliyor…'):update.status==='downloading'?(en?'Downloading…':'İndiriliyor…'):(en?'Check for updates':'Güncellemeleri kontrol et')}</button>}
 </aside>
}
/** Tells a player in the middle of a campaign that a new version has arrived. It appears once per version and never interrupts play: the button installs or opens the download, and the notice can be closed. */
export function UpdateNotice({locale}:{locale:'en'|'tr'}){
 const [update,setUpdate]=useState<DesktopUpdate|null>(null),[closed,setClosed]=useState(''),desktop=window.petunyaDesktop,en=locale==='en';
 useEffect(()=>{if(!desktop)return;let active=true;void desktop.info().then(next=>{if(active)setUpdate(next)});const off=desktop.onUpdate(setUpdate);return()=>{active=false;off()}},[desktop]);
 if(!desktop||!update?.nextVersion||!['ready','available'].includes(update.status)||closed===update.nextVersion)return null;
 const ready=update.status==='ready';
 return <aside className="update-notice" role="status" aria-label={en?'Game update':'Oyun güncellemesi'}>
  <img src="/assets/brand/v4/icon-192.png" alt="" width={34} height={34}/>
  <div><strong>{en?`Version ${update.nextVersion} has arrived`:`Sürüm ${update.nextVersion} geldi`}</strong><span>{ready?(en?'Your campaign stays saved. Update when you are ready.':'Seferin kayıtlı kalır. Hazır olduğunda güncelle.'):(en?'Download the new version from the releases page.':'Yeni sürümü sürümler sayfasından indir.')}</span></div>
  <button className="update-notice-action" onClick={()=>void desktop.installUpdate()}>{ready?<DownloadSimple/>:<ArrowUpRight/>}{ready?(en?'Update now':'Şimdi güncelle'):(en?'Get the update':'Güncellemeyi al')}</button>
  <button className="update-notice-close" aria-label={en?'Close':'Kapat'} onClick={()=>setClosed(update.nextVersion??'')}><X/></button>
 </aside>;
}
