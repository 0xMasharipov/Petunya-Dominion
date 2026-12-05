import {useEffect,useRef,useState} from 'react';
import type {Locale} from '../../../../packages/content/src/index.ts';
import {initialLoad,loadPercent,type LoadProgress} from './loading';
import './polish.css';
import {GAME_ICON,GAME_WORDMARK} from './branding';
const backgrounds=['/assets/campaign-polish/v1/loading-harbor.webp','/assets/campaign-polish/v1/loading-countryside.webp','/assets/dominion/harbor-1920.webp'];
const tips=[
 ['Connect production to a warehouse with roads so goods can reach your town.','Ürünlerin kasabaya ulaşması için üretimi depoya yollarla bağlayın.'],
 ['A completed warehouse extends your building area by 32 tiles on its island.','Tamamlanmış bir depo, adasındaki inşa alanını 32 kare genişletir.'],
 ['Keep buildings eight tiles away from mountains, or climb the ramp and build on the plateau. Place mines on the marked foothill seams.','Yapıları dağlardan sekiz kare uzakta tutun ya da rampadan çıkıp platoya inşa edin. Madenleri işaretli etek damarlarına yerleştirin.'],
 ['Food, nearby services and class goods keep your citizens satisfied.','Yiyecek, yakındaki hizmetler ve sınıf malları halkınızı memnun eder.'],
 ['Use Q and E to rotate the camera. Scroll to inspect your town more closely.','Kamerayı Q ve E ile döndürün. Kasabayı yakından incelemek için kaydırın.'],
 ['Your recovery code restores your seat. Keep it somewhere private.','Kurtarma kodu koltuğunuzu geri getirir. Kodu gizli bir yerde saklayın.']
];
const stages={connect:['Connecting to your campaign','Seferinize bağlanılıyor'],terrain:['Charting the islands','Adalar hazırlanıyor'],assets:['Loading buildings and artwork','Yapılar ve çizimler yükleniyor'],prepare:['Preparing the first view','İlk görünüm hazırlanıyor'],ready:['Your nation awaits','Ulusunuz sizi bekliyor'],error:['The voyage could not begin','Yolculuk başlatılamadı']};
export function LoadingScreen({progress=initialLoad,locale='en',onExit,onFinished}:{progress?:LoadProgress;locale?:Locale;onExit?:()=>void;onFinished?:()=>void}){
 const [scene,setScene]=useState(0),[tip,setTip]=useState(0),[failed,setFailed]=useState(new Set<string>());const tr=locale==='tr',measured=loadPercent(progress),lastPercent=useRef(0);const percent=progress.stage==='connect'?0:Math.max(lastPercent.current,measured);lastPercent.current=percent;
 useEffect(()=>{const timer=setInterval(()=>{setScene(i=>(i+1)%backgrounds.length);setTip(i=>(i+1)%tips.length)},7000);return()=>clearInterval(timer)},[]);
 const finished=useRef(onFinished);finished.current=onFinished;
 // Completion follows actual world preparation. The timer only bounds the exit transition
 // because busy GPU drivers and reduced-motion settings can omit animationend events.
 useEffect(()=>{if(progress.stage!=='ready')return;const timer=setTimeout(()=>finished.current?.(),matchMedia('(prefers-reduced-motion: reduce)').matches?0:360);return()=>clearTimeout(timer)},[progress.stage]);
 return <section className={`pd-loading-screen ${progress.stage==='ready'?'is-finished':''}`} onAnimationEnd={e=>{if(e.target===e.currentTarget&&progress.stage==='ready')onFinished?.()}} role="status" aria-live="polite" aria-label={tr?'Sefer yükleniyor':'Loading campaign'}>
  <div className="pd-loading-environment" aria-hidden="true">{backgrounds.map((src,i)=><img key={src} src={failed.has(src)?'/assets/dominion/harbor-1280.webp':src} alt="" className={scene===i?'is-active':''} onError={()=>setFailed(old=>new Set(old).add(src))}/>)}</div><div className="pd-loading-vignette"/>
  <div className="pd-loading-content"><img src={GAME_ICON} className="pd-loading-seal" width={150} height={80} alt=""/><img src={GAME_WORDMARK} className="pd-loading-wordmark" width={600} height={180} alt="Petunya Dominion"/>
   <small>{tr?'ULUSUNUZUN YOLCULUĞU':'THE VOYAGE OF YOUR NATION'}</small><h1>{stages[progress.stage][tr?1:0]}</h1>
   {progress.stage==='error'&&<p>{tr?'Donanım hızlandırmayı açmayı veya Ayarlar’dan düşük grafik kalitesini seçmeyi deneyin.':'Try enabling hardware acceleration or choosing lower graphics quality in Settings.'}</p>}{progress.stage!=='error'&&<><div className="pd-loading-progress"><progress max={100} value={percent} aria-label={tr?'Yükleme ilerlemesi':'Loading progress'}/><span>{Math.round(percent)}%</span></div><p className="pd-loading-detail">{progress.stage==='assets'&&progress.total?`${progress.loaded} / ${progress.total}`:tr?'Dünya bilgisayarınızda hazırlanıyor.':'Preparing the world on your computer.'}</p></>}
   {progress.failed.length>0&&<p>{tr?'Bazı görseller yüklenemedi. Yedek görünümler kullanılıyor.':'Some artwork was unavailable. Using fallback visuals.'}</p>}
   <div className="pd-loading-tip" key={tip}><b>{tr?'SEFER İPUCU':'CAMPAIGN TIP'}</b><p>{tips[tip][tr?1:0]}</p></div>
   {onExit&&<button type="button" className="pd-loading-exit" onClick={onExit}>{progress.stage==='error'?(tr?'Ana menüye dön':'Return to menu'):(tr?'Yüklemeyi iptal et':'Cancel loading')}</button>}
  </div>
 </section>;
}
