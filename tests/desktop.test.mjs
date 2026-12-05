import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {startDesktopServer} from '../apps/desktop/src/server.mjs';
import {configureUpdates,trustedExternal} from '../apps/desktop/src/releases.mjs';
import {createServerlessApi} from '../apps/server/src/serverless.ts';
import {CONTENT_VERSION} from '../packages/content/src/index.ts';

class MemoryStore{
 entries=new Map();async read(key){return structuredClone(this.entries.get(key)??null)}
 async write(key,value,revision){if((this.entries.get(key)?.revision??0)!==revision)return false;this.entries.set(key,structuredClone({value,revision:revision+1}));return true}async allowCreation(){return true}
}
test('two desktop clients share one authoritative multiplayer campaign with isolated cookies and local assets',async t=>{
 const assets=await mkdtemp(join(tmpdir(),'petunya-desktop-'));await writeFile(join(assets,'index.html'),'<h1>Local game</h1>');t.after(()=>rm(assets,{recursive:true,force:true}));
 const handle=createServerlessApi(new MemoryStore(),()=>1000000),upstream='https://multiplayer.test';
 const fetcher=async(url,options)=>{assert.equal(url.origin,upstream);const result=await handle({method:options.method,path:url.pathname+url.search,origin:upstream,headers:options.headers,body:options.body?JSON.parse(options.body.toString()):undefined,ip:'127.0.0.1'});const headers=new Headers({'content-type':'application/json'});for(const cookie of result.cookies??[])headers.append('set-cookie',cookie);return new Response(JSON.stringify(result.data),{status:result.status,headers})};
 const clients=[];for(let i=0;i<2;i++){const local=await startDesktopServer({assets,upstream,port:0,fetcher});t.after(()=>local.close());clients.push({local,cookies:'',id:randomUUID(),sequence:0})}
 async function api(client,path,body){const response=await fetch(client.local.origin+'/api/'+path,{method:body?'POST':'GET',headers:{origin:client.local.origin,'content-type':'application/json',cookie:client.cookies},body:body?JSON.stringify(body):undefined});const set=response.headers.getSetCookie();if(set.length){assert.ok(set.every(c=>!c.includes('Secure')&&c.includes('HttpOnly')&&c.includes('SameSite=Strict')));client.cookies=set.map(c=>c.split(';')[0]).join('; ')}const data=await response.json();assert.ok(response.ok,JSON.stringify(data));return data}
 const [windows,linux]=clients,host=await api(windows,'campaigns',{name:'Cross-platform fleet',map:'verdant_strait',faction:'verdant',mode:'multiplayer'});assert.equal(host.transport,'http');
 assert.match(host.roomCode,/^[A-HJ-NP-Z2-9]{9}$/);const guest=await api(linux,'rooms/join',{code:host.roomCode});assert.equal(guest.campaignId,host.campaignId);assert.notEqual(windows.cookies,linux.cookies);
 for(const client of clients){const live=await api(client,'live',{clientId:client.id,connect:true});assert.equal(live.view.id,host.campaignId);assert.equal(live.view.seatId,client===windows?'seat-1':'seat-2');const result=await api(client,'command',{clientId:client.id,command:{id:randomUUID(),sequence:++client.sequence,contentVersion:CONTENT_VERSION,payload:{type:'ready',ready:true}}});assert.equal(result.result.accepted,true)}
 const started=await api(windows,'command',{clientId:windows.id,command:{id:randomUUID(),sequence:++windows.sequence,contentVersion:CONTENT_VERSION,payload:{type:'start'}}});assert.equal(started.result.accepted,true);
 assert.equal((await api(linux,'live',{clientId:linux.id})).view.status,'running');assert.equal((await api(windows,'live',{clientId:windows.id})).view.status,'running');
 const evil=await fetch(windows.local.origin+'/api/command',{method:'POST',headers:{origin:'https://evil.test'},body:'{}'});assert.equal(evil.status,403);
 const html=await fetch(windows.local.origin+'/');assert.match(await html.text(),/Local game/);assert.match(html.headers.get('content-security-policy'),/object-src 'none'/);
 const leak=await fetch(windows.local.origin+'/%2e%2e%2fpackage.json');assert.equal(leak.status,403);
});
test('GitHub updates download in the background and only install after an explicit ready request',async()=>{
 const updater=new EventEmitter();let checks=0,installs=0;updater.checkForUpdates=async()=>{checks++;updater.emit('checking-for-update');updater.emit('update-available',{version:'0.3.1'});return {}};updater.quitAndInstall=()=>installs++;
 const states=[],updates=configureUpdates(updater,{version:'0.3.0',packaged:true,onState:s=>states.push(s)});assert.equal(updater.autoDownload,true);assert.equal(updater.autoInstallOnAppQuit,false);updates.install();assert.equal(installs,0);await updates.check();assert.equal(checks,1);assert.equal(updates.state().status,'downloading');await updates.check();assert.equal(checks,1);updates.install();assert.equal(installs,0);updater.emit('download-progress',{percent:55.8});assert.equal(updates.state().progress,55);updater.emit('update-downloaded',{version:'0.3.1'});updates.install();assert.equal(installs,1);assert.equal(updates.state().status,'ready');assert.equal(states.at(-1).nextVersion,'0.3.1');
 updater.emit('error',new Error('secret network diagnostic'));assert.equal(updates.state().status,'error');assert.ok(!updates.state().error.includes('secret'));
});
test('desktop external navigation accepts only the intended protocols and hosts',()=>{
 assert.equal(trustedExternal('https://github.com/0xMasharipov/Petunya-Dominion/releases/latest'),'https://github.com/0xMasharipov/Petunya-Dominion/releases/latest');for(const url of ['javascript:alert(1)','file:///etc/passwd','https://github.com.evil.test/'])assert.equal(trustedExternal(url),null);
});

