export type AnimalKind='sheep'|'cow'|'horse';
export const FARM_ANIMALS:Record<string,{kind:AnimalKind;high:number;low:number;width:number;depth:number}>={
 sheep_farm:{kind:'sheep',high:3,low:2,width:.62,depth:.85},
 cattle_farm:{kind:'cow',high:3,low:1,width:.9,depth:1.1},
 stables:{kind:'horse',high:2,low:1,width:.85,depth:1.2}
};
export const ANIMAL_BOUNDS:Record<AnimalKind,{width:number;depth:number}>=Object.fromEntries(Object.values(FARM_ANIMALS).map(x=>[x.kind,{width:x.width,depth:x.depth}])) as Record<AnimalKind,{width:number;depth:number}>;
