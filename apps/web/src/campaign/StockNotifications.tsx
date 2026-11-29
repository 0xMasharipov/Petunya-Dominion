import {useEffect,useRef,useState} from 'react';
import {Warning,X} from '@phosphor-icons/react';
import {BUILDINGS,GOOD_NAMES,type Locale} from '../../../../packages/content/src/index.ts';
import type {PlayerView} from '../../../../packages/simulation/src/types.ts';
import {CommodityIcon} from './CommodityIcon';
import {operatingHint} from './guidance';
import {format} from './i18n';
import {StockMonitor,type StockAlert} from './stockAlerts';

export function useStockNotifications(view:PlayerView|null){
 const monitor=useRef(new StockMonitor()),[alerts,setAlerts]=useState<StockAlert[]>([]);
 useEffect(()=>{setAlerts(view&&view.status!=='lobby'?monitor.current.update(view):[])},[view]);
 return alerts;
}
export function alertSuggestion(alert:StockAlert,locale:Locale){
 const tr=locale==='tr',producer=BUILDINGS[alert.producer]?.name[locale]??'';
 if(alert.reason==='incoming')return tr?`${format(locale,alert.incoming,1)} birim yolda. Teslimatı bekleyin; acil ihtiyaçlar için ticareti açın.`:`${format(locale,alert.incoming,1)} units are on the way. Wait for delivery; use trade for urgent needs.`;
 if(alert.reason==='construction')return tr?'Üretici yapım aşamasında. İnşaatın bitmesini bekleyin, sonra depoya yol bağlayın.':'A producer is under construction. Let it finish, then connect it to storage by road.';
 if(alert.reason==='locked')return tr?'Bu malın üretimi daha ileri bir çağ gerektirir. Şimdilik ticaretten alın.':'Production requires a later age. Import this good through trade for now.';
 if(alert.reason==='input'&&alert.missingInputs.length){const names=alert.missingInputs.map(g=>GOOD_NAMES[g][locale]).join(', '),sources=alert.missingInputs.map(g=>Object.values(BUILDINGS).find(d=>(d.recipe?.output[g]??0)>0)?.name[locale]).filter(Boolean).join(', ');return tr?`${producer} için eksik girdiler: ${names}. ${sources} üretimini depoya yolla bağlayın veya girdileri ticaretten alın.`:`${producer} needs ${names}. Connect ${sources} production to storage by road, or import the missing inputs.`}
 const issue=operatingHint(alert.reason,locale);if(issue)return issue;
 if(alert.reason==='expand')return tr?`Üretim talebi karşılamıyor. ${producer} sayısını veya seviyesini artırın; depoya yol bağlantısını koruyun.`:`Increase or upgrade ${producer} production and keep it connected to storage by road.`;
 return tr?`${producer} kurun; çalışan ve depoya bağlı bir yol sağlayın. Acil ihtiyaçlar için ticaretten alın.`:`Build ${producer} with available workers and a road to storage. Import supplies if you need them sooner.`;
}
interface Props {alerts:StockAlert[];locale:Locale;onInspect:(alert:StockAlert)=>void;onBuild:(alert:StockAlert)=>void;onTrade:(alert:StockAlert)=>void;onOpen?:()=>void;time?:number;compact?:boolean;hidden?:boolean;campaign?:string}
export function StockNotifications({alerts,locale,onInspect,onBuild,onTrade,onOpen,time=0,compact=false,hidden=false,campaign=''}:Props){
 const [dismissed,setDismissed]=useState<Record<string,{severity:string;until:number}>>({});
 useEffect(()=>setDismissed({}),[campaign]);
 const tr=locale==='tr',active=alerts.find(a=>!dismissed[a.id]||dismissed[a.id].severity!==a.severity||dismissed[a.id].until<=time);
 const render=(alert:StockAlert)=>{
  const label=alert.food?(tr?'Yiyecek':'Food'):GOOD_NAMES[alert.good][locale];
  const title=alert.severity==='empty'?(tr?'Stok tükendi':'Out of stock'):alert.severity==='critical'?(tr?'Stok kritik':'Stock critical'):(tr?'Stok azalıyor':'Stock running low');
  return <article key={alert.id} className={`mp-stock-card ${alert.severity}`}>
   <div className="mp-stock-heading"><CommodityIcon good={alert.good}/><div><b aria-live={compact?'polite':undefined}>{label} · {title}</b><small>{alert.settlementName}</small></div>{compact&&<button aria-label={tr?'Bu uyarıyı iki oyun dakikası ertele':'Snooze this alert for two game minutes'} onClick={()=>setDismissed(prev=>({...prev,[alert.id]:{severity:alert.severity,until:time+120}}))}><X/></button>}</div>
   <p>{format(locale,alert.amount,1)} {tr?'birim kullanılabilir':'units available'}{alert.secondsLeft!==null&&alert.amount>0&&<> · {alert.food?(tr?'yaklaşık yiyecek süresi':'about this much food remaining'):(tr?'mevcut azalma hızında':'at the recent depletion rate')}: {Math.max(1,Math.ceil(alert.secondsLeft/60))} {tr?'dk':'min'}</>}</p>
   <p>{alertSuggestion(alert,locale)}</p>
   <div className="mp-stock-actions">{alert.buildingId?<button onClick={()=>onInspect(alert)}>{tr?'Üreticiyi incele':'Inspect producer'}</button>:alert.producer&&alert.reason!=='locked'&&<button onClick={()=>onBuild(alert)}>{tr?'Üretici kur':'Build producer'}</button>}<button onClick={()=>onTrade(alert)}>{tr?'Ticareti aç':'Open trade'}</button></div>
  </article>;
 };
 if(!compact)return <section className="mp-stock-list" aria-label={tr?'Stok uyarıları':'Stock alerts'}><h3>{tr?'Stok uyarıları':'Stock alerts'} · {alerts.length}</h3>{alerts.length?alerts.map(render):<p>{tr?'Şu anda düşük stok uyarısı yok.':'No low-stock alerts right now.'}</p>}</section>;
 if(!alerts.length)return null;
 return <div className="mp-stock-notifications"><button className={`mp-stock-summary ${alerts.some(a=>a.severity!=='low')?'critical':''}`} onClick={onOpen}><Warning weight="fill"/><span aria-live="polite">{alerts.length} {tr?'stok uyarısı':'stock alerts'}</span></button>{!hidden&&active&&<div>{render(active)}</div>}</div>;
}