test('startup retries transient network failures but preserves fatal errors and closed windows',async()=>{
 const {loadLocalGame}=await import('../apps/desktop/src/startup.mjs');let calls=0;const waits=[],retries=[];
 const window={isDestroyed:()=>false,loadURL:async url=>{assert.equal(url,'http://127.0.0.1:43437/');if(++calls<3)throw Object.assign(new Error('Network Service restarted'),{errno:-2})}};
 assert.deepEqual(await loadLocalGame(window,'http://127.0.0.1:43437/',{wait:async ms=>waits.push(ms),onRetry:r=>retries.push(r)}),{attempts:3});assert.deepEqual(waits,[250,750]);assert.equal(retries.length,2);
 const fatal=Object.assign(new Error('Access denied'),{errno:-10});await assert.rejects(loadLocalGame({isDestroyed:()=>false,loadURL:async()=>{throw fatal}},'local',{wait:async()=>assert.fail('Fatal errors must not retry')}),error=>error===fatal);
 calls=0;const persistent=Object.assign(new Error('Persistent failure'),{errno:-2});await assert.rejects(loadLocalGame({isDestroyed:()=>false,loadURL:async()=>{calls++;throw persistent}},'local',{wait:async()=>{}}),error=>error===persistent);assert.equal(calls,4);
 await assert.rejects(loadLocalGame({isDestroyed:()=>true,loadURL:async()=>assert.fail('Closed window must not load')},'local'),/closed during startup/);
});
test('Linux network compatibility preserves other features and does not disable the sandbox',async()=>{
 const {configureNetworkCompatibility,isNetworkFailure}=await import('../apps/desktop/src/startup.mjs'),switches=new Map([['enable-features','ExistingFeature']]),commandLine={getSwitchValue:key=>switches.get(key)??'',appendSwitch:(key,value)=>switches.set(key,value)};
 assert.equal(configureNetworkCompatibility(commandLine,{platform:'linux',argv:[]}),false);assert.equal(configureNetworkCompatibility(commandLine,{platform:'win32',argv:['--petunya-network-compatibility']}),false);
 assert.equal(configureNetworkCompatibility(commandLine,{platform:'linux',argv:['--petunya-network-compatibility']}),true);assert.equal(switches.get('enable-features'),'ExistingFeature,NetworkServiceInProcess2');assert.equal(switches.has('no-sandbox'),false);
 assert.equal(isNetworkFailure({type:'Utility',name:'Network Service',reason:'crashed'}),true);assert.equal(isNetworkFailure({type:'Utility',serviceName:'network.mojom.NetworkService',reason:'launch-failed'}),true);assert.equal(isNetworkFailure({type:'GPU',reason:'crashed'}),false);assert.equal(isNetworkFailure({type:'Utility',name:'Network Service',reason:'clean-exit'}),false);
});

