import {UNITS} from '../../../../packages/content/src/index.ts';
import type {PlayerView} from '../../../../packages/simulation/src/types.ts';
import type {AudioId} from './catalog.ts';
export class CampaignSoundObserver {
  private previous:PlayerView|null=null;
  private marchAt=-Infinity;
  update(view:PlayerView,selected:string[],emit:(id:AudioId)=>void) {
    const previous=this.previous;this.previous=view;
    // Initial snapshots and long reconnect gaps establish a baseline, without replaying old events.
    if(!previous||previous.id!==view.id||view.tick<previous.tick||view.time-previous.time>15){this.marchAt=-Infinity;return;}
    if(view.tick===previous.tick)return;
    const known=new Set(previous.events.map(event=>event.id));
    for(const event of view.events){
      if(known.has(event.id))continue;
      if(event.key==='event.research'||event.key==='event.age')emit('research');
      if(event.key==='event.contract_fulfilled'||event.key==='event.loan_repaid')emit('coins');
    }
    if(view.status==='finished'&&previous.status!=='finished')emit('victory');
    if(view.status!=='running')return;
    const priorBuildings=new Map(previous.buildings.map(building=>[building.id,building]));
    if(view.buildings.some(building=>building.nationId===view.nation.id&&!building.construction&&priorBuildings.get(building.id)?.construction))emit('build');
    const focus=view.units.find(unit=>selected.includes(unit.id))??view.settlements[0]??view.units.find(unit=>unit.nationId===view.nation.id);
    const near=(point:{x:number;y:number})=>!!focus&&Math.hypot(point.x-focus.x,point.y-focus.y)<100;
    const oldUnits=new Map(previous.units.map(unit=>[unit.id,unit]));
    const damaged=view.units.find(unit=>near(unit)&&unit.health<(oldUnits.get(unit.id)?.health??unit.health));
    if(damaged)emit(UNITS[damaged.kind]?.ship||damaged.kind.includes('artillery')?'cannon':'troop_attack');
    if(view.time-this.marchAt>=10){
      const moving=view.units.find(unit=>selected.includes(unit.id)&&unit.nationId===view.nation.id&&unit.kind!=='caravan'&&unit.orders.length&&Math.hypot(unit.x-(oldUnits.get(unit.id)?.x??unit.x),unit.y-(oldUnits.get(unit.id)?.y??unit.y))>.01);
      if(moving){this.marchAt=view.time;emit(UNITS[moving.kind]?.ship?'ship_move':'troop_march');}
    }
  }
}
