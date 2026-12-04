// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
// Budget figures shared by the simulation and the treasury panel. Keep this free of simulation state imports.
import {SCALE,UNITS} from '../../content/src/index.ts';
import type {CompanyState,Finance,NationState} from './types.ts';

/** Gold per minute charged for each point of a working workshop's size, and the output it keeps. */
export const BUSINESS_TAX={none:{rate:0,output:1},light:{rate:.5,output:.97},standard:{rate:1,output:.92},heavy:{rate:1.75,output:.8}} as const;
/** Wage multiplier and the morale a company gains or loses each second on that pay. */
export const ARMY_PAY={low:{wage:.6,morale:-.05},normal:{wage:1,morale:.02},generous:{wage:1.5,morale:.1}} as const;
export const LOW_PAY_MORALE_FLOOR=40,UNPAID_MORALE=-.3;
export const LEVY_SECONDS=300,LEVY_COOLDOWN=900,LEVY_SATISFACTION=-12;
export const STIMULUS_SECONDS=300,STIMULUS_SATISFACTION=10;
export const MINT_COOLDOWN=600,MINT_INFLATION=150,MAX_INFLATION=500;
/** Inflation is stored in permille above par and fades by this much each second. */
export const INFLATION_DECAY=.25;

export function emptyFinance():Finance{return {residenceTax:0,businessTax:0,production:0,tributeIn:0,upkeep:0,wages:0,tributeOut:0,net:0}}
export function inflationFactor(n:Pick<NationState,'inflation'>){return 1+(n.inflation??0)/1000}
/** Whole gold per minute before pay policy and inflation. Founding ships sail unpaid until a port exists. */
export function unitWage(u:Pick<CompanyState,'kind'|'founder'>){if(u.founder)return 0;const d=UNITS[u.kind];return d?Math.max(1,d.points):1}
/** The satisfaction every home gains or loses from the treasury's current measures. */
export function treasuryMood(n:NationState,time:number){
 const p=n.policy;
 return ((p?.levyUntil??0)>time?LEVY_SATISFACTION:0)+((p?.stimulusUntil??0)>time?STIMULUS_SATISFACTION:0)-Math.round((n.inflation??0)/40);
}
export function citizens(n:Pick<NationState,'population'>){return n.population.reduce((a,b)=>a+b,0)}
/** Fixed-point gold each one-time measure moves, so the panel can quote the same figure the command applies. */
export function levyYield(n:NationState){return Math.max(100*SCALE,n.taxIncome*4+citizens(n)*2*SCALE)}
export function stimulusCost(n:NationState){return Math.max(150,citizens(n)*3)*SCALE}
export function mintYield(n:NationState){return Math.max(200,citizens(n)*4)*SCALE}
