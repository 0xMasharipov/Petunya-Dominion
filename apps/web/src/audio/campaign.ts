import {UNITS} from '../../../../packages/content/src/index.ts';
import type {PlayerView} from '../../../../packages/simulation/src/types.ts';
import {UNIT_SOUNDS,eventSound,unitSoundClass,type AudioId} from './catalog.ts';
type Unit=PlayerView['units'][number];
export const hasActiveFestival=(view:PlayerView)=>!!view.world?.unrest?.some(u=>(u.festivalUntil??0)>view.time&&view.settlements.some(s=>s.id===u.settlementId&&s.nationId===view.nation.id));
const sounds=(unit:Unit)=>UNIT_SOUNDS[unitSoundClass(unit.kind,!!UNITS[unit.kind]?.ship)];
/** Events announced together are limited so that a busy tick stays legible. */
export const MAX_EVENT_CUES=2;
export class CampaignSoundObserver {
  private previous:PlayerView|null=null;
  private marchAt=-Infinity;
  private lifeAt=-Infinity;
  /** emit plays an effect; combat reports fighting near the player's focus so that the ambience can follow it. */
  update(view:PlayerView,selected:string[],emit:(id:AudioId)=>void,combat:()=>void=()=>{}) {
    const previous=this.previous;this.previous=view;
    // Initial snapshots and long reconnect gaps establish a baseline, without replaying old events.
    if(!previous||previous.id!==view.id||view.tick<previous.tick||view.time-previous.time>15){this.marchAt=-Infinity;this.lifeAt=view.time;return;}
    if(view.tick===previous.tick)return;
    const known=new Set(previous.events.map(event=>event.id)),announced=new Set<AudioId>();
    for(const event of view.events){
      if(known.has(event.id)||announced.size>=MAX_EVENT_CUES)continue;
      const sound=eventSound(event.key);if(sound&&!announced.has(sound)){announced.add(sound);emit(sound);}
    }
    if(view.status==='finished'&&previous.status!=='finished')emit(view.winner&&view.winner!==view.nation.id?'defeat':'victory');
    if(view.status!=='running')return;
    if(view.time-this.lifeAt>=(hasActiveFestival(view)?26:55)){
      this.lifeAt=view.time;if(hasActiveFestival(view))emit('parade_steps');else if(view.buildings.filter(b=>b.nationId===view.nation.id&&b.kind==='residence'&&b.residents>0).reduce((sum,b)=>sum+b.residents,0)>=12&&!view.nation.wars?.length)emit('children_play');
    }
    const priorBuildings=new Map(previous.buildings.map(building=>[building.id,building]));
    if(view.buildings.some(building=>building.nationId===view.nation.id&&!building.construction&&priorBuildings.get(building.id)?.construction))emit('build_complete');
    const focus=view.units.find(unit=>selected.includes(unit.id))??view.settlements[0]??view.units.find(unit=>unit.nationId===view.nation.id);
    const near=(point:{x:number;y:number})=>!!focus&&Math.hypot(point.x-focus.x,point.y-focus.y)<100;
    const oldUnits=new Map(previous.units.map(unit=>[unit.id,unit]));
    const damaged=view.units.filter(unit=>near(unit)&&unit.health<(oldUnits.get(unit.id)?.health??unit.health));
    if(damaged.length){
      // The report belongs to whoever is firing: the closest hostile company to the first one hit.
      const victim=damaged[0],hostile=view.units.filter(unit=>unit.nationId!==victim.nationId).sort((a,b)=>Math.hypot(a.x-victim.x,a.y-victim.y)-Math.hypot(b.x-victim.x,b.y-victim.y))[0];
      const shooter=hostile&&Math.hypot(hostile.x-victim.x,hostile.y-victim.y)<60?hostile:victim,fire=sounds(shooter).fire;
      emit(fire==='cannon'&&damaged.filter(unit=>UNITS[unit.kind]?.ship).length>1?'broadside':fire);combat();
    }
    // A company of ours that was already badly hurt and is now gone has been destroyed; healthy ones have merely embarked or left sight.
    const present=new Set(view.units.map(unit=>unit.id));
    const fallen=previous.units.find(unit=>unit.nationId===view.nation.id&&!present.has(unit.id)&&unit.health<45);
    if(fallen&&!announced.has('ship_sunk'))emit(UNITS[fallen.kind]?.ship?'ship_sunk':'unit_lost');
    if(view.time-this.marchAt>=10){
      const moving=view.units.find(unit=>selected.includes(unit.id)&&unit.nationId===view.nation.id&&unit.orders.length&&Math.hypot(unit.x-(oldUnits.get(unit.id)?.x??unit.x),unit.y-(oldUnits.get(unit.id)?.y??unit.y))>.01);
      const sound=moving&&sounds(moving).move;
      if(sound){this.marchAt=view.time;emit(sound);}
    }
  }
}
