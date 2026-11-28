import {SCALE,TECHNOLOGIES,type Goods} from './index.ts';
export type StartingResources='lean'|'standard'|'abundant';
export const STARTING_RESOURCES={lean:{en:'Lean supplies',tr:'Sınırlı erzak',multiplier:.5},standard:{en:'Standard supplies',tr:'Standart erzak',multiplier:1},abundant:{en:'Abundant supplies',tr:'Bol erzak',multiplier:2}} as const;
export function startingLoadout(age=1,resources:StartingResources='standard') {
 const multiplier=STARTING_RESOURCES[resources].multiplier;
 const goods:Goods={planks:400,logs:100,stone:100,clay:60,coal:80,bricks:120,grain:80,bread:80,fish:80,wool:40,tools:60};
 if(age>=2)Object.assign(goods,{iron:80,steel:60,garments:80,beer:60,glass:60,weapons:40});
 if(age>=3)Object.assign(goods,{copper:60,machinery:40,paper:80,medicine:60,newspapers:60,crude_oil:60,fuel:60});
 for(const good of Object.keys(goods) as (keyof Goods)[])goods[good]=Math.round(goods[good]!*multiplier)*SCALE;
 return {goods,gold:Math.round(6000*age*multiplier)*SCALE,research:30*age*SCALE,discoveries:TECHNOLOGIES.filter(t=>t.age<age).map(t=>t.id)};
}
