// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
/** Visual metres only: navigation, footprints and combat distances remain in tiles. */
export const METRES_PER_TILE=4;
export const ADULT_HEIGHT=1.75/METRES_PER_TILE;
export const MOUNTED_HEIGHT=2.8/METRES_PER_TILE;
export const ARTILLERY_BOUNDS={width:1.9/METRES_PER_TILE,length:4.4/METRES_PER_TILE};
/** Curated roof/spire heights keep broad imported bases from making oversized buildings. */
export const BUILDING_HEIGHTS:Record<string,number>={
 'half-timbered-townhouse':1.55,'tall-half-timbered-house':2.15,'alpine-tavern-inn':2.05,'coral-townhouse':2.85,
 'historic-town-hall':4.4,'clocktower-courtyard-academy':4.7,'cologne-cathedral':7.8,'ornate-gothic-cathedral':5.8,
 'white-clocktower-town-hall':2.7,'ottoman-mosque':6.5,'ivory-and-gold-temple':6.5,'blue-and-gold-domed-pavilion':2.6,
 'stonekeep-castle':3.2,'domed-gothic-cathedral':5.7,'village-forge':1.6,'thatched-livestock-pen':1.05,
 'storage-shack':1.4,'brick-factory':2.7,'timber-stone-well':.8,'merchant-stall':.95,
 'timber-barn':1.8,'mine-entrance':1.5,'industrial-factory':3.1,'steamworks-terminal':2.5,'signal-station':2.6,'fleur-belfry':2.7,
 'lioncrest-manor':3.6,'market-arcade':1.8,'market-square':1.6
};
