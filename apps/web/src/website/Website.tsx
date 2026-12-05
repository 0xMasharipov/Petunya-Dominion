// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {WindowsLogo,LinuxLogo,AppleLogo,DownloadSimple,GithubLogo,ArrowUpRight,ArrowRight,CaretLeft,CaretRight} from '@phosphor-icons/react';
import {RELEASE_API,RELEASES_URL,GITHUB_REPO,releaseDownloads,platformFromAgent,type Platform,type Release} from './releases';
import {SCREENSHOTS,screenshot} from './showcase';
import {MilitaryShowcase} from './MilitaryShowcase';
import {SupportDevelopment,SupportLink} from './SupportDevelopment';
import './website.css';
type Locale='en'|'tr';
function Reveal({children,className='',as:Tag='div'}:{children:ReactNode;className?:string;as?:'div'|'section'|'article'|'figure'}){
 const ref=useRef<HTMLElement|null>(null);
 useEffect(()=>{const node=ref.current;if(!node||!('IntersectionObserver' in window)){node?.classList.add('is-seen');return}const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('is-seen');observer.unobserve(entry.target)}},{rootMargin:'0px 0px -5% 0px'});observer.observe(node);return()=>observer.disconnect()},[]);
 return <Tag ref={ref as never} className={`reveal ${className}`}>{children}</Tag>;
}
function PlatformMark({platform}:{platform:Platform}){
 return <span className="platform-mark"><img src={`/assets/website/platform-${platform}.webp`} width="160" height="160" alt="" loading="lazy"/></span>;
}
export default function Website(){
 const [release,setRelease]=useState<Release|null>(null),[status,setStatus]=useState<'loading'|'ready'|'unavailable'>('loading');
 const [locale,setLocale]=useState<Locale>(()=>localStorage.getItem('petunya-language')==='tr'?'tr':'en'),en=locale==='en';
 const [shot,setShot]=useState(0),[platform]=useState<Platform>(()=>platformFromAgent(navigator.userAgent));
 const downloads=release?releaseDownloads(release):{windows:undefined,linux:undefined,macos:undefined};
 const link=(target:Platform)=>downloads[target]?.browser_download_url??RELEASES_URL;
 useEffect(()=>{document.documentElement.lang=locale;localStorage.setItem('petunya-language',locale)},[locale]);
 useEffect(()=>{document.documentElement.removeAttribute('data-theme');localStorage.removeItem('petunya-website-theme')},[]);
 useEffect(()=>{let active=true,checked=0;const controller=new AbortController();async function refresh(){if(Date.now()-checked<300000)return;checked=Date.now();try{const response=await fetch(RELEASE_API,{headers:{Accept:'application/vnd.github+json'},cache:'no-store',signal:controller.signal});if(!response.ok)throw new Error();const next=await response.json();if(!Array.isArray(next.assets)||typeof next.tag_name!=='string')throw new Error();if(active){setRelease(next);setStatus('ready')}}catch{if(active)setStatus('unavailable')}}void refresh();const visibility=()=>{if(document.visibilityState==='visible')void refresh()};document.addEventListener('visibilitychange',visibility);const timer=setInterval(()=>void refresh(),300000);return()=>{active=false;clearInterval(timer);controller.abort();document.removeEventListener('visibilitychange',visibility)}},[]);
 const t=(english:string,turkish:string)=>en?english:turkish,current=SCREENSHOTS[shot];
 const step=(by:number)=>setShot(index=>(index+by+SCREENSHOTS.length)%SCREENSHOTS.length);
 const PlatformLogo=platform==='windows'?WindowsLogo:platform==='macos'?AppleLogo:LinuxLogo;
 return <div className="dominion-site">
  <a className="skip-link" href="#main">{t('Skip to content','İçeriğe geç')}</a>
  <div className="site-tools"><SupportLink locale={locale} compact/><button className="language-button" onClick={()=>setLocale(en?'tr':'en')} aria-label={t('Switch to Turkish','İngilizceye geç')}>{en?'TR':'EN'}</button></div>
  <main id="main">
   <section className="site-hero" aria-labelledby="hero-heading">
    <picture className="hero-art"><source media="(max-width: 768px)" srcSet="/assets/website/cinematic-v2/hero-1280.webp"/><img src="/assets/website/cinematic-v2/hero-1920.webp" alt="" width="1920" height="800" fetchPriority="high"/></picture>
    <div className="hero-shade"/>
    <div className="site-container hero-copy">
     <img className="hero-wordmark" src="/assets/website/wordmark.webp" width="900" height="227" alt="Petunya Dominion"/>
     <h1 id="hero-heading">{t('Your island. Your dominion.','Adan. Ulusun. Hikâyen.')}</h1>
     <p className="hero-intro">{t('Raise a city. Command your fleet. Write your story across a living sea, alone or with friends.','Bir şehir kur. Filona komuta et. Yaşayan bir denizde, tek başına veya arkadaşlarınla kendi hikâyeni yaz.')}</p>
     <div className="hero-actions"><a className="site-button primary hero-play" href={downloads[platform]?link(platform):'#download'}><PlatformLogo size={21} weight="fill" aria-hidden="true"/>{t('Play free','Ücretsiz oyna')}<ArrowRight size={20} aria-hidden="true"/></a><a className="hero-explore" href="#world">{t('Explore the game','Oyunu keşfet')}<ArrowRight size={19} aria-hidden="true"/></a></div>
    </div>
   </section>
   <div className="development-note"><div className="site-container"><p>{t('An independent world, growing with every update.','Her güncellemeyle büyüyen bağımsız bir dünya.')}</p><a href="#developer">{t('In active development by 0xMasharipov','0xMasharipov tarafından geliştiriliyor')}<ArrowUpRight size={16} aria-hidden="true"/></a></div></div>

   <section id="world" className="showcase-section site-container">
    <Reveal className="section-heading"><p className="section-label">{t('THE WORLD OF PETUNYA','PETUNYA DÜNYASI')}</p><h2>{t('One sea. Countless stories.','Tek deniz. Sayısız hikâye.')}</h2><p>{t('Busy harbours, snow-covered peaks and a town with a life of its own. Take a look inside the current development build.','İşlek limanlar, karla kaplı zirveler ve kendi hayatını yaşayan bir kasaba. Güncel geliştirme sürümünün dünyasına göz at.')}</p></Reveal>
    <Reveal className="showcase" as="figure">
     <div className="showcase-frame" role="region" aria-label={t('Game screenshot viewer','Oyun görüntüleyici')} tabIndex={0} onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();step(event.key==='ArrowLeft'?-1:1)}}}>
      <picture key={current.id}><source media="(max-width: 768px)" srcSet={screenshot(current.id,960)}/><img src={screenshot(current.id,1920)} width="1920" height="1080" alt={current.alt[locale]} loading="lazy"/></picture>
      <button className="showcase-step previous" onClick={()=>step(-1)} aria-label={t('Previous screenshot','Önceki görüntü')}><CaretLeft size={22}/></button><button className="showcase-step next" onClick={()=>step(1)} aria-label={t('Next screenshot','Sonraki görüntü')}><CaretRight size={22}/></button>
     </div>
     <figcaption aria-live="polite"><div><b>{current.title[locale]}</b><span>{current.caption[locale]}</span></div><small>{t('Captured in-game','Oyun içi görüntü')}</small></figcaption>
     <div className="showcase-thumbs" role="group" aria-label={t('Choose a screenshot','Görüntü seç')}>{SCREENSHOTS.map((item,index)=><button key={item.id} className={index===shot?'selected':''} aria-pressed={index===shot} aria-label={item.title[locale]} onClick={()=>setShot(index)}><img src={screenshot(item.id,480)} width="480" height="270" alt="" loading="lazy"/></button>)}</div>
    </Reveal>
   </section>

   <section className="life-section site-container" aria-labelledby="life-heading">
    <Reveal className="life-heading"><h2 id="life-heading">{t('Make a place worth protecting.','Korumaya değer bir yer kur.')}</h2><p>{t('Follow your cargo from field to workshop to quay. Keep your citizens fed, then give them a reason to celebrate.','Yükünü tarladan atölyeye, oradan rıhtıma kadar takip et. Halkını doyur, sonra onlara kutlayacak bir neden ver.')}</p></Reveal>
    <div className="life-grid">
     <Reveal as="article" className="life-feature"><img src={screenshot('town',960)} width="960" height="540" alt={t('Homes and workshops surrounding the town temple and bazaar','Kasabanın tapınağı ve pazarı çevresindeki evler ve atölyeler')} loading="lazy"/><div><h3>{t('From a jetty to a city.','Bir iskeleden bir şehre.')}</h3><p>{t('Roads, farms, workshops and trade routes. Every small decision shapes the island you call home.','Yollar, çiftlikler, atölyeler ve ticaret yolları. Her küçük karar, evin dediğin adayı şekillendirir.')}</p></div></Reveal>
     <Reveal as="article" className="life-feature life-celebration"><img src={screenshot('festival',960)} width="960" height="540" alt={t('Citizens gathering for a festival in the town square','Kasaba meydanında şenlik için toplanan yurttaşlar')} loading="lazy"/><div><h3>{t('A little life between battles.','Savaşların arasında hayat var.')}</h3><p>{t('Changing seasons, wandering citizens and festivals bring your growing town to life.','Değişen mevsimler, dolaşan yurttaşlar ve şenlikler, büyüyen kasabana hayat verir.')}</p></div></Reveal>
    </div>
   </section>

   <section id="command" className="command-section" aria-labelledby="command-heading">
    <figure className="battle-art"><picture><source media="(max-width: 768px)" srcSet="/assets/website/cinematic-v2/battle-960.webp"/><img src="/assets/website/cinematic-v2/battle-1920.webp" width="1920" height="1080" alt={t('Illustrated naval battle with frigates and a fortified island','Fırkateynlerin ve müstahkem bir adanın bulunduğu deniz savaşı illüstrasyonu')} loading="lazy"/></picture></figure>
    <div className="battle-shade"/>
    <Reveal className="site-container command-copy"><h2 id="command-heading">{t('A quiet harbour.\nA powerful fleet.','Sakin bir liman.\nGüçlü bir filo.')}</h2><p>{t('Trade across the islands, fly your own colours and take command when the cannons answer.','Adalar arasında ticaret yap, kendi bayrağını dalgalandır ve toplar konuştuğunda komutayı al.')}</p><a className="text-link" href="#roster">{t('Meet your forces','Birliklerini tanı')}<ArrowRight size={20} aria-hidden="true"/></a></Reveal>
   </section>
   <section id="roster" className="forces-section" aria-labelledby="forces-heading"><div className="site-container forces-intro"><h2 id="forces-heading">{t('Under your flag.','Senin bayrağının altında.')}</h2><p>{t('Choose your companies. Assemble your fleet. Lead with a plan.','Birliklerini seç. Filonu kur. Bir planla önderlik et.')}</p></div><Reveal><MilitaryShowcase locale={locale}/></Reveal></section>

   <section id="download" className="download-section site-container" aria-labelledby="download-heading">
    <Reveal className="download-copy"><p className="section-label">{t('YOUR NEXT CAMPAIGN','BİR SONRAKİ SEFERİN')}</p><h2 id="download-heading">{t('Your first island\nis waiting.','İlk adan\nseni bekliyor.')}</h2><p>{t('Free to play on Windows, Linux and macOS. Set out alone with bots, or share the sea with friends.','Windows, Linux ve macOS için ücretsiz. Botlarla tek başına yola çık veya denizi arkadaşlarınla paylaş.')}</p><div className="download-facts"><span>{t('Cross-platform multiplayer','Platformlar arası çok oyunculu')}</span><span>{t('English & Turkish','İngilizce ve Türkçe')}</span><span>{t('An internet connection is required','İnternet bağlantısı gereklidir')}</span></div></Reveal>
    <Reveal className="download-list"><div className={`release-status ${status}`} role="status">{status==='loading'?t('Finding the latest release…','En yeni sürüm aranıyor…'):release?`${t('Latest release','En yeni sürüm')} ${release.tag_name}`:t('Find available builds on GitHub','Mevcut sürümleri GitHub’da bul')}</div>
     <article><PlatformMark platform="windows"/><div><h3>Windows</h3><p>{t('64-bit installer','64 bit yükleyici')}</p></div><a className="download-button" href={link('windows')}><DownloadSimple size={18} aria-hidden="true"/>{downloads.windows?t('Download .exe','.exe indir'):'GitHub'}</a></article>
     <article><PlatformMark platform="linux"/><div><h3>Linux</h3><p>64-bit AppImage</p></div><a className="download-button" href={link('linux')}><DownloadSimple size={18} aria-hidden="true"/>{downloads.linux?t('Download AppImage','AppImage indir'):'GitHub'}</a></article>
     <article className="mac-download"><PlatformMark platform="macos"/><div><h3>macOS</h3><p>{t('Apple Silicon & Intel','Apple Silicon ve Intel')}</p><small>{downloads.macos?t('Universal disk image','Evrensel disk görüntüsü'):t('Installer not yet published','Yükleyici henüz yayımlanmadı')}</small></div><a className="download-button" href={link('macos')}><DownloadSimple size={18} aria-hidden="true"/>{downloads.macos?t('Download .dmg','.dmg indir'):t('Check releases','Sürümlere bak')}</a></article>
     <a className="release-notes text-link" href={RELEASES_URL}>{t('Release notes & installation help','Sürüm notları ve kurulum yardımı')}<ArrowUpRight size={17} aria-hidden="true"/></a>
    </Reveal>
   </section>

   <section id="requirements" className="requirements-section site-container" aria-labelledby="requirements-heading">
    <Reveal className="requirements-heading"><h2 id="requirements-heading">{t('System requirements','Sistem gereksinimleri')}</h2><p>{t('Provisional hardware targets as development continues. Performance varies with your hardware and campaign size.','Geliştirme süreci için geçici donanım hedefleri. Performans, donanımına ve seferin büyüklüğüne göre değişir.')}</p></Reveal>
    <div className="requirements-grid">
     <Reveal as="article"><h3>{t('Minimum target','Asgari hedef')}</h3><dl><div><dt>{t('Processor','İşlemci')}</dt><dd>{t('64-bit, 4 cores','64 bit, 4 çekirdek')}</dd></div><div><dt>{t('Memory','Bellek')}</dt><dd>8 GB RAM</dd></div><div><dt>{t('Graphics','Grafikler')}</dt><dd>{t('Hardware-accelerated WebGL 2','Donanım hızlandırmalı WebGL 2')}</dd></div><div><dt>{t('Storage','Depolama')}</dt><dd>{t('5 GB available space','5 GB boş alan')}</dd></div></dl></Reveal>
     <Reveal as="article"><h3>{t('Suggested setup','Önerilen donanım')}</h3><dl><div><dt>{t('Processor','İşlemci')}</dt><dd>{t('Modern 6-core CPU or Apple Silicon','Güncel 6 çekirdekli işlemci veya Apple Silicon')}</dd></div><div><dt>{t('Memory','Bellek')}</dt><dd>16 GB RAM</dd></div><div><dt>{t('Graphics','Grafikler')}</dt><dd>{t('4 GB GPU, or Apple Silicon integrated graphics','4 GB ekran kartı veya Apple Silicon entegre grafik')}</dd></div><div><dt>{t('Storage','Depolama')}</dt><dd>{t('SSD with 8 GB available space','8 GB boş alanlı SSD')}</dd></div></dl></Reveal>
    </div>
    <p className="requirements-platforms">Windows 10 / 11 (x64)<span>Linux (x86-64)</span><span>macOS 13+ (Intel / Apple Silicon)</span></p>
    <p className="requirements-note">{t('Use a maintained Linux distribution and current graphics drivers. An internet connection is required to play. These targets are not a benchmark certification.','Desteklenen bir Linux dağıtımı ve güncel grafik sürücüleri kullan. Oynamak için internet bağlantısı gerekir. Bu hedefler bir performans sertifikası değildir.')} <a href="https://github.com/electron/electron#platform-support" target="_blank" rel="noopener noreferrer">{t('Platform compatibility','Platform uyumluluğu')}</a></p>
   </section>

   <section id="developer" className="developer-section" aria-labelledby="developer-heading"><div className="site-container">
    <div className="developer-layout"><Reveal className="developer-copy"><h2 id="developer-heading">{t('DEVELOPMENT','GELİŞTİRME')}</h2><p className="developer-name">Zinurbek Masharipov</p><a className="developer-handle" href="https://github.com/0xMasharipov">@0xMasharipov<ArrowUpRight size={16} aria-hidden="true"/></a><p>{t('Petunya Dominion is my game development and portfolio project. I’m building a world of island cities, trade and naval strategy, one update at a time.','Petunya Dominion, oyun geliştirme ve portfolyo projem. Ada şehirleri, ticaret ve deniz stratejisiyle dolu bir dünyayı, her güncellemeyle biraz daha büyütüyorum.')}</p><p>{t('The game is in active development. New systems, artwork and stories are taking shape, and you can be part of the journey.','Oyun aktif olarak geliştiriliyor. Yeni sistemler, görseller ve hikâyeler şekilleniyor; sen de bu yolculuğun bir parçası olabilirsin.')}</p><a className="text-link portfolio-link" href="https://masharipov.com" target="_blank" rel="noopener noreferrer">{t('Visit my portfolio','Portfolyomu ziyaret et')}<ArrowUpRight size={19} aria-hidden="true"/></a></Reveal>
     <Reveal className="developer-art" as="figure"><img src="/assets/website/cinematic-v2/support-1280.webp" srcSet="/assets/website/cinematic-v2/support-768.webp 768w, /assets/website/cinematic-v2/support-1280.webp 1280w" sizes="(max-width: 900px) 100vw, 55vw" width="1280" height="720" alt={t('A model frigate, compass and charts on a warmly lit shipbuilder’s workbench','Sıcak ışıklı bir gemi yapımcısının tezgâhında model fırkateyn, pusula ve haritalar')} loading="lazy"/></Reveal>
    </div>
    <Reveal><SupportDevelopment locale={locale}/></Reveal>
   </div></section>

   <section className="faq-section site-container"><h2>{t('Before you set sail.','Yelken açmadan önce.')}</h2><div>
    <details><summary>{t('Can we play together on different platforms?','Farklı platformlarda birlikte oynayabilir miyiz?')}</summary><p>{t('Yes. Windows, Linux and macOS use the same online multiplayer service. Create a room and share its 9-character code with your friends. Keep everyone’s game updated.','Evet. Windows, Linux ve macOS aynı çevrimiçi çok oyunculu hizmeti kullanır. Bir oda oluştur ve 9 karakterlik kodunu arkadaşlarınla paylaş. Herkesin oyununu güncel tut.')}</p></details>
    <details><summary>{t('How do updates work?','Güncellemeler nasıl çalışır?')}</summary><p>{t('The game checks GitHub Releases for updates. Supported Windows and Linux builds offer downloads and let you choose when to restart. macOS and manual builds link to the latest installer. Your campaign stays saved on the server.','Oyun güncellemeler için GitHub Releases’ı kontrol eder. Desteklenen Windows ve Linux sürümleri güncellemeyi indirir ve yeniden başlatma zamanını sana bırakır. macOS ve elle güncellenen sürümler en yeni yükleyiciye bağlantı verir. Seferin sunucuda kayıtlı kalır.')}</p></details>
    <details><summary>{t('How do I install on Linux or macOS?','Linux veya macOS’ta nasıl kurabilirim?')}</summary><p>{t('On Linux, make the AppImage executable and open it. If FUSE is unavailable, use --appimage-extract-and-run. On macOS, drag the app into Applications. The Mac build is not notarized; first launch may require Control-click, then Open.','Linux’ta AppImage dosyasına çalıştırma izni ver ve aç. FUSE yoksa --appimage-extract-and-run kullan. macOS’ta uygulamayı Applications klasörüne sürükle. Mac sürümü noter onaylı değil; ilk açılışta Control tuşuyla tıklayıp Aç seçeneğini kullanman gerekebilir.')}</p></details>
    <details><summary>{t('Where can I follow development?','Geliştirme sürecini nereden takip edebilirim?')}</summary><p>{t('Follow 0xMasharipov on GitHub for the project and release notes, and visit masharipov.com for more about Zinurbek Masharipov’s work. Petunya Dominion is an actively developed portfolio project.','Proje ve sürüm notları için GitHub’da 0xMasharipov’u takip et. Zinurbek Masharipov’un çalışmaları hakkında daha fazlası için masharipov.com’u ziyaret et. Petunya Dominion, aktif olarak geliştirilen bir portfolyo projesidir.')}</p></details>
   </div></section>
  </main>
  <footer className="site-footer site-container"><div className="footer-main"><a className="footer-brand" href="#main"><img src="/assets/website/wordmark.webp" width="900" height="227" alt="Petunya Dominion" loading="lazy"/></a><p>{t('A world in the making.','Şekillenmekte olan bir dünya.')}<br/>{t('A portfolio project by Zinurbek Masharipov.','Zinurbek Masharipov’un portfolyo projesi.')}</p><div><a href={`https://github.com/${GITHUB_REPO}`}><GithubLogo size={18} aria-hidden="true"/>GitHub</a><a href="https://masharipov.com">masharipov.com<ArrowUpRight size={16} aria-hidden="true"/></a><a href="/llms.txt">{t('For agents','Yapay zekâ ajanları için')}</a></div></div><div className="footer-fine"><span>© 2026 0xMasharipov{t(' and respective contributors.',' ve ilgili katkıda bulunanlar.')}</span><span>{t('Promotional illustrations are generated artwork. Gameplay images are captured in development.','Tanıtım illüstrasyonları üretilmiş görsellerdir. Oyun görüntüleri geliştirme sürümünden alınmıştır.')}</span></div></footer>
 </div>;
}
