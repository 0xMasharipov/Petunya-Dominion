import dominion from './assets/dominion-models.json' with {type:'json'};
import portraits from './assets/construction-art.json' with {type:'json'};
/** Every current kind has a dedicated portrait; retired or unknown kinds retain family fallbacks. */
export const CONSTRUCTION_FAMILIES=['cottage','townhouse','town-hall','palace','market','warehouse','harbor','farm','lumber','quarry','windmill','bakery','barracks','watchtower','school','hospital'] as const;
export const NAVIGATION_ICONS=['build','needs','research','trade','diplomacy','finance','army','events'] as const;
export type NavigationIcon=typeof NAVIGATION_ICONS[number];
export type ConstructionFamily=typeof CONSTRUCTION_FAMILIES[number];
const families:Record<string,ConstructionFamily>={lighthouse:'watchtower',granary:'warehouse',carpentry_workshop:'lumber',charcoal_kiln:'bakery',observatory:'school',public_bathhouse:'hospital',town_hall:'town-hall',palace:'palace',marketplace:'market',general_store:'market',warehouse:'warehouse',freight_depot:'warehouse',customs_house:'harbor',trading_harbor:'harbor',shipyard:'harbor',repair_dock:'harbor',fishing_hut:'harbor',pier:'harbor',lumber_camp:'lumber',sawmill:'lumber',flour_mill:'windmill',bakery:'bakery',fire_station:'school',police_station:'barracks',barracks:'barracks',watchtower:'watchtower',frontier_outpost:'watchtower',coastal_battery:'watchtower',gatehouse:'watchtower',stone_wall:'watchtower',school:'school',university:'school',hospital:'hospital',apothecary:'hospital',bank:'town-hall',parliament:'palace',tavern:'market',chapel:'school',garden:'farm',plaza:'town-hall',statue:'town-hall',fountain:'town-hall',town_square:'town-hall',hedge:'farm',well:'farm',flagpole:'town-hall'};
export function constructionFamily(kind:string,level=1):ConstructionFamily{
 if(kind==='residence')return level>1?'townhouse':'cottage';if(families[kind])return families[kind];
 if(/mine|quarry|pit/.test(kind))return 'quarry';if(/farm|ranch|plantation|orchard|fish|pasture/.test(kind))return 'farm';
 if(/road|bridge|rail|depot|store/.test(kind))return 'warehouse';return 'lumber';
}
const bespoke=new Set(['lighthouse','granary','carpentry_workshop','charcoal_kiln','observatory','public_bathhouse','gold_mine','gem_mine']);
export const constructionImage=(kind:string,level=1)=>kind==='government_agency'?`/assets/government-agency/v1/portrait-${Math.min(3,Math.max(1,level))}.webp`:(dominion.portraits as Record<string,string[]>)[kind]?.[Math.min(2,Math.max(0,level-1))]??(portraits as Record<string,string>)[kind]??(bespoke.has(kind)?`/assets/realm/v1/${kind.replaceAll('_','-')}.png`:`/assets/campaign/construction/${constructionFamily(kind,level)}-v2.png`);
export const navigationImage=(kind:NavigationIcon)=>`/assets/campaign/navigation/${kind}-v2.png`;
