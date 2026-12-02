/** Optional roadside lanterns repeat every fourth tile, independently of drag direction. */
export const ROAD_LIGHT_COST={gold:8,planks:1} as const;
export const roadLightAt=(point:{x:number;y:number})=>(point.x+point.y)%4===0;
