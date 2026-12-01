const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('petunyaDesktop',Object.freeze({
 info:()=>ipcRenderer.invoke('desktop:info'),
 checkUpdates:()=>ipcRenderer.invoke('desktop:check-updates'),
 installUpdate:()=>ipcRenderer.invoke('desktop:install-update'),
 onUpdate:callback=>{const handler=(_event,state)=>callback(state);ipcRenderer.on('desktop:update',handler);return()=>ipcRenderer.removeListener('desktop:update',handler)}
}));
