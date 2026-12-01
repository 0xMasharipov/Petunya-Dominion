type Text={en:string;tr:string};
/** In-game captures shown on the download page. Files are produced by tools/prepare-website-art.mjs. */
export const SCREENSHOTS:{id:string;title:Text;caption:Text;alt:Text}[]=[
 {id:'harbor',title:{en:'A harbour of your own',tr:'Sana ait bir liman'},caption:{en:'Stone quays and timber jetties reach into the bay where your first ship landed.',tr:'Taş rıhtımlar ve ahşap iskeleler, ilk geminin demirlediği koya uzanır.'},alt:{en:'A trading harbour with stone quay and jetties beside turquoise water',tr:'Turkuaz suyun kıyısında taş rıhtımlı ve iskeleli bir ticaret limanı'}},
 {id:'town',title:{en:'A town that works',tr:'İşleyen bir kasaba'},caption:{en:'Homes, farms and workshops joined by roads, each one doing its part.',tr:'Yollarla birbirine bağlanan evler, çiftlikler ve atölyeler; her biri görevinin başında.'},alt:{en:'A settlement of houses, farms and workshops joined by roads',tr:'Yollarla bağlanmış evler, çiftlikler ve atölyelerden oluşan bir yerleşim'}},
 {id:'mountain',title:{en:'Under the mountain',tr:'Dağın eteğinde'},caption:{en:'Every island keeps its ore beneath a snow-capped massif ringed with pines.',tr:'Her ada cevherini, çamlarla çevrili karlı bir dağın eteğinde saklar.'},alt:{en:'A ridged mountain with a snow cap and pine forest on its foothills',tr:'Etekleri çam ormanıyla kaplı, zirvesi karlı sırtlı bir dağ'}},
 {id:'winter',title:{en:'First snow',tr:'İlk kar'},caption:{en:'Winter whitens fields and rooftops, and the harvest thins until spring.',tr:'Kış tarlaları ve çatıları beyaza bürür; hasat bahara kadar azalır.'},alt:{en:'Snow settling in patches over an island while flakes fall',tr:'Kar taneleri düşerken adanın üzerine yer yer yağan kar'}},
 {id:'coast',title:{en:'Open water',tr:'Açık deniz'},caption:{en:'Surf rolls onto every beach, and beyond it lie rivals, copper and oil.',tr:'Dalgalar her kumsala vurur; ötesinde rakipler, bakır ve petrol var.'},alt:{en:'A wide view of an island coast with surf and deep blue sea',tr:'Dalgalı kıyısı ve koyu mavi deniziyle bir adanın geniş görünümü'}},
 {id:'herd',title:{en:'Wild country',tr:'Yaban topraklar'},caption:{en:'Herds graze the land you have not settled yet, different in every campaign.',tr:'Henüz yerleşmediğin topraklarda sürüler otlar; her seferde başka bir yerde.'},alt:{en:'Wild animals grazing among trees',tr:'Ağaçların arasında otlayan yaban hayvanlar'}},
];
export const screenshot=(id:string,width:480|960|1920)=>`/assets/website/shots/${id}-${width}.webp`;
export const UNIT_PORTRAITS:{id:string;name:Text}[]=[
 {id:'frigate',name:{en:'Frigate',tr:'Fırkateyn'}},
 {id:'line_infantry',name:{en:'Line infantry',tr:'Hat piyadesi'}},
 {id:'dragoons',name:{en:'Dragoons',tr:'Dragonlar'}},
 {id:'field_guns',name:{en:'Field gun battery',tr:'Sahra topu bataryası'}},
 {id:'rifle_company',name:{en:'Rifle company',tr:'Tüfek bölüğü'}},
 {id:'ironclad',name:{en:'Ironclad',tr:'Zırhlı gemi'}},
];
export const GOODS_RIBBON=['planks','bread','fish','bricks','wool','cloth','garments','beer','iron','steel','tools','glass','paper','medicine','gems','machinery','weapons','fuel'];
