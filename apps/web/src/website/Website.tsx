import {useEffect,useRef,useState,type ReactNode} from 'react';
import {WindowsLogo,LinuxLogo,AppleLogo,DownloadSimple,GithubLogo,Sun,Moon,CaretDown,CaretLeft,CaretRight} from '@phosphor-icons/react';
import {RELEASE_API,RELEASES_URL,GITHUB_REPO,releaseDownloads,platformFromAgent,type Platform,type Release} from './releases';
import {SCREENSHOTS,GOODS_RIBBON,screenshot} from './showcase';
import art from './art.json';
import {MilitaryShowcase} from './MilitaryShowcase';
import {CoffeeSupport,CoffeeSupportLink} from './CoffeeSupport';
import './website.css';
type Locale='en'|'tr';
/** Sections fade up once as they enter the view; with reduced motion they are simply present. */
function Reveal({children,className='',as:Tag='div'}:{children:ReactNode;className?:string;as?:'div'|'section'|'article'|'figure'}){
 const ref=useRef<HTMLElement|null>(null);
 useEffect(()=>{const node=ref.current;if(!node||!('IntersectionObserver' in window)){node?.classList.add('is-seen');return}const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('is-seen');observer.unobserve(entry.target)}},{rootMargin:'0px 0px -12% 0px'});observer.observe(node);return()=>observer.disconnect()},[]);
 return <Tag ref={ref as never} className={`reveal ${className}`}>{children}</Tag>;
}
/** A generated medallion for each platform; the plain logo stands in until that artwork has been prepared. */
function PlatformMark({platform}:{platform:Platform}){
 const Logo=platform==='windows'?WindowsLogo:platform==='macos'?AppleLogo:LinuxLogo;
 return <span className="platform-mark">{art.platformMedallions?<img src={`/assets/website/platform-${platform}.webp`} width="160" height="160" alt="" loading="lazy"/>:<Logo size={44} weight="fill"/>}</span>;
}
export default function Website(){
 const [release,setRelease]=useState<Release|null>(null),[status,setStatus]=useState<'loading'|'ready'|'unavailable'>('loading');
 const [locale,setLocale]=useState<Locale>(()=>localStorage.getItem('petunya-language')==='tr'?'tr':'en'),en=locale==='en';
 const [theme,setTheme]=useState(()=>localStorage.getItem('petunya-website-theme')??(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'));
 const [shot,setShot]=useState(0),[platform]=useState<Platform>(()=>platformFromAgent(navigator.userAgent));
 const downloads=release?releaseDownloads(release):{windows:undefined,linux:undefined,macos:undefined};
 const link=(target:Platform)=>downloads[target]?.browser_download_url??RELEASES_URL;
 useEffect(()=>{document.documentElement.lang=locale;localStorage.setItem('petunya-language',locale)},[locale]);
 useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('petunya-website-theme',theme)},[theme]);
 useEffect(()=>{let active=true,checked=0;const controller=new AbortController();async function refresh(){if(Date.now()-checked<300000)return;checked=Date.now();try{const response=await fetch(RELEASE_API,{headers:{Accept:'application/vnd.github+json'},cache:'no-store',signal:controller.signal});if(!response.ok)throw new Error();const next=await response.json();if(!Array.isArray(next.assets)||typeof next.tag_name!=='string')throw new Error();if(active){setRelease(next);setStatus('ready')}}catch{if(active)setStatus('unavailable')}}void refresh();const visibility=()=>{if(document.visibilityState==='visible')void refresh()};document.addEventListener('visibilitychange',visibility);const timer=setInterval(()=>void refresh(),300000);return()=>{active=false;clearInterval(timer);controller.abort();document.removeEventListener('visibilitychange',visibility)}},[]);
 const t=(english:string,turkish:string)=>en?english:turkish,current=SCREENSHOTS[shot],step=(by:number)=>setShot((shot+by+SCREENSHOTS.length)%SCREENSHOTS.length);
 const platformName={windows:'Windows',linux:'Linux',macos:'macOS'};
 return <div className="dominion-site">
  <a className="skip-link" href="#main">{t('Skip to content','İçeriğe geç')}</a>
  <div className="site-tools"><CoffeeSupportLink locale={locale} compact/><button onClick={()=>setLocale(en?'tr':'en')} aria-label={t('Switch to Turkish','İngilizceye geç')}>{en?'TR':'EN'}</button><button onClick={()=>setTheme(theme==='dark'?'light':'dark')} aria-label={t('Change colour theme','Renk temasını değiştir')}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}</button></div>
  <main id="main">


   <section className="site-hero">
    <picture className="hero-art"><source media="(max-width: 768px)" srcSet="/assets/website/hero-mobile.webp"/><img src="/assets/website/hero-desktop.webp" alt="" width="1920" height="1080" fetchPriority="high"/></picture><div className="hero-shade"/>
    <div className="hero-copy">
     <img className="hero-wordmark" src="/assets/website/wordmark.webp" width="900" height="227" alt="Petunya Dominion"/>
     <img className="hero-divider" src="/assets/dominion/divider.png" width="365" height="36" alt=""/>
     <h1>{t('Your island. Your dominion.','Adan. Ulusun. Hikâyen.')}</h1>
     <p>{t('Land with one ship. Raise a harbour town, keep it fed through winter, and send your fleets across a sea you share with friends.','Tek bir gemiyle karaya çık. Bir liman kasabası kur, kışı aç geçirme ve filolarını arkadaşlarınla paylaştığın denizlere gönder.')}</p>
     <div className="hero-actions">
      <a className="crown-button" href={downloads[platform]?link(platform):'#download'}><span className="crown-art" aria-hidden="true"/><span className="crown-label"><DownloadSimple size={22} weight="bold"/>{platform==='macos'&&!downloads.macos?t('macOS downloads','macOS sürümleri'):t(`Play on ${platformName[platform]}`,`${platformName[platform]}’ta oyna`)}</span></a>
      <a className="ghost-button" href="#download">{t('Windows, Linux & macOS','Windows, Linux ve macOS')}</a>
     </div>
     <p className="hero-facts"><span>{t('Free to play','Ücretsiz')}</span><span>{release?release.tag_name:t('Early access','Erken erişim')}</span><span>{t('Solo with bots or up to five players','Botlarla tek başına veya beş oyuncuya kadar')}</span></p>
    </div>
    <a className="hero-scroll" href="#world"><span>{t('See the world','Dünyayı gör')}</span><CaretDown size={18}/></a>
   </section>

   <section id="world" className="showcase-section">
    <Reveal className="site-container section-heading"><span className="section-label">{t('IN-GAME SCREENSHOTS','OYUN İÇİ GÖRÜNTÜLER')}</span><h2>{t('Every hill, harbour and herd is yours to find.','Her tepe, her liman, her sürü keşfini bekliyor.')}</h2><p>{t('Eleven hand-drawn charts, resources reshuffled every campaign, and a world that changes with the seasons. Captured in the current development build.','On bir özenle çizilmiş harita, her seferde yeniden dağıtılan kaynaklar ve mevsimlerle değişen bir dünya. Görüntüler güncel geliştirme sürümünden.')}</p></Reveal>
    <Reveal className="site-container showcase" as="figure">
     <div className="showcase-frame" role="region" aria-label={t('Game screenshot viewer','Oyun görüntüleyici')} tabIndex={0} onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();step(event.key==='ArrowLeft'?-1:1)}}}><picture key={current.id}><source media="(max-width: 768px)" srcSet={screenshot(current.id,960)}/><img src={screenshot(current.id,1920)} width="1920" height="1080" alt={current.alt[locale]} loading="lazy"/></picture>
      <button className="showcase-step previous" onClick={()=>step(-1)} aria-label={t('Previous screenshot','Önceki görüntü')}><CaretLeft size={22} weight="bold"/></button><button className="showcase-step next" onClick={()=>step(1)} aria-label={t('Next screenshot','Sonraki görüntü')}><CaretRight size={22} weight="bold"/></button>
     </div>
     <figcaption><b>{current.title[locale]}</b><span>{current.caption[locale]}</span><i>{shot+1} / {SCREENSHOTS.length}</i></figcaption>
     <div className="showcase-thumbs" role="group" aria-label={t('Choose a screenshot','Görüntü seç')}>{SCREENSHOTS.map((item,index)=><button key={item.id} className={index===shot?'selected':''} aria-pressed={index===shot} aria-label={item.title[locale]} onClick={()=>setShot(index)}><img src={screenshot(item.id,480)} width="480" height="270" alt="" loading="lazy"/></button>)}</div>
    </Reveal>
   </section>

   <section className="pillars site-container">
    <Reveal className="pillar" as="article"><picture><source media="(max-width: 768px)" srcSet={screenshot('town',960)}/><img src={screenshot('town',1920)} width="1920" height="1080" alt={t('A harbour town with roads, farms and workshops','Yolları, çiftlikleri ve atölyeleriyle bir liman kasabası')} loading="lazy"/></picture><div><span className="section-label">{t('BUILD','KUR')}</span><h3>{t('From one jetty to a working city.','Tek bir iskeleden işleyen bir şehre.')}</h3><p>{t('Lay roads, place farms on fertile ground and mines under the mountain, then follow real cargo from field to workshop to quay. One hundred buildings, four ages, and no two coastlines alike.','Yollar döşe, verimli toprağa çiftlik, dağın eteğine maden kur; yükü tarladan atölyeye, oradan rıhtıma izle. Yüz yapı, dört çağ ve birbirine benzemeyen kıyılar.')}</p></div></Reveal>
    <Reveal className="pillar reverse" as="article"><picture><source media="(max-width: 768px)" srcSet={screenshot('winter',960)}/><img src={screenshot('winter',1920)} width="1920" height="1080" alt={t('Snow settling over an island in winter','Kışın adanın üzerine yağan kar')} loading="lazy"/></picture><div><span className="section-label">{t('ENDURE','DAYAN')}</span><h3>{t('Winter comes for every harvest.','Kış her hasadın kapısını çalar.')}</h3><p>{t('Seasons turn every fifteen minutes. Fields give less under snow, citizens still expect bread, and storms, festivals, unrest and pirate raids arrive whether you are ready or not.','Mevsimler on beş dakikada bir döner. Kar altında tarlalar az verir, halk yine ekmek ister; fırtınalar, şenlikler, huzursuzluk ve korsan baskınları hazır olsan da olmasan da gelir.')}</p></div></Reveal>
   </section>

   <section className="forces-section">
    <Reveal className="site-container section-heading"><span className="section-label">{t('COMMAND','YÖNET')}</span><h2>{t('Twenty companies and ships answer to your flag.','Yirmi birlik ve gemi bayrağına bağlı.')}</h2><p>{t('Militia and line infantry, dragoons and field guns, schooners, frigates and ironclads. Design your own heraldry and see it fly over every one of them.','Milisler ve hat piyadesi, dragonlar ve sahra topları, uskunalar, fırkateynler ve zırhlılar. Kendi armanı tasarla, hepsinin üzerinde dalgalansın.')}</p></Reveal>
    <Reveal><MilitaryShowcase locale={locale}/></Reveal>
    <div className="goods-ribbon" aria-hidden="true"><div>{[...GOODS_RIBBON,...GOODS_RIBBON].map((good,index)=><img key={index} src={`/assets/website/goods/${good}.webp`} width="96" height="96" alt="" loading="lazy"/>)}</div></div>
    <p className="site-container goods-note">{t('Thirty-three goods move through your ports, from planks and bread to steel, garments and oil.','Limanlarından otuz üç mal geçer: keresteden ekmeğe, çelikten giysiye ve petrole.')}</p>
   </section>

   <section className="desk-section site-container">
    <Reveal className="desk-copy"><span className="section-label">{t('THE COMMAND DESK','KOMUTA MASASI')}</span><h2>{t('An interface with the weight of brass and oak.','Pirinç ve meşe ağırlığında bir arayüz.')}</h2><p>{t('Every window is drawn like an instrument of state: a ledger for your goods, a chart for your seas and a seal on every order.','Her pencere bir devlet aracı gibi çizildi: malların için bir defter, denizlerin için bir harita ve her emirde bir mühür.')}</p></Reveal>
    <Reveal className="desk-shot" as="figure"><picture><source media="(max-width: 768px)" srcSet={screenshot('interface',960)}/><img src={screenshot('interface',1920)} width="1920" height="1080" alt={t('The in-game interface with the construction window open','İnşaat penceresi açık oyun arayüzü')} loading="lazy"/></picture></Reveal>
   </section>

   <section id="download" className="download-section">
    <div className="download-art" aria-hidden="true"/>
    <div className="site-container download-layout">
     <Reveal className="download-copy"><img src="/assets/website/seal.webp" alt="" width="945" height="500" loading="lazy"/><h2>{t('Your first ship is waiting in the bay.','İlk gemin koyda seni bekliyor.')}</h2><p>{t('Free to download. Choose your platform and take command of your first island.','İndirmesi ücretsiz. Platformunu seç ve ilk adanın başına geç.')}</p><a className="text-link" href={`https://github.com/${GITHUB_REPO}`}><GithubLogo size={22}/>{t('Follow development on GitHub','Geliştirmeyi GitHub’da takip et')}</a></Reveal>
     <Reveal className="download-list">
      <div className="release-status" role="status">{status==='loading'?t('Checking GitHub for the latest release…','En yeni sürüm için GitHub kontrol ediliyor…'):release?`${t('Latest release','En yeni sürüm')} ${release.tag_name}`:t('Check available builds on GitHub','Mevcut sürümleri GitHub’da görüntüle')}</div>
      <article><PlatformMark platform="windows"/><div><h3>Windows</h3><p>{t('64-bit installer','64 bit yükleyici')}</p><small>{t('Windows 10 or later','Windows 10 veya üzeri')}</small></div><a className="site-button primary" href={link('windows')}><DownloadSimple size={20}/>{downloads.windows?t('Download .exe','.exe indir'):'GitHub'}</a></article>
      <article><PlatformMark platform="linux"/><div><h3>Linux</h3><p>64-bit AppImage</p><small>{t('Make executable, then open','Çalıştırma izni ver, ardından aç')}</small></div><a className="site-button primary" href={link('linux')}><DownloadSimple size={20}/>{downloads.linux?t('Download AppImage','AppImage indir'):'GitHub'}</a></article>
      <article className="mac-download"><PlatformMark platform="macos"/><div><h3>macOS</h3><p>{t('Apple Silicon & Intel','Apple Silicon ve Intel')}</p><small>{downloads.macos?t('Universal disk image','Evrensel disk görüntüsü'):t('Installer not yet published','Yükleyici henüz yayımlanmadı')}</small></div><a className="site-button primary" href={link('macos')}><DownloadSimple size={20}/>{downloads.macos?t('Download .dmg','.dmg indir'):t('Check releases','Sürümlere bak')}</a></article>
      <p className="download-note">{t('An internet connection is required to play. Windows and Linux updates download in the background; you choose when to restart. macOS uses manual downloads.','Oynamak için internet bağlantısı gerekir. Windows ve Linux güncellemeleri arka planda indirilir; yeniden başlatma zamanını sen seçersin. macOS sürümleri elle indirilir.')}</p>
      <a className="text-link" href={RELEASES_URL}>{t('All releases and installation notes','Tüm sürümler ve kurulum notları')}</a>
     </Reveal>
    </div>
   </section>

   <Reveal><CoffeeSupport locale={locale}/></Reveal>

   <section className="faq-section site-container"><h2>{t('Before you set sail','Yelken açmadan önce')}</h2><div>
    <details><summary>{t('Can Windows and Linux players play together?','Windows ve Linux oyuncuları birlikte oynayabilir mi?')}</summary><p>{t('Yes. Both clients use the same online multiplayer service. Create a room, share its 9-character room code, and join from either platform. Keep both clients updated.','Evet. İki istemci de aynı çevrimiçi çok oyunculu hizmeti kullanır. Bir oda oluştur, 9 karakterlik oda kodunu paylaş ve her iki platformdan da katıl. İstemcileri güncel tut.')}</p></details>
    <details><summary>{t('How do updates work?','Güncellemeler nasıl çalışır?')}</summary><p>{t('The game checks GitHub Releases at launch and periodically while open. Windows installers and Linux AppImages download the latest compatible release. Choose Restart and install when you are ready. Your campaign stays saved on the multiplayer server.','Oyun, açılışta ve açıkken düzenli olarak GitHub Releases’ı kontrol eder. Windows yükleyicisi ve Linux AppImage en yeni uyumlu sürümü indirir. Hazır olduğunda Yeniden başlat ve yükle seçeneğini kullan. Seferin çok oyunculu sunucuda kayıtlı kalır.')}</p></details>
    <details><summary>{t('How do I open the Linux AppImage?','Linux AppImage dosyasını nasıl açarım?')}</summary><p>{t('Open the downloaded file’s Properties, allow it to run as a program, and double-click it. If your distribution does not provide FUSE, run the AppImage with --appimage-extract-and-run. Keep the file somewhere writable so it can update itself.','İndirilen dosyanın Özellikler bölümünde program olarak çalıştırma izni ver ve dosyaya çift tıkla. Dağıtımında FUSE yoksa AppImage dosyasını --appimage-extract-and-run seçeneğiyle çalıştır. Kendini güncelleyebilmesi için dosyayı yazılabilir bir yerde tut.')}</p></details>
    <details><summary>{t('Is there a Mac version?','Mac sürümü var mı?')}</summary><p>{downloads.macos?t('A universal macOS installer is available above for Apple Silicon and Intel. Drag the app to Applications. Mac updates are downloaded from GitHub Releases.','Apple Silicon ve Intel için evrensel macOS yükleyicisi yukarıda. Uygulamayı Applications klasörüne sürükle. Mac güncellemeleri GitHub Releases üzerinden indirilir.'):t('The macOS build is being prepared. Its download appears here once a universal installer is published on GitHub Releases.','macOS sürümü hazırlanıyor. Evrensel yükleyici GitHub Releases’ta yayımlandığında indirme bağlantısı burada görünecek.')}</p></details>
    <details><summary>{t('Is the game finished?','Oyun tamamlandı mı?')}</summary><p>{t('Petunya Dominion is in active development. Balance, art and features will keep changing. Release notes on GitHub record what changed in each build.','Petunya Dominion aktif olarak geliştiriliyor. Denge, çizimler ve özellikler değişmeye devam edecek. Her sürümdeki değişiklikleri GitHub sürüm notlarından okuyabilirsin.')}</p></details>
   </div></section>
  </main>
  <footer className="site-footer site-container"><img src="/assets/website/wordmark.webp" width="900" height="227" alt="Petunya Dominion" loading="lazy"/><p>{t('Build your nation. Command the seas.','Ulusunu kur. Denizlere hükmet.')}</p><a href={RELEASES_URL}>GitHub Releases</a></footer>
 </div>
}
