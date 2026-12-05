// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {ADULT_HEIGHT,METRES_PER_TILE} from './visualScale.ts';
export const FESTIVAL_PATH='/assets/festival/v1/';
export const CITIZEN_VARIANTS=['citizen_man','citizen_woman','festival-man','festival-woman','child-boy','child-girl'] as const;
export type CitizenKind=typeof CITIZEN_VARIANTS[number];
export const citizenHeight=(kind:CitizenKind)=>kind.startsWith('child-')?1.2/METRES_PER_TILE:ADULT_HEIGHT;
export const festivalAsset=(id:string)=>FESTIVAL_PATH+id+'.glb';
