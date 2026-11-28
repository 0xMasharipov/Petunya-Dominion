import {decode,encode} from '../../../../packages/protocol/src/msgpack.ts';
import {api,ApiError} from './api.ts';

export type CampaignSocket=Pick<WebSocket,'binaryType'|'readyState'|'onopen'|'onmessage'|'onerror'|'onclose'|'send'|'close'>;

/** Same packets as the local WebSocket server, carried by short authoritative HTTP requests on Vercel. */
export class HttpCampaignSocket implements CampaignSocket {
 binaryType:BinaryType='arraybuffer';readyState:number=0;
 onopen:WebSocket['onopen']=null;onmessage:WebSocket['onmessage']=null;onerror:WebSocket['onerror']=null;onclose:WebSocket['onclose']=null;
 private clientId=crypto.randomUUID();private revision=0;private timer?:ReturnType<typeof setTimeout>;
 private tail:Promise<void>=Promise.resolve();
 constructor(){queueMicrotask(()=>{void this.start()});window.addEventListener('pagehide',this.pagehide)}
 private packet(value:unknown){this.onmessage?.call(this as unknown as WebSocket,new MessageEvent('message',{data:encode(value).buffer}))}
 private receive(result:any){
  if(this.readyState!==1)return;
  // A command and a poll may finish in reverse order. Results still settle, older views never roll state back.
  if(result.revision>this.revision){this.revision=result.revision;this.packet({type:'state',view:result.view})}
  if(result.result)this.packet({type:'result',result:result.result});
 }
 private async start(){
  try{
   const result=await api('live',{clientId:this.clientId,connect:true});
   if(this.readyState===3){void this.disconnect();return}
   this.readyState=1;this.onopen?.call(this as unknown as WebSocket,new Event('open'));
   // Initial sequence must arrive before hello triggers replay of pending commands.
   this.receive(result);this.packet({type:'hello',contentVersion:result.contentVersion});this.schedule();
  }catch(e){this.failed(e)}
 }
 private schedule(){if(this.readyState===1)this.timer=setTimeout(()=>{void this.poll()},1500)}
 private async poll(){try{const result=await api('live',{clientId:this.clientId});this.receive(result);this.schedule()}catch(e){this.failed(e)}}
 send(data:Parameters<WebSocket['send']>[0]){
  if(this.readyState!==1)throw new Error('disconnected');
  const bytes=data instanceof ArrayBuffer?new Uint8Array(data):data instanceof Uint8Array?data:null;
  if(!bytes)throw new Error('error.command');const command=decode(bytes);
  this.tail=this.tail.then(async()=>{if(this.readyState!==1)return;const result=await api('command',{clientId:this.clientId,command});this.receive(result)}).catch(e=>this.failed(e));
 }
 private failed(error:unknown){
  if(this.readyState===3)return;
  this.packet({type:'error',key:error instanceof Error?error.message:'serverUnavailable'});
  this.onerror?.call(this as unknown as WebSocket,new Event('error'));
  this.finish(error instanceof ApiError&&error.message==='error.owner'?4001:error instanceof ApiError&&['error.version','error.campaign_version'].includes(error.message)?4002:1006);
 }
 private disconnect(){return api('disconnect',{clientId:this.clientId},{keepalive:true}).catch(()=>{})}
 private pagehide=()=>this.close();
 private finish(code:number){this.readyState=3;clearTimeout(this.timer);window.removeEventListener('pagehide',this.pagehide);this.onclose?.call(this as unknown as WebSocket,new CloseEvent('close',{code}))}
 close(code=1000){if(this.readyState===3)return;const connected=this.readyState===1;this.finish(code);if(connected)void this.disconnect()}
}
