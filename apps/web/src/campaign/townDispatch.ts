// SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
// SPDX-FileCopyrightText: 2026 0xMasharipov
import {SCALE,type Locale} from '../../../../packages/content/src/index.ts';
import {space} from '../../../../packages/simulation/src/inventory.ts';
import {residenceCapacity} from '../../../../packages/simulation/src/citizens.ts';
import type {PlayerView} from '../../../../packages/simulation/src/types.ts';
import type {Incident} from '../../../../packages/simulation/src/world-types.ts';
export const incidentVoices={
 refugees:{speaker:['The ferryman','Kayıkçı'],title:['Room for a few more?','Birkaç kişiye daha yer var mı?'],body:['Families have arrived at the quay with their belongings. A meal and a spare room would give them a new beginning.','Aileler eşyalarıyla rıhtıma geldi. Bir öğün yemek ve boş bir oda onlara yeni bir başlangıç sağlayabilir.'],effect:['15 bread · up to 12 residents in vacant homes · +5 reputation','15 ekmek · boş konutlara en fazla 12 kişi · +5 itibar'],accept:['Welcome the families','Aileleri karşıla']},
 guild:{speaker:['The guild factor','Lonca temsilcisi'],title:['A bargain at the docks','Rıhtımda bir pazarlık'],body:['A merchant has a shipment of tools to spare. The price is fair, but the guild expects a louder voice in town.','Bir tüccarın elinde fazladan alet var. Fiyat uygun, ancak lonca kasabada daha fazla söz sahibi olmayı bekliyor.'],effect:['150 gold → 20 tools · +8 unrest','150 altın → 20 alet · +8 huzursuzluk'],accept:['Buy the shipment','Yükü satın al']},
 festival:{speaker:['The innkeeper','Hancı'],title:['Let the town celebrate','Kasaba kutlasın'],body:['The tables are ready and someone has brought a fiddle. Your citizens ask for an evening away from the workshop.','Masalar hazır, biri keman getirmiş. Vatandaşlarınız atölyeden uzakta bir akşam geçirmek istiyor.'],effect:['120 gold · −20 unrest · 3 minutes of relief · +5 satisfaction · +20 service prestige','120 altın · −20 huzursuzluk · 3 dakika rahatlama · +5 memnuniyet · +20 hizmet saygınlığı'],accept:['Sponsor the festival','Şenliği destekle']},
 storm:{speaker:['The lookout','Gözcü'],title:['Dark water on the horizon','Ufukta kararan sular'],body:['The lookout has spotted a squall. Recall available ships now, or bring them home yourself before the weather turns.','Gözcü bir fırtına gördü. Uygun gemileri şimdi geri çağırın veya hava bozmadan kendiniz limana getirin.'],effect:['100 gold · recall available ships · exposed ships risk damage','100 altın · uygun gemileri geri çağır · açık denizdeki gemiler hasar görebilir'],accept:['Recall the ships','Gemileri geri çağır']},
 thief:{speaker:['The watch captain','Bekçibaşı'],title:['Caught in the market','Pazarda yakalandı'],body:['Citizens seized a thief with a purse from the treasury strongbox. The crowd is waiting to hear the sentence.','Vatandaşlar, hazine sandığından kese çalan bir hırsızı yakaladı. Kalabalık cezayı duymayı bekliyor.'],effect:['Execute: −6 unrest, −1 reputation · Pardon: +40 gold fine, +2 reputation','İdam: −6 huzursuzluk, −1 itibar · Bağışla: +40 altın ceza, +2 itibar'],accept:['Execute the thief','Hırsızı idam et'],decline:['Pardon to hard labour','Bağışla, çalışmaya gönder']},
 spy:{speaker:['The watch captain','Bekçibaşı'],title:['A foreign agent in the cells','Zindanda yabancı bir ajan'],body:['The watch caught a stranger copying the harbor ledgers. Whoever sent the agent will hear what you decide.','Bekçiler, liman defterlerini kopyalayan bir yabancıyı yakaladı. Ajanı gönderen, kararınızı öğrenecek.'],effect:['Execute: −3 unrest · Ransom: the sender pays up to 600 gold · No ruling: executed','İdam: −3 huzursuzluk · Fidye: gönderen en fazla 600 altın öder · Karar yoksa idam edilir'],accept:['Execute the agent','Ajanı idam et'],decline:['Ransom the agent home','Fidyeyle geri gönder']}
} as const;
export function incidentBlock(view:PlayerView,incident:Incident,locale:Locale){
 const tr=locale==='tr',t=view.settlements.find(s=>s.id===incident.settlementId);if(!t||t.occupiedBy)return tr?'Yerleşim kullanılamıyor.':'Settlement unavailable.';
 if(incident.kind==='thief'||incident.kind==='spy')return '';
 if(incident.kind==='refugees'){
  if(t.inventory.available.bread<15*SCALE)return tr?'15 ekmek gerekli.':'Requires 15 bread.';
  if(!view.buildings.some(b=>b.settlementId===t.id&&b.kind==='residence'&&!b.construction&&b.health>0&&b.enabled&&b.residents<residenceCapacity(b)))return tr?'Önce boş konut sağlayın.':'Provide vacant housing first.';
 }else{
  const cost=incident.kind==='guild'?150:incident.kind==='festival'?120:100;if(view.nation.gold<cost*SCALE)return tr?`${cost} altın gerekli.`:`Requires ${cost} gold.`;
  if(incident.kind==='guild'&&space(t.inventory)<20*SCALE)return tr?'Depoda 20 birim boş yer gerekli.':'Requires room for 20 goods in storage.';
 }
 return '';
}
