// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {useEffect,useState} from 'react';
import type {Locale} from '../../../../packages/content/src/index.ts';
import type {PlayerView} from '../../../../packages/simulation/src/types.ts';
import {noticeArtPath} from './eventInbox';
type Panel='build'|'needs'|'research'|'trade'|'diplomacy'|'finance'|'army';
interface Tip {id:string;art:string;title:[string,string];text:[string,string];action:[string,string];tool?:string;panel?:Panel;ready:(v:PlayerView)=>boolean;done:(v:PlayerView)=>boolean}
const own=(v:PlayerView,...kinds:string[])=>v.buildings.filter(b=>b.nationId===v.nation.id&&kinds.includes(b.kind)).length;
const people=(v:PlayerView)=>v.nation.population.reduce((a,b)=>a+b,0);
const settled=(v:PlayerView)=>v.settlements.length>0&&own(v,'trading_harbor')>0;
/** One step at a time, in the order a new harbour actually needs them. A step leaves once its goal exists in the world or the player waves it away. */
export const ADVISOR_TIPS:Tip[]=[
 {id:'homes',art:'homes',title:['Give your settlers homes','Yerleşimcilerinize ev verin'],text:['Homes bring citizens, and citizens are your workers and your taxpayers. Put three or four a short walk inland from the port.','Evler yurttaş getirir; yurttaşlar hem işçiniz hem vergi mükellefinizdir. Limandan biraz içeride üç dört ev kurun.'],action:['Place a home','Ev yerleştir'],tool:'residence',ready:settled,done:v=>own(v,'residence')>=3},
 {id:'roads',art:'roads',title:['Join everything with roads','Her şeyi yollarla bağlayın'],text:['Carts only reach buildings that touch a road leading back to the port or a warehouse. Drag to draw one.','Arabalar yalnızca limana ya da depoya bağlanan bir yola değen yapılara ulaşır. Çizmek için sürükleyin.'],action:['Draw a road','Yol çiz'],tool:'dirt_road',ready:v=>own(v,'residence')>=1,done:v=>own(v,'dirt_road','paved_road','cobblestone_road','concrete_road')>=4},
 {id:'food',art:'food',title:['Feed the town','Kasabayı doyurun'],text:['Hungry citizens leave. A fishing hut on the coast is the quickest food; farms on fertile soil come next.','Aç yurttaşlar göç eder. Kıyıdaki balıkçı kulübesi en hızlı yiyecektir; verimli topraktaki çiftlikler ardından gelir.'],action:['Build a fishing hut','Balıkçı kulübesi kur'],tool:'fishing_hut',ready:v=>own(v,'residence')>=2,done:v=>own(v,'fishing_hut','grain_farm','cattle_farm')>=1},
 {id:'timber',art:'timber',title:['Start cutting timber','Kereste kesmeye başlayın'],text:['Every building is paid for in planks. A lumber camp inside a forest and a sawmill beside it keep construction moving.','Her yapı kalasla ödenir. Ormandaki bir oduncu kampı ve yanındaki hızar inşaatı sürdürür.'],action:['Build a lumber camp','Oduncu kampı kur'],tool:'lumber_camp',ready:v=>own(v,'residence')>=3,done:v=>own(v,'lumber_camp')>=1},
 {id:'treasury',art:'tax',title:['Set your taxes','Vergilerinizi belirleyin'],text:['The treasury shows what the nation earns and spends each minute. Tax homes and businesses, set army pay, and keep emergency measures for hard days.','Hazine ulusun dakikada ne kazanıp ne harcadığını gösterir. Evleri ve işletmeleri vergilendirin, ordu maaşını belirleyin, olağanüstü önlemleri zor günlere saklayın.'],action:['Open the treasury','Hazineyi aç'],panel:'finance',ready:v=>people(v)>=20,done:()=>false},
 {id:'research',art:'discovery',title:['Invest in discoveries','Keşiflere yatırım yapın'],text:['Schools turn citizens into research. Discoveries unlock new buildings, ships and the next age.','Okullar yurttaşları araştırmaya dönüştürür. Keşifler yeni yapıların, gemilerin ve sonraki çağın kilidini açar.'],action:['Open discoveries','Keşifleri aç'],panel:'research',ready:v=>people(v)>=30,done:v=>v.nation.discoveries.length>=2},
 {id:'trade',art:'trade',title:['Sell your surplus','Fazlanızı satın'],text:['Goods piling up in the warehouse earn nothing. Set up a route or answer a neighbour’s offer to turn them into gold.','Depoda biriken mallar kazanç getirmez. Bir rota kurun ya da komşunun teklifini yanıtlayarak onları altına çevirin.'],action:['Open trade','Ticareti aç'],panel:'trade',ready:v=>people(v)>=40,done:v=>v.contracts.length>0},
 {id:'diplomacy',art:'treaty',title:['Choose your friends','Dostlarınızı seçin'],text:['Other nations will offer treaties, loans and trade. Offers appear under the top bar; you can accept or decline them right there.','Diğer uluslar anlaşma, kredi ve ticaret teklif eder. Teklifler üst çubuğun altında belirir; orada kabul ya da reddedebilirsiniz.'],action:['Open diplomacy','Diplomasiyi aç'],panel:'diplomacy',ready:v=>people(v)>=50&&v.publicNations.length>1,done:v=>v.treaties.some(t=>t.status==='active')},
 {id:'army',art:'army',title:['Guard what you built','Kurduğunuzu koruyun'],text:['Pirates and rivals notice a rich harbour. A barracks and a few companies keep them honest. Remember that soldiers draw wages every minute.','Korsanlar ve rakipler zengin bir limanı fark eder. Bir kışla ve birkaç bölük onları uzak tutar. Askerlerin her dakika maaş aldığını unutmayın.'],action:['Open armies & fleets','Orduları ve filoları aç'],panel:'army',ready:v=>people(v)>=60,done:v=>own(v,'barracks')>=1},
];
const read=()=>{try{const value=JSON.parse(localStorage.getItem('petunya-guide-dismissed')??'[]');return Array.isArray(value)?value.filter((id):id is string=>typeof id==='string'):[]}catch{return []}};
export const guidesEnabled=()=>localStorage.getItem('petunya-guides')!=='off';
export function setGuidesEnabled(on:boolean){localStorage.setItem('petunya-guides',on?'on':'off');if(on)localStorage.removeItem('petunya-guide-dismissed');window.dispatchEvent(new Event('petunya-guides'))}
/** Keeps components in step when guides are switched on or off from anywhere. */
export function useGuides(){const [on,setOn]=useState(guidesEnabled);useEffect(()=>{const sync=()=>setOn(guidesEnabled());window.addEventListener('petunya-guides',sync);return()=>window.removeEventListener('petunya-guides',sync)},[]);return on}
export function AdvisorGuide({view,locale,hidden,onTool,onPanel}:{view:PlayerView;locale:Locale;hidden:boolean;onTool:(kind:string)=>void;onPanel:(panel:Panel)=>void}){
 const on=useGuides(),[dismissed,setDismissed]=useState(read),[open,setOpen]=useState(true),i=locale==='tr'?1:0;
 useEffect(()=>{const sync=()=>setDismissed(read());window.addEventListener('petunya-guides',sync);return()=>window.removeEventListener('petunya-guides',sync)},[]);
 if(!on||hidden||view.status!=='running')return null;
 const pending=ADVISOR_TIPS.filter(tip=>!dismissed.includes(tip.id)&&!tip.done(view)),tip=pending.find(t=>t.ready(view));
 if(!tip)return null;
 const skip=()=>{const next=[...dismissed,tip.id];localStorage.setItem('petunya-guide-dismissed',JSON.stringify(next));setDismissed(next)};
 const step=ADVISOR_TIPS.indexOf(tip)+1;
 if(!open)return <button className="pd-advisor-tab" onClick={()=>setOpen(true)} aria-label={i?'Danışmanı göster':'Show the advisor'}><img src={noticeArtPath('guide')} alt="" width={40} height={40}/><span>{i?'İpucu':'Tip'}</span></button>;
 return <aside key={tip.id} className="pd-advisor mp-panel" aria-label={i?'Danışman ipucu':'Advisor tip'}>
  <header><img className="pd-advisor-face" src={noticeArtPath('guide')} alt="" width={44} height={44}/><div><small>{i?`Liman reisinin öğüdü · ${step}/${ADVISOR_TIPS.length}`:`Harbour master’s advice · ${step}/${ADVISOR_TIPS.length}`}</small><h2>{tip.title[i]}</h2></div>
   <button className="pd-advisor-min" onClick={()=>setOpen(false)} aria-label={i?'Küçült':'Minimise'} title={i?'Küçült':'Minimise'}>–</button></header>
  <div className="pd-advisor-body"><img src={noticeArtPath(tip.art)} alt="" width={72} height={72}/><p>{tip.text[i]}</p></div>
  <div className="pd-advisor-steps" aria-hidden="true">{ADVISOR_TIPS.map(t=><i key={t.id} className={t.id===tip.id?'now':dismissed.includes(t.id)||t.done(view)?'done':''}/>)}</div>
  <footer><button className="mp-primary" onClick={()=>{if(tip.tool)onTool(tip.tool);else if(tip.panel){onPanel(tip.panel);skip()}}}>{tip.action[i]}</button><button onClick={skip}>{i?'Anladım':'Got it'}</button><button className="pd-advisor-off" onClick={()=>setGuidesEnabled(false)}>{i?'Rehberleri kapat':'Turn guides off'}</button></footer>
 </aside>;
}
/** Settings switch: brings every guide back, or removes them all. */
export function GuideSetting({locale}:{locale:Locale}){const on=useGuides(),tr=locale==='tr';return <label className="pd-guide-setting"><input type="checkbox" checked={on} onChange={e=>setGuidesEnabled(e.target.checked)}/><span>{tr?'Başlangıç rehberlerini göster':'Show starter guides'}<small>{tr?'Açınca kapatılan ipuçları da geri gelir.':'Turning this on also brings back tips you dismissed.'}</small></span></label>}
