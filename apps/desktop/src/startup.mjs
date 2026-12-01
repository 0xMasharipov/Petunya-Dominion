/** Chromium may reject the initial navigation while its Network Service restarts. */
const transient=new Set([-2,-3,-21,-101,-102,-106]);
export async function loadLocalGame(window,url,{wait=ms=>new Promise(done=>setTimeout(done,ms)),onRetry=()=>{},timeoutMs=10000}={}){
 const delays=[250,750,1500];
 for(let attempt=0;;attempt++){
  if(window.isDestroyed())throw new Error('Game window closed during startup');
  let timer;
  try{
   await Promise.race([window.loadURL(url),new Promise((_,reject)=>{timer=setTimeout(()=>{reject(Object.assign(new Error('Local game navigation timed out'),{errno:-2}));window.webContents?.stop()},timeoutMs)})]);
   return {attempts:attempt+1};
  }
  catch(error){if(!transient.has(error.errno)||attempt===delays.length||window.isDestroyed())throw error;onRetry({attempt:attempt+1,code:error.errno});await wait(delays[attempt])}
  finally{clearTimeout(timer)}
 }
}
/** Only the network utility moves in-process on Linux; renderer sandboxing stays enabled. */
export function configureNetworkCompatibility(commandLine,{platform=process.platform,argv=process.argv}={}){
 if(platform!=='linux'||!argv.includes('--petunya-network-compatibility'))return false;
 const current=commandLine.getSwitchValue('enable-features').split(',').filter(Boolean);
 commandLine.appendSwitch('enable-features',[...new Set([...current,'NetworkServiceInProcess2'])].join(','));return true;
}
export function isNetworkFailure(details){return details.type==='Utility'&&(/network.*service/i.test(details.name??'')||details.serviceName==='network.mojom.NetworkService')&&details.reason!=='clean-exit'}
