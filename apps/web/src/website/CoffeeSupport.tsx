import {ArrowUpRight} from '@phosphor-icons/react';

export const COFFEE_URL='https://www.buymeacoffee.com/0xmasharipov';
type Locale='en'|'tr';

export function CoffeeSupportLink({locale,compact=false}:{locale:Locale;compact?:boolean}){
 const label=locale==='en'?'Buy me a coffee':'Bir kahve ısmarla';
 return <a className={compact?'coffee-quick-link':'coffee-button'} href={COFFEE_URL} target="_blank" rel="noopener noreferrer">
  {compact&&<img src="/assets/website/support/coffee-160.webp" width="44" height="40" alt=""/>}
  <span>{label}</span><ArrowUpRight size={18} weight="bold" aria-hidden="true"/>
 </a>;
}

export function CoffeeSupport({locale}:{locale:Locale}){
 const en=locale==='en';
 return <section id="support" className="coffee-support site-container" aria-labelledby="coffee-heading">
  <div className="coffee-support-inner">
   <img className="coffee-illustration" src="/assets/website/support/coffee-640.webp" srcSet="/assets/website/support/coffee-320.webp 320w, /assets/website/support/coffee-640.webp 640w" sizes="(max-width: 768px) 220px, 200px" width="640" height="585" alt="" loading="lazy"/>
   <div className="coffee-copy"><h2 id="coffee-heading">{en?'A coffee for the next voyage.':'Bir sonraki yolculuk için bir kahve.'}</h2><p>{en?'Petunya Dominion is free to play. If you’d like to support its development, you can buy me a coffee.':'Petunya Dominion ücretsiz. Geliştirme çalışmalarına destek olmak istersen bana bir kahve ısmarlayabilirsin.'}</p></div>
   <div className="coffee-action"><CoffeeSupportLink locale={locale}/><small>{en?'Optional support via Buy Me a Coffee':'Buy Me a Coffee üzerinden gönüllü destek'}</small></div>
  </div>
 </section>;
}
