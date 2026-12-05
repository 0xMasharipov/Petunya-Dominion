// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {ArrowUpRight,Heart} from '@phosphor-icons/react';
export const SUPPORT_URL='https://www.buymeacoffee.com/0xmasharipov';
type Locale='en'|'tr';
export function SupportLink({locale,compact=false}:{locale:Locale;compact?:boolean}){
 const label=locale==='en'?'Support development':'Geliştirmeye destek ol';
 return <a className={compact?'support-quick-link':'site-button primary support-button'} href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" aria-label={label}><Heart size={compact?18:20} aria-hidden="true"/><span>{label}</span>{!compact&&<ArrowUpRight size={19} aria-hidden="true"/>}</a>;
}
export function SupportDevelopment({locale}:{locale:Locale}){
 const en=locale==='en';
 return <section id="support" className="support-section" aria-labelledby="support-heading"><div><h3 id="support-heading">{en?'Help build what comes next.':'Sıradakini birlikte inşa edelim.'}</h3><p>{en?'If you enjoy the world I’m building, you can support its continued development. Every contribution is appreciated.':'Kurduğum dünyayı sevdiysen geliştirme çalışmalarına destek olabilirsin. Her katkın benim için değerli.'}</p></div><div className="support-action"><SupportLink locale={locale}/><small>{en?'Optional support. The game is free to play.':'Gönüllü destek. Oynamak ücretsiz.'}</small></div></section>;
}
