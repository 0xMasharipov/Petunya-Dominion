export class SpatialIndex<T extends {x:number;y:number}> {
 private cells=new Map<string,T[]>();constructor(private cellSize=32){}
 insert(value:T){const key=`${Math.floor(value.x/this.cellSize)},${Math.floor(value.y/this.cellSize)}`;let cell=this.cells.get(key);if(!cell){cell=[];this.cells.set(key,cell)}cell.push(value)}
 near(p:{x:number;y:number},radius:number):T[]{const out:T[]=[];for(let y=Math.floor((p.y-radius)/this.cellSize);y<=Math.floor((p.y+radius)/this.cellSize);y++)for(let x=Math.floor((p.x-radius)/this.cellSize);x<=Math.floor((p.x+radius)/this.cellSize);x++){const cell=this.cells.get(`${x},${y}`);if(cell)out.push(...cell)}return out}
}
