// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {CONTENT_VERSION,RULES_VERSION} from '../../../packages/content/src/index.ts';
import type {CampaignState} from '../../../packages/simulation/src/types.ts';

/** 0.9 adds optional buildings and road lights; 0.8 saves need no structural changes.
 * Upgrade in the loaded copy, then persist with the existing transaction/revision.
 * Older terrain/rules revisions remain unsupported.
 */
export function compatibleCampaign(state:CampaignState){
 if(state.config.contentVersion==='petunya-0.8.0'&&state.config.rulesVersion===6){
  state.config.contentVersion=CONTENT_VERSION;state.config.rulesVersion=RULES_VERSION;
 }
 return state.config.contentVersion===CONTENT_VERSION&&state.config.rulesVersion===RULES_VERSION;
}
