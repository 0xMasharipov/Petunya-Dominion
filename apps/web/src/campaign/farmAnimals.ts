export type AnimalKind='sheep'|'cow'|'horse'|'llama'|'pig';
/**
 * Footprints in tiles. Animals are drawn a little larger than life beside the villagers so that they still read
 * from the usual camera height, but every one of them is well under half the width of a cottage.
 */
export const FARM_ANIMALS:Record<string,{kind:AnimalKind;high:number;low:number;width:number;depth:number}>={
 sheep_farm:{kind:'sheep',high:4,low:2,width:.4,depth:.56},
 cattle_farm:{kind:'cow',high:4,low:2,width:.56,depth:.8},
 stables:{kind:'horse',high:3,low:1,width:.54,depth:.84}
};
/** Llamas and pigs only live wild; the penned kinds share their bounds with the wild herds. */
export const ANIMAL_BOUNDS:Record<AnimalKind,{width:number;depth:number}>={...Object.fromEntries(Object.values(FARM_ANIMALS).map(x=>[x.kind,{width:x.width,depth:x.depth}])),llama:{width:.46,depth:.64},pig:{width:.4,depth:.58}} as Record<AnimalKind,{width:number;depth:number}>;
