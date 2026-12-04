// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {SCALE} from '../../content/src/index.ts';
import {requireRule} from './commerce.ts';
import {event,ledger} from './state.ts';
import {ARMY_PAY,INFLATION_DECAY,LEVY_COOLDOWN,LEVY_SECONDS,LOW_PAY_MORALE_FLOOR,MAX_INFLATION,MINT_COOLDOWN,MINT_INFLATION,STIMULUS_SECONDS,UNPAID_MORALE,citizens,inflationFactor,levyYield,mintYield,stimulusCost,unitWage} from './treasury-rules.ts';
import type {CampaignState,NationState} from './types.ts';
export * from './treasury-rules.ts';


/** One-time treasury measures. Runs inside the atomic command transaction. */
export function treasuryAction(s:CampaignState,n:NationState,action:'levy'|'stimulus'|'mint'){
 const p=n.policy??={};
 requireRule(Object.values(s.settlements).some(t=>t.nationId===n.id&&!t.occupiedBy),'error.owner');
 if(action==='levy'){
  requireRule((p.levyReadyAt??0)<=s.time,'error.cooldown');requireRule(citizens(n)>=20,'error.needs');
  const gold=levyYield(n);n.gold+=gold;p.levyUntil=s.time+LEVY_SECONDS;p.levyReadyAt=s.time+LEVY_COOLDOWN;
  ledger(s,'ledger.levy',[n.id],gold,'levy');event(s,'event.levy',[n.id],{gold:Math.floor(gold/SCALE)});
 }
 if(action==='stimulus'){
  requireRule((p.stimulusUntil??0)<=s.time,'error.cooldown');const cost=stimulusCost(n);requireRule(n.gold>=cost,'error.gold');
  n.gold-=cost;p.stimulusUntil=s.time+STIMULUS_SECONDS;
  ledger(s,'ledger.stimulus',[n.id],-cost,'stimulus');event(s,'event.stimulus',[n.id],{gold:Math.floor(cost/SCALE)});
 }
 if(action==='mint'){
  requireRule((p.mintReadyAt??0)<=s.time&&(n.inflation??0)+MINT_INFLATION<=MAX_INFLATION,'error.cooldown');
  const gold=mintYield(n);n.gold+=gold;n.inflation=(n.inflation??0)+MINT_INFLATION;p.mintReadyAt=s.time+MINT_COOLDOWN;
  ledger(s,'ledger.mint',[n.id],gold,'mint');event(s,'event.mint',[n.id],{gold:Math.floor(gold/SCALE)});
 }
}

/** Pays every company and crew once a second, then lets prices settle. Returns the wage bill per minute. */
export function payForces(s:CampaignState,n:NationState){
 const pay=ARMY_PAY[n.armyPay??'normal'],units=Object.values(s.units).filter(u=>u.nationId===n.id&&unitWage(u)>0);
 const perMinute=Math.round(units.reduce((sum,u)=>sum+unitWage(u),0)*pay.wage*inflationFactor(n)*SCALE),due=Math.floor(perMinute/60),p=n.policy??={};
 const paid=n.gold>=due;
 if(paid){n.gold-=due;if(p.unpaid)delete p.unpaid}
 else if(units.length&&!p.unpaid){p.unpaid=true;event(s,'event.wages_unpaid',[n.id])}
 for(const u of units){
  const change=paid?pay.morale:UNPAID_MORALE;
  if(change>0)u.morale=Math.min(100,u.morale+change);
  else if(change<0)u.morale=Math.max(paid?Math.min(u.morale,LOW_PAY_MORALE_FLOOR):0,u.morale+change);
 }
 if(n.inflation)n.inflation=Math.max(0,n.inflation-INFLATION_DECAY);
 return paid?perMinute:0;
}
