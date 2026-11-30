import {useEffect,useRef,useState,type ImgHTMLAttributes,type ReactNode} from 'react';
import './polish.css';
const decoded=new Set<string>();
export function ArtImage({src='',alt='',className='',fallback,width,height,onLoad,onError,...props}:ImgHTMLAttributes<HTMLImageElement>&{fallback?:ReactNode}){
 const ref=useRef<HTMLImageElement>(null),[phase,setPhase]=useState<'loading'|'ready'|'error'>(()=>decoded.has(src)?'ready':'loading');
 useEffect(()=>{setPhase(decoded.has(src)?'ready':'loading');const img=ref.current;if(img?.complete&&img.naturalWidth){decoded.add(src);setPhase('ready')}},[src]);
 return <span className={`pd-image ${className} is-${phase}`} aria-busy={phase==='loading'||undefined}>
  {phase==='loading'&&<span className="pd-image-shimmer" aria-hidden="true"/>}
  {phase==='error'?fallback??<span className="pd-image-unavailable" aria-hidden="true">◇</span>:<img {...props} ref={ref} src={src} alt={alt} width={width} height={height} decoding="async" onLoad={async e=>{const img=e.currentTarget;try{await img.decode()}catch{}if(ref.current===img){decoded.add(src);setPhase('ready');onLoad?.(e)}}} onError={e=>{setPhase('error');onError?.(e)}}/>}
 </span>;
}
