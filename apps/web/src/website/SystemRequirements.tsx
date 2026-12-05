// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {WindowsLogo,LinuxLogo,AppleLogo} from '@phosphor-icons/react';
export function SystemRequirements({locale}:{locale:'en'|'tr'}){
 const t=(en:string,tr:string)=>locale==='en'?en:tr;
 const rows=[
  [t('Processor','İşlemci'),t('64-bit, 4-core CPU','64 bit, 4 çekirdekli işlemci'),t('Modern 4-core CPU or Apple Silicon','Güncel 4 çekirdekli işlemci veya Apple Silicon')],
  [t('Memory','Bellek'),'8 GB RAM','16 GB RAM'],
  [t('Graphics','Grafikler'),t('WebGL 2, 2 GB available graphics memory','WebGL 2, 2 GB kullanılabilir grafik belleği'),t('WebGL 2, 4 GB graphics memory or Apple Silicon','WebGL 2, 4 GB grafik belleği veya Apple Silicon')],
  [t('Storage','Depolama'),t('5 GB free space','5 GB boş alan'),t('SSD with 8 GB free space','8 GB boş alanlı SSD')]
 ];
 return <section id="requirements" className="requirements-section site-container" aria-labelledby="requirements-heading">
  <div className="requirements-banner">
   <picture><source media="(max-width:700px)" srcSet="/assets/website/requirements-v1/workstation-800.webp"/><img src="/assets/website/requirements-v1/workstation-1600.webp" width="1600" height="667" alt="" loading="lazy"/></picture>
   <div className="requirements-heading"><p className="section-label">{t('PREPARE TO SET SAIL','YOLA ÇIKMAYA HAZIRLAN')}</p><h2 id="requirements-heading">{t('System requirements','Sistem gereksinimleri')}</h2><p>{t('A little room for a growing world. Start here when choosing a setup for your first island.','Büyüyen bir dünya için biraz yer. İlk adan için donanım seçerken buradan başlayabilirsin.')}</p></div>
  </div>
  <div className="requirements-grid">{[1,2].map(tier=><article key={tier}>
   <p className="requirements-tier">{tier===1?'01 / '+t('STARTING POINT','BAŞLANGIÇ'):'02 / '+t('ROOM TO GROW','BÜYÜME ALANI')}</p>
   <h3>{tier===1?t('Minimum target','Asgari hedef'):t('Suggested setup','Önerilen donanım')}</h3>
   <dl>{rows.map(row=><div key={row[0]}><dt>{row[0]}</dt><dd>{row[tier]}</dd></div>)}</dl>
  </article>)}</div>
  <div className="requirements-foot">
   <img className="requirements-hardware" src="/assets/website/requirements-v1/hardware-320.webp" srcSet="/assets/website/requirements-v1/hardware-320.webp 320w, /assets/website/requirements-v1/hardware-640.webp 640w" sizes="170px" width="320" height="213" alt={t('Illustration of a graphics card, processor, memory and brass compass','Ekran kartı, işlemci, bellek ve pirinç pusula illüstrasyonu')} loading="lazy"/>
   <div><div className="requirements-platforms"><span><WindowsLogo aria-hidden="true"/>Windows 10 / 11 (x64)</span><span><LinuxLogo aria-hidden="true"/>Linux (x86-64)</span><span><AppleLogo aria-hidden="true"/>macOS 13+ (Intel / Apple Silicon)</span></div>
   <p className="requirements-note">{t('Provisional targets, pending hardware benchmarks. Large cities need more headroom. Graphics memory may be dedicated or shared; Apple Silicon uses unified memory. Use current graphics drivers and a maintained OS. An internet connection is required.','Donanım testleri tamamlanana kadar geçici hedeflerdir. Büyük şehirler daha fazla kaynak ister. Grafik belleği ayrılmış veya paylaşımlı olabilir; Apple Silicon birleşik bellek kullanır. Güncel grafik sürücüleri ve desteklenen bir işletim sistemi kullan. İnternet bağlantısı gereklidir.')} <a href="/requirements.json">{t('Full specifications','Tüm özellikler')}</a></p></div>
  </div>
 </section>;
}
