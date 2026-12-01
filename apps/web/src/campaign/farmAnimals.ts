export type AnimalKind='sheep'|'cow'|'horse'|'llama'|'pig';
export const FARM_ANIMALS:Record<string,{kind:AnimalKind;high:number;low:number;width:number;depth:number}>={
 sheep_farm:{kind:'sheep',high:3,low:2,width:.62,depth:.85},
 cattle_farm:{kind:'cow',high:3,low:1,width:.9,depth:1.1},
 stables:{kind:'horse',high:2,low:1,width:.85,depth:1.2}
};
/** Llamas and pigs only live wild; the penned kinds share their bounds with the wild herds. */
export const ANIMAL_BOUNDS:Record<AnimalKind,{width:number;depth:number}>={...Object.fromEntries(Object.values(FARM_ANIMALS).map(x=>[x.kind,{width:x.width,depth:x.depth}])),llama:{width:.7,depth:1.1},pig:{width:.6,depth:.95}} as Record<AnimalKind,{width:number;depth:number}>;
