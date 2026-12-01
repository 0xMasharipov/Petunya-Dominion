import {gzipSync,gunzipSync} from 'node:zlib';

export interface AtomicStore {
 read<T>(key:string):Promise<{value:T;revision:number}|null>;
 write<T>(key:string,value:T,revision:number):Promise<boolean>;
 allowCreation(ip:string):Promise<boolean>;
 allowJoin?(ip:string):Promise<boolean>;
}

const compareAndSet=`local v=tonumber(redis.call('HGET',KEYS[1],'revision') or '0')
if v~=tonumber(ARGV[1]) then return 0 end
redis.call('HSET',KEYS[1],'revision',v+1,'data',ARGV[2])
return 1`;

/** Durable shared state. A Lua compare-and-swap commits the simulation and identities together. */
export class RedisStore implements AtomicStore {
 constructor(private url=process.env.KV_REST_API_URL??process.env.UPSTASH_REDIS_REST_URL,private token=process.env.KV_REST_API_TOKEN??process.env.UPSTASH_REDIS_REST_TOKEN){}
 private async command(args:(string|number)[]){
  if(!this.url||!this.token)throw new Error('error.storage');
  const response=await fetch(this.url,{method:'POST',headers:{authorization:`Bearer ${this.token}`,'content-type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(8000),cache:'no-store'});
  if(!response.ok)throw new Error('error.storage');
  const body=await response.json() as {result?:unknown;error?:string};
  if(body.error)throw new Error('error.storage');return body.result;
 }
 async read<T>(key:string){
  const result=await this.command(['HMGET','petunya:v1:'+key,'revision','data']) as [string|null,string|null];
  if(result[0]===null||result[1]===null)return null;
  return {revision:Number(result[0]),value:JSON.parse(gunzipSync(Buffer.from(result[1],'base64')).toString('utf8')) as T};
 }
 async write<T>(key:string,value:T,revision:number){
  const data=gzipSync(JSON.stringify(value)).toString('base64');
  return await this.command(['EVAL',compareAndSet,1,'petunya:v1:'+key,revision,data])===1;
 }
 async allowJoin(ip:string){
  const result=await this.command(['EVAL',"local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],60) end; return n",1,'petunya:join:'+ip]);return Number(result)<=20;
 }
 async allowCreation(ip:string){
  const result=await this.command(['EVAL',"local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],3600) end; return n",1,'petunya:create:'+ip]);
  return Number(result)<=5;
 }
}
