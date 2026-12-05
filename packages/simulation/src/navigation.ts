import {campaignLakes,lakeAt,lakeDistance} from '../../content/src/lakes.ts';
import {mountainImpassable} from '../../content/src/mountains.ts';
import {BUILDINGS,UNITS} from '../../content/src/index.ts';
import {isLand,MAP_WIDTH,type Point} from '../../content/src/maps.ts';
import type {CampaignState,CompanyState} from './types.ts';
import {permission,dimensions} from './visibility.ts';
export function territoryOwner(s:CampaignState,p:Point):string|null {
 if(!isLand(s.config.map,p.x,p.y))return null;
 for(const t of Object.values(s.settlements))if(Math.hypot(t.x-p.x,t.y-p.y)<=t.claimRadius)return t.occupiedBy??t.nationId;
 for(const b of Object.values(s.buildings))if(['frontier_outpost','warehouse'].includes(b.kind)&&b.enabled&&!s.settlements[b.settlementId]?.occupiedBy&&!b.construction&&b.health>0&&isLand(s.config.map,b.x,b.y)&&Math.hypot(b.x-p.x,b.y-p.y)<=32)return b.nationId;
 return null;
}
export function canTravel(s:CampaignState,u:CompanyState,p:Point) {
 if(!UNITS[u.kind]?.ship&&(mountainImpassable(s.config.map,p,2)||lakeAt(campaignLakes(s.config),p)))return false;
 const owner=territoryOwner(s,p);if(!owner||owner===u.nationId)return true;
 const nation=s.nations[u.nationId],commercial=u.kind==='caravan'||!!UNITS[u.kind]?.cargo;
 if(nation.wars.includes(owner))return !commercial&&s.time>=1800;
 if(commercial&&u.contractId){const c=s.contracts[u.contractId];if(c&&[c.proposal.from,c.proposal.to].includes(owner))return true}
 return permission(s,u.nationId,owner,commercial?'civilian_passage':'military_passage');
}
export function blockedNavigation(s:CampaignState,u:CompanyState,target:Point):Set<number> {
 const blocked=new Set<number>();if(UNITS[u.kind]?.ship)return blocked;const goal=Math.floor(target.y/8)*(MAP_WIDTH/8)+Math.floor(target.x/8);
 for(const b of Object.values(s.buildings)){if(['dirt_road','paved_road','cobblestone_road','concrete_road','railway','garden','plaza','gatehouse','town_square','bazaar_square','hedge','flowering_bush'].includes(b.kind)||b.health<=0)continue;const [w,h]=dimensions(b);for(let y=Math.floor(b.y/8);y<=Math.floor((b.y+h)/8);y++)for(let x=Math.floor(b.x/8);x<=Math.floor((b.x+w)/8);x++){const px=x*8+4,py=y*8+4,id=y*(MAP_WIDTH/8)+x;if(id!==goal&&px>=b.x&&px<b.x+w&&py>=b.y&&py<b.y+h)blocked.add(id)}}
 // Land companies march around a lake rather than through it.
 for(const lake of campaignLakes(s.config))for(let y=Math.floor((lake.y-lake.radius*1.4)/8);y<=Math.floor((lake.y+lake.radius*1.4)/8);y++)for(let x=Math.floor((lake.x-lake.radius*1.4)/8);x<=Math.floor((lake.x+lake.radius*1.4)/8);x++){const id=y*(MAP_WIDTH/8)+x;if(id!==goal&&lakeDistance(lake,x*8+4,y*8+4)<0)blocked.add(id)}
 for(const t of Object.values(s.settlements)){if(t.nationId===u.nationId||canTravel(s,u,t))continue;for(let y=Math.floor((t.y-t.claimRadius)/8);y<=Math.floor((t.y+t.claimRadius)/8);y++)for(let x=Math.floor((t.x-t.claimRadius)/8);x<=Math.floor((t.x+t.claimRadius)/8);x++)if(Math.hypot(x*8+4-t.x,y*8+4-t.y)<=t.claimRadius)blocked.add(y*(MAP_WIDTH/8)+x)}
 return blocked;
}
