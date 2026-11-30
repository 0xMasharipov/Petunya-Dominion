import type {Locale} from '../../../../packages/content/src/index.ts';

export const COPYRIGHT='© 2026 0xMasharipov';
export function ProjectCredits({locale}:{locale:Locale}){
 const en=locale==='en';
 return <><p><strong>{COPYRIGHT}</strong></p><p>{en?'Game development and original project assets by 0xMasharipov. Third-party assets remain under their respective licenses.':'Oyun geliştirme ve özgün proje varlıkları: 0xMasharipov. Üçüncü taraf varlıkları kendi lisanslarına tabidir.'}</p>
  <p>Free 3D Modular Game Assets for Prototyping · Rgsdev · CC0</p>
  <p>KayKit · Kay Lousberg · CC0</p>
  <p>Ultimate Nature Pack / Farm Animals Animated · Quaternius · CC0</p>
  <p>Phosphor Icons · MIT<br/>Cinzel / Manrope · SIL Open Font License</p>
  <p>{en?'Asset creators and other providers retain the rights described in their licenses.':'Varlık üreticileri ve diğer sağlayıcılar, lisanslarında belirtilen haklarını korur.'}</p></>;
}
