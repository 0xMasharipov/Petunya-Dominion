import {useEffect,useState} from 'react';
import {ArrowClockwise,DownloadSimple,CheckCircle,WarningCircle,ArrowUpRight} from '@phosphor-icons/react';
interface DesktopUpdate {status:string;version:string;nextVersion?:string;progress?:number;error?:string;platform?:string;releases?:string}
declare global {interface Window {petunyaDesktop?:{info:()=>Promise<DesktopUpdate>;checkUpdates:()=>Promise<DesktopUpdate>;installUpdate:()=>Promise<void>;onUpdate:(callback:(state:DesktopUpdate)=>void)=>()=>void}}}
export function DesktopUpdates({locale}:{locale:'en'|'tr'}){
 const [update,setUpdate]=useState<DesktopUpdate|null>(null),desktop=window.petunyaDesktop,en=locale==='en';
 useEffect(()=>{if(!desktop)return;let active=true;void desktop.info().then(next=>{if(active)setUpdate(next)});const off=desktop.onUpdate(setUpdate);return()=>{active=false;off()}},[desktop]);
 if(!desktop||!update)return null;
 const busy=['checking','downloading'].includes(update.status),progress=Math.min(100,Math.max(0,Math.round(update.progress??0))),ready=update.status==='ready';
 const message=ready?(en?'A new chapter awaits':'Yeni bir dönem seni bekliyor'):update.status==='downloading'?(en?'Preparing your next voyage':'Yeni yolculuğun hazırlanıyor'):update.status==='checking'?(en?'Looking for a new release…':'Yeni sürüm aranıyor…'):update.status==='current'?(en?'Your dominion is up to date':'Oyunun güncel'):update.status==='error'?(en?'Could not check for updates':'Güncellemeler kontrol edilemedi'):update.status==='manual'?(en?'Manual updates':'Elle güncelleme'):(en?'Ready for your next voyage':'Yeni yolculuğuna hazır');
 return <aside className={`desktop-updates desktop-updates--${update.status}`} aria-label={en?'Game updates':'Oyun güncellemeleri'} aria-busy={busy}>
  <header><img src="/assets/brand/v4/icon-192.png" alt=""/><div><small>PETUNYA DOMINION</small><span>{en?'Captain’s dispatch':'Kaptanın günlüğü'}</span></div><em>v{update.version}</em></header>
  <div className="desktop-update-message" role="status">{update.status==='current'?<CheckCircle/>:update.status==='error'?<WarningCircle/>:ready?<DownloadSimple/>:<ArrowUpRight/>}<strong>{message}</strong></div>
  {ready&&<p>{en?'Version':'Sürüm'} {update.nextVersion} · {en?'Restart when you are ready.':'Hazır olduğunda yeniden başlat.'}</p>}
  {update.status==='manual'&&<p>{en?'Get new versions from GitHub Releases in the application menu.':'Uygulama menüsündeki GitHub Releases üzerinden yeni sürümleri indir.'}</p>}
  {update.status==='error'&&<p>{en?'Check your connection and try again.':'Bağlantını kontrol edip tekrar dene.'}</p>}
  {update.status==='downloading'&&<div className="desktop-update-download"><progress max="100" value={progress} aria-label={en?'Update download':'Güncelleme indirme'}/><span>{progress}%</span></div>}
  {ready?<button onClick={()=>void desktop.installUpdate()}><DownloadSimple/>{en?'Restart and install':'Yeniden başlat ve yükle'}</button>:update.status!=='manual'&&<button disabled={busy} onClick={()=>void desktop.checkUpdates()}><ArrowClockwise className={busy?'desktop-update-spin':''}/>{update.status==='checking'?(en?'Checking…':'Kontrol ediliyor…'):update.status==='downloading'?(en?'Downloading…':'İndiriliyor…'):(en?'Check for updates':'Güncellemeleri kontrol et')}</button>}
 </aside>
}
