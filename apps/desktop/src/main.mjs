import {app,BrowserWindow,Menu,dialog,ipcMain,shell} from 'electron';
import updaterPackage from 'electron-updater';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import {startDesktopServer,DEFAULT_SERVER} from './server.mjs';
import {loadLocalGame,configureNetworkCompatibility,isNetworkFailure} from './startup.mjs';
import {configureUpdates,invitationFromURL,trustedExternal,RELEASES_URL} from './releases.mjs';

const here=dirname(fileURLToPath(import.meta.url)),smoke=process.argv.includes('--smoke-test');
const networkCompatibility=configureNetworkCompatibility(app.commandLine);let networkFailures=0,startupAttempts=0;
app.on('child-process-gone',(_event,details)=>{if(isNetworkFailure(details)){networkFailures++;console.error('Petunya network service: '+details.reason+' (exit '+details.exitCode+')')}});
let window,local,updates,pendingInvite=process.argv.map(invitationFromURL).find(Boolean);
if(smoke){app.commandLine.appendSwitch('enable-unsafe-swiftshader');app.commandLine.appendSwitch('use-angle','swiftshader');app.setPath('userData',process.env.PETUNYA_SMOKE_DATA??join(app.getPath('temp'),'petunya-desktop-smoke'))}
const lock=app.requestSingleInstanceLock();if(!lock)app.quit();
async function openInvitation(value){const token=invitationFromURL(value);if(!token)return;if(!local){pendingInvite=token;return}window?.show();window?.focus();const result=await dialog.showMessageBox(window,{type:'question',message:'Open this multiplayer invitation?',detail:'Your current campaign will disconnect. It stays saved on the server.',buttons:['Open invitation','Keep playing'],defaultId:1,cancelId:1});if(result.response===0)await loadLocalGame(window,local.origin+'/?invite='+encodeURIComponent(token))}
app.on('second-instance',(_e,args)=>{const link=args.find(v=>invitationFromURL(v));if(link)void openInvitation(link);else{window?.show();window?.focus()}});
app.on('open-url',(e,url)=>{e.preventDefault();void openInvitation(url)});
if(lock)app.whenReady().then(async()=>{
 if(app.isPackaged)app.setAsDefaultProtocolClient('petunya');
 local=await startDesktopServer({assets:app.isPackaged?join(process.resourcesPath,'game'):join(here,'../../web/dist'),upstream:smoke?(process.env.PETUNYA_SMOKE_SERVER??DEFAULT_SERVER):DEFAULT_SERVER,port:smoke?0:undefined});
 window=new BrowserWindow({title:'Petunya Dominion',width:1440,height:920,minWidth:1024,minHeight:700,backgroundColor:'#0a1721',icon:app.isPackaged?join(process.resourcesPath,'icon.png'):join(here,'../../../packaging/windows/assets/icon.png'),show:false,webPreferences:{preload:join(here,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,spellcheck:false}});
 window.webContents.session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
 window.webContents.setWindowOpenHandler(({url})=>{const target=trustedExternal(url);if(target)void shell.openExternal(target);return {action:'deny'}});
 window.webContents.on('will-navigate',(event,url)=>{if(new URL(url).origin!==local.origin){event.preventDefault();const target=trustedExternal(url);if(target)void shell.openExternal(target)}});
 updates=configureUpdates(updaterPackage.autoUpdater,{version:app.getVersion(),packaged:app.isPackaged&&!smoke,supported:process.platform!=='linux'||!!process.env.APPIMAGE,onState:state=>window?.webContents.send('desktop:update',state)});
 const authorized=event=>event.sender===window?.webContents&&event.senderFrame?.url?.startsWith(local.origin+'/');
 ipcMain.handle('desktop:info',event=>{if(!authorized(event))throw new Error('Invalid window');return {...updates.state(),platform:process.platform,releases:RELEASES_URL}});
 ipcMain.handle('desktop:check-updates',event=>{if(!authorized(event))throw new Error('Invalid window');return updates.check()});
 ipcMain.handle('desktop:install-update',async event=>{if(!authorized(event))throw new Error('Invalid window');if(updates.state().status!=='ready')return;const answer=await dialog.showMessageBox(window,{type:'question',message:'Restart to install the update?',detail:'Your campaign remains saved online. Rejoin after the game restarts.',buttons:['Restart and install','Keep playing'],defaultId:1,cancelId:1});if(answer.response===0)updates.install()});
 Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'Petunya Dominion',submenu:[{label:'Check for updates',click:()=>void updates.check()},{label:'GitHub releases',click:()=>void shell.openExternal(RELEASES_URL)},{type:'separator'},{role:'quit'}]},{label:'View',submenu:[{role:'togglefullscreen'},...(app.isPackaged?[]:[{role:'toggleDevTools'}])]}]));
 window.once('ready-to-show',()=>window.show());
 if(smoke&&process.argv.includes('--smoke-crash-network')){
  let injected=false;window.webContents.session.webRequest.onBeforeRequest({urls:[local.origin+'/']},(_details,callback)=>{
   if(!injected){const service=app.getAppMetrics().find(p=>p.type==='Utility'&&(/network.*service/i.test(p.name??'')||p.serviceName==='network.mojom.NetworkService'));if(service){injected=true;process.kill(service.pid,'SIGKILL');console.error('Petunya smoke: injected network service crash')}}
   callback({});
  });
 }
 const loaded=await loadLocalGame(window,local.origin+(pendingInvite?'/?invite='+encodeURIComponent(pendingInvite):'/'),{onRetry:({attempt,code})=>console.error(`Petunya startup: retry ${attempt} after network error ${code}`)});startupAttempts=loaded.attempts;
 if(smoke){await window.webContents.executeJavaScript(`new Promise((done,reject)=>{const started=Date.now(),timer=setInterval(()=>{if(document.querySelector('.pd-main-navigation')){clearInterval(timer);done(true)}else if(Date.now()-started>20000){clearInterval(timer);reject(new Error('Game menu did not render'))}},100)})`);window.webContents.on('console-message',(_event,...args)=>{if(args.some(v=>typeof v==='string'&&v.includes('DESKTOP_SMOKE')))console.log(args.find(v=>typeof v==='string'&&v.includes('DESKTOP_SMOKE')))});const result=await window.webContents.executeJavaScript(`Promise.all([window.petunyaDesktop.info(),fetch('/assets/imported-meshy/v1/harbor-fish-shop.glb').then(r=>({ok:r.ok,bytes:Number(r.headers.get('content-length'))})),fetch('/api/health').then(r=>r.json())]).then(([desktop,asset,health])=>({desktop,asset,health,menu:!!document.querySelector('.pd-main-navigation button')}))`);if(process.env.PETUNYA_SMOKE_SCREENSHOT)await writeFile(process.env.PETUNYA_SMOKE_SCREENSHOT,(await window.webContents.capturePage()).toPNG());result.startup={attempts:startupAttempts,networkFailures,networkCompatibility,noSandbox:app.commandLine.hasSwitch('no-sandbox'),rendererSandbox:window.webContents.getLastWebPreferences().sandbox,networkUtilityPresent:app.getAppMetrics().some(p=>p.type==='Utility'&&(/network.*service/i.test(p.name??'')||p.serviceName==='network.mojom.NetworkService'))};result.wasm=await window.webContents.executeJavaScript('WebAssembly.compile(new Uint8Array([0,97,115,109,1,0,0,0])).then(()=>true)');result.render=await window.webContents.executeJavaScript("import('/desktop-render-probe.js').then(async m=>({high:await m.verifyModelTextures('high'),low:await m.verifyModelTextures('low')}))");console.log('DESKTOP_SMOKE '+JSON.stringify(result));app.exit(result.asset.ok&&result.health.ok&&result.menu&&result.wasm&&result.render.high.models.length===12&&result.render.low.models.length===12?0:1);return}
 void updates.check();const timer=setInterval(()=>void updates.check(),4*60*60*1000);timer.unref();
}).catch(error=>{console.error(error.message);if(!smoke&&process.platform==='linux'&&networkFailures>0&&!networkCompatibility&&[-2,-3,-21,-101,-102,-106].includes(error.errno)){console.error('Petunya startup: restarting with Linux network compatibility mode');app.relaunch({execPath:process.env.APPIMAGE||process.execPath,args:[...process.argv.slice(1),'--petunya-network-compatibility']});app.exit(0);return}if(!smoke)dialog.showErrorBox('Petunya Dominion could not start',error.code==='EADDRINUSE'?'The local game port is in use. Close other Petunya windows and try again.':error.message);app.exit(1)});
app.on('window-all-closed',()=>app.quit());app.on('before-quit',()=>{local?.server.closeAllConnections();local?.server.close()});
