export const CIVIC_PAVING={
 concrete:{name:{en:'Concrete courtyard',tr:'Beton avlu'},cost:{gold:180,stone:12,tools:2}},
 marble:{name:{en:'Marble courtyard',tr:'Mermer avlu'},cost:{gold:650,stone:20,gems:2}},
} as const;
export type CivicPaving=keyof typeof CIVIC_PAVING;
export const PAVED_CIVIC_BUILDINGS=['town_hall','palace','parliament','bank','university','world_fair','commercial_exchange','admiralty_exchange'];
