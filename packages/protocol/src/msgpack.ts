// MessagePack subset used by the game protocol: nil, booleans, numbers, UTF-8 strings, arrays and string-keyed maps.
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
export function encode(value:unknown):Uint8Array {
 const out:number[]=[];const bytes=(n:number,size:number)=>{for(let i=size-1;i>=0;i--)out.push(Math.floor(n/2**(i*8))&255)};
 function write(v:unknown,depth:number){if(depth>48)throw new Error('Message too deep');if(v===null||v===undefined){out.push(0xc0);return}if(typeof v==='boolean'){out.push(v?0xc3:0xc2);return}if(typeof v==='number'){if(!Number.isFinite(v))throw new Error('Invalid number');if(Number.isInteger(v)&&v>=0&&v<=0xffffffff){if(v<128)out.push(v);else if(v<=255)out.push(0xcc,v);else if(v<=65535){out.push(0xcd);bytes(v,2)}else{out.push(0xce);bytes(v,4)}}else{out.push(0xcb);const b=new Uint8Array(8);new DataView(b.buffer).setFloat64(0,v);out.push(...b)}return}
 if(typeof v==='string'){const b=encoder.encode(v);if(b.length<32)out.push(0xa0|b.length);else if(b.length<=255)out.push(0xd9,b.length);else if(b.length<=65535){out.push(0xda);bytes(b.length,2)}else{out.push(0xdb);bytes(b.length,4)}for(const x of b)out.push(x);return}
 if(Array.isArray(v)){if(v.length<16)out.push(0x90|v.length);else{out.push(0xdc);bytes(v.length,2)}v.forEach(x=>write(x,depth+1));return}
 if(typeof v==='object'){const entries=Object.entries(v as object).filter(([,v])=>v!==undefined);if(entries.length<16)out.push(0x80|entries.length);else if(entries.length<=65535){out.push(0xde);bytes(entries.length,2)}else throw new Error('Map too large');for(const [k,x]of entries){write(k,depth+1);write(x,depth+1)}return}throw new Error('Unsupported value')}
 write(value,0);return Uint8Array.from(out);
}
export function decode(data:Uint8Array):unknown {
 const view=new DataView(data.buffer,data.byteOffset,data.byteLength);let at=0,nodes=0;
 const uint=(n:number)=>{if(at+n>data.length)throw new Error('Truncated message');let v=0;for(let i=0;i<n;i++)v=v*256+data[at++];return v};
 const string=(n:number)=>{if(at+n>data.length)throw new Error('Truncated string');const s=decoder.decode(data.subarray(at,at+n));at+=n;return s};
 function array(n:number,d:number):unknown[]{if(n>100000)throw new Error('Array too large');return Array.from({length:n},()=>read(d+1))}
 function map(n:number,d:number){if(n>100000)throw new Error('Map too large');const o:Record<string,unknown>={};for(let i=0;i<n;i++){const k=read(d+1);if(typeof k!=='string'||['__proto__','constructor','prototype'].includes(k))throw new Error('Invalid key');o[k]=read(d+1)}return o}
 function read(d:number):unknown{if(d>48||++nodes>500000)throw new Error('Message too complex');const tag=uint(1);if(tag<=127)return tag;if(tag>=224)return tag-256;if((tag&0xe0)===0xa0)return string(tag&31);if((tag&0xf0)===0x90)return array(tag&15,d);if((tag&0xf0)===0x80)return map(tag&15,d);switch(tag){case 0xc0:return null;case 0xc2:return false;case 0xc3:return true;case 0xcc:return uint(1);case 0xcd:return uint(2);case 0xce:return uint(4);case 0xd0:{const n=uint(1);return n>127?n-256:n}case 0xd1:{const n=uint(2);return n>32767?n-65536:n}case 0xd2:{const n=uint(4);return n>2147483647?n-4294967296:n}case 0xcb:{if(at+8>data.length)throw new Error('Truncated float');const n=view.getFloat64(at);at+=8;if(!Number.isFinite(n))throw new Error('Invalid float');return n}case 0xd9:return string(uint(1));case 0xda:return string(uint(2));case 0xdb:return string(uint(4));case 0xdc:return array(uint(2),d);case 0xde:return map(uint(2),d);default:throw new Error('Unsupported MessagePack tag')}}
 const value=read(0);if(at!==data.length)throw new Error('Trailing bytes');return value;
}