test('a navigation left pending by a dead network helper times out and stops after bounded retries',async()=>{
 const {loadLocalGame}=await import('../apps/desktop/src/startup.mjs');let loads=0,stops=0;
 const window={isDestroyed:()=>false,loadURL:()=>{loads++;return new Promise(()=>{})},webContents:{stop:()=>stops++}};
 await assert.rejects(loadLocalGame(window,'http://127.0.0.1/',{timeoutMs:2,wait:async()=>{}}),/navigation timed out/);assert.equal(loads,4);assert.equal(stops,4);
});

test('the universal Mac installer has native packaging and ad-hoc builds use manual updates',async()=>{
 const {readFile}=await import('node:fs/promises'),{supportsAutomaticUpdates}=await import('../apps/desktop/src/releases.mjs'),config=JSON.parse(await readFile('packaging/electron-builder.json','utf8'));
 assert.deepEqual(config.mac.target,[{target:'dmg',arch:['universal']}]);assert.equal(config.mac.identity,'-');assert.equal(config.mac.hardenedRuntime,false);assert.equal(config.mac.notarize,false);assert.match(config.mac.artifactName,/macOS-\$\{arch\}/);assert.ok(config.dmg.contents.some(c=>c.path==='/Applications'));
 assert.equal(supportsAutomaticUpdates('darwin'),false);assert.equal(supportsAutomaticUpdates('win32'),true);assert.equal(supportsAutomaticUpdates('linux'),false);assert.equal(supportsAutomaticUpdates('linux','/game.AppImage'),true);
 const updater=new EventEmitter();let checks=0;updater.checkForUpdates=()=>checks++;const updates=configureUpdates(updater,{version:'0.4.6',packaged:true,supported:supportsAutomaticUpdates('darwin')});await updates.check();assert.equal(checks,0);assert.equal(updates.state().status,'manual');
});

test('builds without automatic updates announce a newer release once and ignore older or malformed tags',async()=>{
 const {newerVersion,latestRelease}=await import('../apps/desktop/src/releases.mjs');
 assert.equal(newerVersion('0.4.9','0.4.8'),true);assert.equal(newerVersion('v0.10.0','0.9.9'),true);assert.equal(newerVersion('0.4.8','0.4.8'),false);assert.equal(newerVersion('0.4.7','0.4.8'),false);assert.equal(newerVersion('latest','0.4.8'),false);assert.equal(newerVersion('1.0.0-beta','0.4.8'),false);
 assert.equal(await latestRelease(async url=>{assert.equal(new URL(url).hostname,'api.github.com');return {ok:true,json:async()=>({tag_name:'v0.5.0'})}}),'0.5.0');await assert.rejects(latestRelease(async()=>({ok:false})));
 const updater=new EventEmitter();let checks=0,next='0.4.8';updater.checkForUpdates=()=>checks++;const states=[],updates=configureUpdates(updater,{version:'0.4.8',packaged:true,supported:false,latest:async()=>next,onState:s=>states.push(s)});
 await updates.check();assert.equal(updates.state().status,'manual');next='0.5.0';await updates.check();await updates.check();assert.equal(checks,0);assert.equal(states.length,1);assert.deepEqual({status:updates.state().status,nextVersion:updates.state().nextVersion},{status:'available',nextVersion:'0.5.0'});
 const offline=configureUpdates(new EventEmitter(),{version:'0.4.8',packaged:true,supported:false,latest:async()=>{throw new Error('offline')}});await offline.check();assert.equal(offline.state().status,'manual');
});
