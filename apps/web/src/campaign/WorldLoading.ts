import * as THREE from 'three';
import type {LoadProgress} from './loading.ts';
/** Tracks actual Three.js requests; optional assets report failures and retain their procedural fallback. */
export class WorldLoading {
 readonly manager=new THREE.LoadingManager();private busy=false;private loaded=0;private total=0;private failures:string[]=[];private waiters:(()=>void)[]=[];
 constructor(private notify:(progress:LoadProgress)=>void){this.manager.onStart=()=>{this.busy=true};this.manager.onProgress=(_url,loaded,total)=>{this.loaded=loaded;this.total=total;this.emit('assets')};this.manager.onError=url=>{this.failures.push(url);this.emit('assets')};this.manager.onLoad=()=>{this.busy=false;for(const resolve of this.waiters.splice(0))resolve()}}
 emit(stage:LoadProgress['stage']){this.notify({stage,loaded:this.loaded,total:this.total,failed:[...this.failures]})}
 wait(){return this.busy?new Promise<void>(resolve=>this.waiters.push(resolve)):Promise.resolve()}
}
