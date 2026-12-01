import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {startDesktopServer} from '../apps/desktop/src/server.mjs';
import {configureUpdates,invitationFromURL,trustedExternal} from '../apps/desktop/src/releases.mjs';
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
 const invite=await api(windows,'invitations',{seatId:'seat-2'}),guest=await api(linux,'join',{token:new URL(invite.url).searchParams.get('invite')});assert.equal(guest.campaignId,host.campaignId);assert.notEqual(windows.cookies,linux.cookies);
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
test('desktop invitations and external navigation accept only the intended protocols and hosts',()=>{
 const httpToken=randomUUID()+'.'+'x'.repeat(32);assert.equal(invitationFromURL('petunya://join?invite='+httpToken),httpToken);
 const token='abcDEF1234567890_';assert.equal(invitationFromURL('petunya://join?invite='+token),token);for(const url of ['https://evil.test/?invite='+token,'petunya://other?invite='+token,'petunya://join?invite=x'])assert.equal(invitationFromURL(url),null);
 assert.equal(trustedExternal('https://github.com/0xMasharipov/Petunya-Dominion/releases/latest'),'https://github.com/0xMasharipov/Petunya-Dominion/releases/latest');for(const url of ['javascript:alert(1)','file:///etc/passwd','https://github.com.evil.test/'])assert.equal(trustedExternal(url),null);
});
