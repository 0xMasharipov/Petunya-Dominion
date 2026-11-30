export type LoadStage='connect'|'terrain'|'assets'|'prepare'|'ready'|'error';
export interface LoadProgress{stage:LoadStage;loaded:number;total:number;failed:string[]}
export const initialLoad:LoadProgress={stage:'connect',loaded:0,total:0,failed:[]};
export const LOAD_STAGES:Exclude<LoadStage,'error'>[]=['connect','terrain','assets','prepare','ready'];
export function loadPercent(p:LoadProgress){if(p.stage==='error')return 0;return p.stage==='ready'?100:p.stage==='prepare'?90:p.stage==='assets'?35+(p.total?Math.min(1,p.loaded/p.total)*45:0):p.stage==='terrain'?18:0}
export function nextPaint(){return new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))}
