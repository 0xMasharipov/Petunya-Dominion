import type {Locale} from '../../../../packages/content/src/index.ts';
import {graphicsPreset,type GraphicsOptions,type Quality} from './graphics';
export function GraphicsSettings({quality,options,onQuality,onChange,locale}:{quality:string;options:GraphicsOptions;onQuality:(q:Quality)=>void;onChange:(o:GraphicsOptions)=>void;locale:Locale}){
 const en=locale==='en';
 return <fieldset className="pd-graphics"><legend>{en?'Graphics':'Grafikler'}</legend>
  <label>{en?'Quality preset':'Kalite ayarı'}<select aria-label={en?'Graphics quality':'Grafik kalitesi'} value={quality} onChange={e=>{const q=e.target.value as Quality;onQuality(q);onChange(graphicsPreset(q))}}>{(['low','medium','high'] as const).map((q,i)=><option key={q} value={q}>{(en?['Low','Medium','High']:['Düşük','Orta','Yüksek'])[i]}</option>)}</select></label>
  <label className="pd-check"><input type="checkbox" checked={quality!=='low'&&options.shadows} disabled={quality==='low'} onChange={e=>onChange({...options,shadows:e.target.checked})}/>{en?'Dynamic shadows':'Dinamik gölgeler'}</label>
  <label>{en?'Render resolution':'Görüntü çözünürlüğü'}<select aria-label={en?'Render resolution':'Görüntü çözünürlüğü'} value={options.resolution} onChange={e=>onChange({...options,resolution:Number(e.target.value)})}><option value={.75}>75%</option><option value={1}>100%</option><option value={1.25}>125%</option><option value={1.5}>150%</option></select></label>
  <label>{en?'Texture filtering':'Doku filtreleme'}<select aria-label={en?'Texture filtering':'Doku filtreleme'} value={options.textureDetail} onChange={e=>onChange({...options,textureDetail:e.target.value as GraphicsOptions['textureDetail']})}><option value="standard">{en?'Standard':'Standart'}</option><option value="high">{en?'High':'Yüksek'}</option></select></label>
  <small>{en?'Every preset keeps the same buildings, people and textures. Low reduces polygon detail and disables shadows.':'Her ayar aynı binaları, insanları ve dokuları korur. Düşük ayarı poligon ayrıntısını azaltır ve gölgeleri kapatır.'}</small>
 </fieldset>;
}
