import {compatibleCampaign} from './campaign-compatibility.ts';
import {mkdir,readFile,rename,open} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import type {CampaignState} from '../../../packages/simulation/src/types.ts';
export interface Identity {hash:string;campaignId:string;seatId:string;kind:'session'|'recovery'|'invitation'|'room';expires:number|null;used:boolean}
export interface RecordState {snapshot:CampaignState;revision:number;journal:{ordinal:number;tick:number;command:unknown;seatId:string}[]}
export interface Repository {initialize():Promise<void>;list():Promise<{id:string;name:string}[]>;load(id:string):Promise<RecordState|null>;save(state:CampaignState,revision:number,entry?:{command:unknown;seatId:string}):Promise<number>;addIdentity(identity:Identity):Promise<void>;identity(hash:string):Promise<Identity|null>;claimInvitation(hash:string,session:Identity,recovery:Identity):Promise<boolean>;close():Promise<void>}
// Local development uses atomic rename and a single writer queue. Production uses PostgreSQL transactions.
export class FileRepository implements Repository {
 private tail:Promise<unknown>=Promise.resolve();private directory:string;constructor(directory:string){this.directory=directory}
 async initialize(){await mkdir(this.directory,{recursive:true})}
 private async document<T>(name:string,fallback:T):Promise<T>{try{return JSON.parse(await readFile(join(this.directory,name),'utf8'))}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return fallback;throw e}}
 private async write(name:string,data:unknown){const path=join(this.directory,name),tmp=path+'.tmp';await mkdir(dirname(path),{recursive:true});const handle=await open(tmp,'w',0o600);try{await handle.writeFile(JSON.stringify(data));await handle.sync()}finally{await handle.close()}await rename(tmp,path);
  // Windows rejects fsync on directory handles; file data was synced before rename.
  if(process.platform==='win32')return;
  const directory=await open(dirname(path),'r');try{await directory.sync()}finally{await directory.close()}}
 private serial<T>(fn:()=>Promise<T>):Promise<T>{const p=this.tail.then(fn);this.tail=p.catch(()=>{});return p}
 async list(){return this.document<{id:string;name:string}[]>('index.json',[])}
 async load(id:string){const record=await this.document<RecordState|null>(id+'.json',null);if(record)compatibleCampaign(record.snapshot);return record}
 async save(state:CampaignState,revision:number,entry?:{command:unknown;seatId:string}) {return this.serial(async()=>{const old=await this.load(state.id);if((old?.revision??0)!==revision)throw new Error('Persistence revision conflict');const journal=old?.journal??[];if(entry)journal.push({ordinal:journal.length+1,tick:state.tick,...entry});await this.write(state.id+'.json',{snapshot:state,revision:revision+1,journal});const index=await this.list();if(!index.some(c=>c.id===state.id)){index.push({id:state.id,name:state.name});await this.write('index.json',index)}return revision+1})}
 async addIdentity(identity:Identity){return this.serial(async()=>{const all=await this.document<Record<string,Identity>>('identities.json',{});all[identity.hash]=identity;await this.write('identities.json',all)})}
 async identity(hash:string){return (await this.document<Record<string,Identity>>('identities.json',{}))[hash]??null}
 async claimInvitation(hash:string,session:Identity,recovery:Identity){return this.serial(async()=>{const all=await this.document<Record<string,Identity>>('identities.json',{}),v=all[hash];if(!v||v.kind!=='invitation'||v.used||v.expires!==null&&v.expires<Date.now()||Object.values(all).some(i=>i.kind==='invitation'&&i.used&&i.campaignId===v.campaignId&&i.seatId===v.seatId))return false;v.used=true;all[session.hash]=session;all[recovery.hash]=recovery;await this.write('identities.json',all);return true})}
 async close(){await this.tail}
}
interface QueryResult {rows:any[];rowCount:number|null}
interface QueryClient {query(sql:string,values?:unknown[]):Promise<QueryResult>;release():void}
interface PoolLike {query(sql:string,values?:unknown[]):Promise<QueryResult>;connect():Promise<QueryClient>;end():Promise<void>}
export class PostgresRepository implements Repository {
 private pool:PoolLike;
 constructor(pool:PoolLike){this.pool=pool}
 async initialize(){await this.pool.query(`CREATE TABLE IF NOT EXISTS campaigns (id text PRIMARY KEY,name text NOT NULL,revision bigint NOT NULL,snapshot jsonb NOT NULL,updated_at timestamptz NOT NULL DEFAULT now()); CREATE TABLE IF NOT EXISTS command_journal (campaign_id text NOT NULL REFERENCES campaigns(id),ordinal bigint NOT NULL,tick bigint NOT NULL,seat_id text NOT NULL,command jsonb NOT NULL,PRIMARY KEY(campaign_id,ordinal)); CREATE TABLE IF NOT EXISTS identities(hash text PRIMARY KEY,campaign_id text NOT NULL REFERENCES campaigns(id),seat_id text NOT NULL,kind text NOT NULL,expires bigint,used boolean NOT NULL DEFAULT false); CREATE TABLE IF NOT EXISTS financial_ledger(campaign_id text NOT NULL REFERENCES campaigns(id),id text NOT NULL,entry jsonb NOT NULL,PRIMARY KEY(campaign_id,id));`)}
 async list(){return (await this.pool.query('SELECT id,name FROM campaigns ORDER BY updated_at DESC')).rows}
 async load(id:string):Promise<RecordState|null>{const r=(await this.pool.query('SELECT snapshot,revision FROM campaigns WHERE id=$1',[id])).rows[0];if(r)compatibleCampaign(r.snapshot);return r?{snapshot:r.snapshot,revision:Number(r.revision),journal:[]}:null}
 async save(state:CampaignState,revision:number,entry?:{command:unknown;seatId:string}) {const client=await this.pool.connect();try{await client.query('BEGIN');if(revision===0)await client.query('INSERT INTO campaigns(id,name,revision,snapshot) VALUES($1,$2,1,$3)',[state.id,state.name,JSON.stringify(state)]);else{const updated=await client.query('UPDATE campaigns SET revision=revision+1,snapshot=$1,updated_at=now() WHERE id=$2 AND revision=$3',[JSON.stringify(state),state.id,revision]);if(updated.rowCount!==1)throw new Error('Persistence revision conflict')}
 if(entry)await client.query('INSERT INTO command_journal(campaign_id,ordinal,tick,seat_id,command) VALUES($1,$2,$3,$4,$5)',[state.id,revision+1,state.tick,entry.seatId,JSON.stringify(entry.command)]);
 for(const e of state.ledger)await client.query('INSERT INTO financial_ledger(campaign_id,id,entry) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[state.id,e.id,JSON.stringify(e)]);
 await client.query('COMMIT');return revision+1}catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}}
 async addIdentity(i:Identity){await this.pool.query('INSERT INTO identities(hash,campaign_id,seat_id,kind,expires,used) VALUES($1,$2,$3,$4,$5,$6)',[i.hash,i.campaignId,i.seatId,i.kind,i.expires,i.used])}
 async identity(hash:string):Promise<Identity|null>{const r=(await this.pool.query('SELECT * FROM identities WHERE hash=$1',[hash])).rows[0];return r?{hash:r.hash,campaignId:r.campaign_id,seatId:r.seat_id,kind:r.kind,expires:r.expires===null?null:Number(r.expires),used:r.used}:null}
 async claimInvitation(hash:string,session:Identity,recovery:Identity){const c=await this.pool.connect();try{await c.query('BEGIN');await c.query('SELECT id FROM campaigns WHERE id=$1 FOR UPDATE',[session.campaignId]);const used=await c.query("SELECT hash FROM identities WHERE campaign_id=$1 AND seat_id=$2 AND kind='invitation' AND used=true",[session.campaignId,session.seatId]);if(used.rowCount){await c.query('ROLLBACK');return false}const r=await c.query("UPDATE identities SET used=true WHERE hash=$1 AND kind='invitation' AND used=false AND (expires IS NULL OR expires>$2) RETURNING hash",[hash,Date.now()]);if(r.rowCount!==1){await c.query('ROLLBACK');return false}for(const i of [session,recovery])await c.query('INSERT INTO identities(hash,campaign_id,seat_id,kind,expires,used) VALUES($1,$2,$3,$4,$5,false)',[i.hash,i.campaignId,i.seatId,i.kind,i.expires]);await c.query('COMMIT');return true}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}
 async close(){await this.pool.end()}
}
export async function repository():Promise<Repository>{if(process.env.DATABASE_URL){const packageName='pg';const {Pool}=await import(packageName);return new PostgresRepository(new Pool({connectionString:process.env.DATABASE_URL,max:4}))}if(process.env.NODE_ENV==='production')throw new Error('DATABASE_URL is required in production');return new FileRepository(process.env.DATA_DIR??join(process.cwd(),'.data'))}
