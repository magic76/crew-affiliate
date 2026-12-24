export const SHOPPING_KEYWORDS=Object.freeze(["足浴機","恆溫泡腳機","按摩泡腳桶","折疊足浴機","發熱衣","保暖內衣","羊毛保暖內衣","羽絨外套","羽絨衣","化纖保暖外套","加濕器","超音波加濕器","蒸發式加濕器","電熱毯","單人電熱毯","雙人電熱毯","電暖器","陶瓷電暖器","葉片式電暖器","鹵素電暖器","65W GaN 充電器","100W 充電器","45W PPS 充電器","20W USB C 充電器","100W USB C 充電線","240W USB C 充電線","行動電源 10000mAh","行動電源 20000mAh","USB C 集線器","HDMI 傳輸線","無線滑鼠","無線鍵盤","筆電支架","手機支架","旅行轉接頭","延長線","抽取式衛生紙 箱購","捲筒衛生紙","廚房紙巾","濕紙巾","嬰兒尿布 L","嬰兒尿布 M","嬰兒拉拉褲","濃縮洗衣精","洗衣膠囊","洗衣精 補充包","洗碗精","洗碗機 清潔錠","垃圾袋","保鮮袋","保鮮盒","洗碗海綿","除濕盒","衣架","收納箱","牙刷","牙膏","電動牙刷 替換刷頭","保溫瓶","濾水壺 濾芯","除濕機","空氣清淨機","空氣清淨機 濾網","氣炸鍋","掃地機器人","無線吸塵器","電子鍋","快煮壺","暖暖包","羽絨被","行李箱","登機箱","萬用轉接頭","旅行充電器","多孔充電器","USB-C 充電線","無線充電座","餐具洗潔精","暖風機","保暖襪","冬季毛毯","電動牙刷","掃除用品","拖把","洗衣籃","便當盒","不沾鍋","浴室防滑墊","旅行收納袋","筆電包","電腦螢幕","藍牙耳機","電腦椅","桌燈","衛生棉","洗髮精","沐浴乳","保鮮膜","鋁箔紙","口罩","保暖手套","圍巾","乾洗手","除塵紙拖把","水垢清潔劑","廚房油污清潔劑","洗衣槽清潔劑","馬桶清潔錠"]);
export const MAX_EXPANDED_PRODUCTS=850;
export const TARGET_UNIQUE_PRODUCTS=1000;
export const CATALOG_MAX_BYTES=2*1024*1024;
export const GUIDE_QUERIES=Object.freeze({
  'usb-c-phone-charger':{keyword:'USB-C 充電器',alternate:'20W 充電器',match:/充電器|充電頭|charger/i},
  'usb-c-cable-60w-100w':{keyword:'USB-C 充電線',alternate:'Type C 充電線',match:/充電線|傳輸線|線材|cable/i},
  'travel-multiport-charger':{keyword:'多孔 充電器',alternate:'65W GaN 充電器',match:/(?=.*(?:充電器|充電頭|charger))(?=.*(?:多孔|雙孔|三孔|四孔|[2345]\s*(?:孔|port)|[234]C[123]?A?))/i}
  ,'tissue-unit-price':{keyword:'抽取式衛生紙',match:/衛生紙/i},
  'diaper-unit-price':{keyword:'嬰兒尿布',match:/^(?!.*(?:成人|寵物|看護|尿布墊|尿布台|尿布袋))(?=.*(?:尿布|紙尿褲|拉拉褲))/i},
  'galaxy-pps-charger':{keyword:'45W PPS 充電器',match:/(?=.*45\s*w)(?=.*(?:充電器|充電頭|charger))/i},
  'power-bank-capacity':{keyword:'行動電源',match:/行動電源|power bank/i},
  'usb-c-hub-hdmi':{keyword:'USB C 集線器',match:/集線器|擴充基座|hub|多功能轉接/i},
  'kitchen-paper-unit-price':{keyword:'廚房紙巾',alternate:'廚房吸油紙',match:/^(?!.*(?:烘焙紙|氣炸鍋|墊紙|矽膠|臉|吸油面紙))(?=.*(?:廚房紙巾|廚房用紙|廚房吸油紙|吸油紙巾|廚房擦手紙))/i},
  'detergent-unit-price':{keyword:'洗衣精',match:/^(?!.*(?:空瓶|洗衣精瓶|洗衣精收納))(?=.*洗衣精)/i},
  "charger-safety":{keyword:"充電器",match:/充電器|充電頭|charger/i},
  "extension-cord":{keyword:"延長線",match:/延長線|電源線組/i},
  "travel-plug-adapter":{keyword:"旅行轉接頭",alternate:"萬用轉接頭",match:/旅行轉接|萬用轉接|轉接插頭|國際轉接|(?:萬國|全球|旅用|旅行|國際|萬用).*(?:插頭|插座|轉接)/i},
  "hdmi-cable-4k":{keyword:"HDMI 傳輸線",match:/HDMI.*(?:線|cable)|(?:線|cable).*HDMI/i},
  "wireless-mouse":{keyword:"無線滑鼠",match:/(?:無線|藍牙).*(?:滑鼠|mouse)|(?:滑鼠|mouse).*(?:無線|藍牙)/i},
  "wireless-keyboard":{keyword:"無線鍵盤",match:/(?:無線|藍牙).*(?:鍵盤|keyboard)|(?:鍵盤|keyboard).*(?:無線|藍牙)/i},
  "laptop-stand":{keyword:"筆電支架",match:/筆電支架|筆記型電腦支架|laptop stand/i},
  "wireless-charger":{keyword:"無線充電器",alternate:"無線充電座",match:/無線充電器|無線充電座|wireless charger/i},
  "food-container":{keyword:"保鮮盒",match:/保鮮盒|便當盒|食品容器/i},
  "storage-box-size":{keyword:"收納箱",match:/收納箱|收納盒|整理箱/i},
  "vacuum-bottle":{keyword:"保溫瓶",match:/保溫瓶|保溫杯|保溫壺/i},
  "water-filter-cartridge":{keyword:"濾水壺 濾芯",match:/濾芯|濾水壺/i},
  "moisture-absorber":{keyword:"除濕盒",alternate:"除濕劑",match:/^(?!.*(?:除濕機|食品|藥品|電子|相機))(?=.*(?:除濕盒|除濕桶|除濕袋|除濕包|除濕劑|除濕補充|防潮盒|衣櫃除濕))/i},
  "toothbrush-refill":{keyword:"電動牙刷 替換刷頭",match:/刷頭|替換刷|替換頭/i},
  "clothes-hanger":{keyword:"衣架",match:/衣架|衣褲架/i},
  "garbage-bag-size":{keyword:"垃圾袋",match:/垃圾袋|清潔袋/i},
  "wet-wipes-unit-price":{keyword:"濕紙巾",match:/濕紙巾|濕巾/i},
  "dish-liquid-unit-price":{keyword:"洗碗精",alternate:"餐具洗潔精",match:/洗碗精|餐具洗潔/i},
  "dishwasher-tablets":{keyword:"洗碗錠",match:/洗碗錠|洗碗塊|洗碗機.*(?:清潔錠|洗劑|洗滌錠)/i},
  "laundry-capsule":{keyword:"洗衣膠囊",match:/洗衣膠囊|洗衣球|洗衣凝珠/i},
  'electric-heater':{keyword:'電暖器',match:/^(?!.*(?:遙控器|替換燈管|零件|防塵罩|電熱毯))(?=.*(?:電暖器|暖風機|暖爐|電熱器))/i},
  'electric-blanket':{keyword:'電熱毯',match:/^(?!.*(?:控制器單售|替換線|零件|收納袋))(?=.*(?:電熱毯|電暖毯|電熱床墊|電毯|電熱被))/i},
  'humidifier':{keyword:'加濕器',match:/^(?!.*(?:除濕機|除濕盒|替換濾芯|濾芯單售|棉棒單售|零件|精油單售))(?=.*(?:加濕器|加溼器|加濕機|加溼機|水氧機|humidifier))/i},
  'down-jacket':{keyword:'羽絨外套',match:/^(?!.*(?:羽絨被|羽絨枕|羽絨睡袋|羽絨清潔劑|羽絨洗劑))(?=.*(?:羽絨(?:外套|衣|夾克)|保暖外套|鋪棉外套|棉服|down jacket|puffer jacket))/i},
  'thermal-underwear':{keyword:'發熱衣',match:/^(?!.*(?:USB|電熱衣|電熱背心|電池|暖暖包|發熱襪|發熱褲))(?=.*(?:發熱衣|保暖內衣|保暖上衣|刷毛內衣|HEATTECH|thermal underwear))/i},
  'foot-bath':{keyword:'足浴機',match:/^(?!.*(?:浴鹽|浴包|藥包|泡腳粉|泡腳袋|替換|配件|收納袋|防塵蓋|純木桶))(?=.*(?:足浴機|泡腳機|電動(?:足浴盆|泡腳桶)|恆溫足浴盆|按摩泡腳桶))/i},
  "dehumidifier":{keyword:"除濕機",match:/^(?!.*(?:除濕盒|除濕袋|濾網單售|濾芯|排水管|專用濾網|防塵罩|零件|替換))(?=.*(?:除濕機|抽濕機|dehumidifier))/i},
  "air-purifier":{keyword:"空氣清淨機",match:/^(?!.*(?:濾網單售|替換|專用濾網|濾芯|耗材|零件|防塵罩))(?=.*(?:空氣清淨機|空氣清潔機|空氣淨化器|air purifier))/i},
  "air-fryer":{keyword:"氣炸鍋",match:/^(?!.*(?:烘焙紙|墊紙|專用紙|矽膠墊|替換|配件|零件|專用炸籃|清潔刷))(?=.*(?:氣炸鍋|空氣炸鍋|air fryer))/i},
  "robot-vacuum":{keyword:"掃地機器人",match:/^(?!.*(?:替換|耗材|專用濾網|濾芯|集塵袋|替換拖布|配件|零件|邊刷|主刷單售))(?=.*(?:掃地機器人|掃拖機器人|掃地機器|robot vacuum))/i},
  "cordless-vacuum":{keyword:"無線吸塵器",match:/^(?!.*(?:替換|專用濾網|濾芯|集塵袋|配件|零件|充電器單售|電池單售|吸頭單售|掃地機器人))(?=.*(?:無線|充電式|cordless))(?=.*(?:吸塵器|吸塵機|vacuum))/i},
  "rice-cooker":{keyword:"電子鍋",match:/^(?!.*(?:內鍋單售|替換|專用內鍋|零件|配件|電源線單售|蒸盤單售|米杯單售))(?=.*(?:電子鍋|電飯鍋|rice cooker))/i},
  "electric-kettle":{keyword:"快煮壺",match:/^(?!.*(?:替換|零件|配件|底座單售|壺蓋單售|電源線單售|水垢清潔劑))(?=.*(?:快煮壺|電熱水壺|電水壺|electric kettle))/i},
  "hand-warmer":{keyword:"暖暖包",match:/^(?!.*(?:充電式|電暖|暖手寶|暖暖包收納袋|暖暖包套|暖暖包袋|空袋|零件))(?=.*(?:暖暖包|暖暖貼|暖貼))/i},
  "down-duvet":{keyword:"羽絨被",alternate:"鵝絨被",match:/^(?!.*(?:被套|枕套|床包|枕頭|羽絨枕|羽絨衣|羽絨外套|睡袋|清潔劑|收納袋|替換))(?=.*(?:(?:羽絨|羽毛|鵝絨|鴨絨)(?:冬)?被|down duvet))/i},
  "luggage":{keyword:"行李箱",match:/^(?!.*(?:保護套|收納袋|行李牌|束帶|替換|零件|配件|輪子單售|秤重器|行李秤))(?=.*(?:行李箱|旅行箱|登機箱|suitcase))/i}
  ,'household-paper-recommendations':{keyword:'衛生紙推薦',alternate:'衛生紙',match:/^(?!.*(?:衛生紙架|衛生紙盒|衛生紙套|衛生紙收納|濕紙巾|濕巾|廚房紙巾|廚房用紙))(?=.*衛生紙)/i},
  'bulk-buying-household-goods':{keyword:'衛生紙 箱購',alternate:'日用品 箱購',match:/衛生紙|廚房紙巾|廚房用紙|濕紙巾|濕巾/i},
'electrostatic-duster-mop':{keyword:'除塵紙拖把',alternate:'靜電除塵紙',match:/^(?!.*(?:濕拖巾|拖把水桶|拖把桿單售|替換桿))(?=.*(?:除塵紙|靜電紙|除塵拖把|靜電拖把))/i},
'bathroom-limescale-cleaner':{keyword:'浴室水垢清潔劑',alternate:'水垢清潔劑',match:/^(?!.*(?:除濕|水垢濾芯|濾水))(?=.*(?:水垢|皂垢|浴室清潔|浴廁清潔))/i},
'kitchen-degreaser':{keyword:'廚房油污清潔劑',alternate:'重油污清潔劑',match:/^(?!.*(?:洗碗精|餐具洗潔|洗碗機|卸妝|衣物|洗衣|工業|汽車|引擎|機車))(?=.*(?:油污|廚房(?:清潔|去油|除油)|抽油煙機清潔|瓦斯爐清潔|爐台清潔|爐具清潔|流理台清潔|油漬清潔|(?:去油|除油)(?:清潔|劑|噴霧)))/i},
'washing-machine-cleaner':{keyword:'洗衣槽清潔劑',alternate:'洗衣機清潔劑',match:/^(?!.*(?:洗衣精|洗衣膠囊|柔軟精))(?=.*(?:洗衣槽|洗衣機槽|槽洗淨|洗衣機清潔))/i},
'toilet-cleaning-tablets':{keyword:'馬桶清潔錠',alternate:'馬桶清潔劑',match:/^(?!.*(?:馬桶刷|馬桶座|免治|通馬桶|疏通))(?=.*(?:馬桶清潔|潔廁|馬桶錠|藍泡泡))/i},
'sanitary-pad-unit-price':{keyword:'衛生棉',alternate:'衛生棉 夜用',match:/^(?!.*(?:衛生棉條|護墊|產褥|看護|收納))(?=.*衛生棉)/i},
'shampoo-unit-price':{keyword:'洗髮精',alternate:'洗髮精 補充包',match:/^(?!.*(?:洗髮皂|乾洗髮|分裝瓶|空瓶))(?=.*(?:洗髮精|洗髮乳))/i},
'body-wash-unit-price':{keyword:'沐浴乳',alternate:'沐浴乳 補充包',match:/^(?!.*(?:沐浴球|沐浴鹽|分裝瓶|空瓶|香皂))(?=.*(?:沐浴乳|沐浴露))/i},
'toothpaste-unit-price':{keyword:'牙膏',alternate:'含氟牙膏',match:/^(?!.*(?:牙刷|牙線|漱口水|牙膏擠壓器|牙膏架))(?=.*牙膏)/i},
'cling-film-foil':{keyword:'保鮮膜',alternate:'鋁箔紙',match:/^(?!.*(?:保鮮盒|保鮮袋|切割器單售))(?=.*(?:保鮮膜|鋁箔紙|鋁箔捲|烘焙紙))/i},
'face-mask':{keyword:'口罩',alternate:'醫療口罩',match:/^(?!.*(?:口罩收納|口罩鏈|口罩支架|布口罩套|面膜))(?=.*(?:口罩|mask))/i},
'warm-socks':{keyword:'保暖襪',alternate:'暖襪',match:/^(?!.*(?:襪子收納|除臭噴霧))(?=.*(?:保暖襪|暖襪|刷毛襪|羊毛襪|發熱襪))/i},
'winter-gloves':{keyword:'保暖手套',alternate:'防寒手套',match:/^(?!.*(?:工作手套|乳膠手套|拋棄式手套|洗碗手套|手套夾))(?=.*(?:保暖手套|防寒手套|觸控手套|刷毛手套))/i},
'scarf':{keyword:'圍巾',alternate:'保暖圍巾',match:/^(?!.*(?:圍巾收納|絲巾扣))(?=.*(?:圍巾|圍脖|脖圍))/i},
'hand-sanitizer-wipes':{keyword:'乾洗手',alternate:'酒精濕巾',match:/^(?!.*(?:嬰兒.*(?:濕巾|濕紙巾)|卸妝|寵物|私密|地板|馬桶|家具|油污|奶瓶))(?=.*(?:乾洗手|酒精濕巾|酒精濕紙巾|酒精棉片|消毒濕巾|消毒濕紙巾|抗菌濕巾|抗菌濕紙巾|手部消毒|消毒凝膠|免水洗手))/i}
});
// Cheap deterministic compatibility fingerprint, not an authentication credential.
// A rule/keyword change must not be published through an older deployment.
const ruleConfig=JSON.stringify([TARGET_UNIQUE_PRODUCTS,MAX_EXPANDED_PRODUCTS,SHOPPING_KEYWORDS,Object.entries(GUIDE_QUERIES).map(([slug,g])=>[slug,g.keyword,g.alternate??'',g.match.source,g.match.flags])]);
let revisionHash=2166136261;
for(let i=0;i<ruleConfig.length;i++)revisionHash=Math.imul(revisionHash^ruleConfig.charCodeAt(i),16777619)>>>0;
export const CATALOG_RULES_REVISION='rules-v2-'+revisionHash.toString(16).padStart(8,'0');
const id=v=>(typeof v==='string'||Number.isSafeInteger(v))&&/^[1-9]\d{0,15}$/.test(String(v))?String(v):null;
const name=v=>typeof v==='string'&&v.trim().length>0&&v.length<=200?v.trim():null;
function safeUrl(value,kind){
  if(typeof value!=='string'||value.length>4096||/[\s\\<>"]/.test(value))return null;
  try{
    const u=new URL(value);
    if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
    const host=u.hostname;
    const valid=kind==='image'?(host==='ads-partners.tw.coupang.com'||host==='coupangcdn.com'||host.endsWith('.coupangcdn.com')):['coupa.ng','link.tw.coupang.com','coupang.onelink.me'].includes(host);
    return valid?u.href:null;
  }catch{return null;}
}
export function isCdnProductImage(value){
  const safe=safeUrl(value,'image');
  return safe!==null&&new URL(safe).hostname!=='ads-partners.tw.coupang.com';
}
export function normalizeProduct(p){
  if(!p||typeof p!=='object')return null;
  const productId=id(p.productId),productName=name(p.productName),primary=safeUrl(p.productImage,'image'),productUrl=safeUrl(p.productUrl,'link');
  const lifestyle=safeUrl(p.lifestyleImageUrl,'image');
  // Only provider-supplied CDN URLs; never derive a CDN URL from a signed image.
  const useLifestyle=!isCdnProductImage(primary)&&isCdnProductImage(lifestyle);
  const productImage=useLifestyle?lifestyle:primary;
  if(!productId||!productName||!productImage||!productUrl||!Number.isFinite(p.productPrice)||p.productPrice<=0)return null;
  return {productId,productName,productImage,productUrl,productPrice:p.productPrice,categoryName:name(p.categoryName)||'',isRocket:p.isRocket===true,...(useLifestyle||(p.imageKind==='lifestyle'&&isCdnProductImage(productImage))?{imageKind:'lifestyle'}:{})};
}
export function normalizeCategory(c){
  const categoryId=id(c?.categoryId),categoryName=name(c?.categoryName);
  return categoryId&&categoryName?{categoryId,categoryName}:null;
}
function unique(rows,normalize,key,max){
  const seen=new Set(),result=[];
  for(const row of rows){const value=normalize(row);if(!value||seen.has(value[key]))continue;seen.add(value[key]);result.push(value);if(result.length===max)break;}
  return result;
}
export function products(rows,max=30){return unique(rows,normalizeProduct,'productId',max);}
export function categories(rows){return unique(rows,normalizeCategory,'categoryId',10);}
export const CATALOG_MAX_AGE_MS=120*60*1000;
export function validateCatalog(snapshot,now=new Date()){
  const fetched=Date.parse(snapshot?.fetchedAt);
  // Conservative preview freshness guard, not a statement of platform-approved retention.
  if(snapshot?.version!==1||!Number.isFinite(fetched)||fetched>now.getTime()+60000||now.getTime()-fetched>=CATALOG_MAX_AGE_MS)throw new Error('Catalog missing, expired, or invalid');
  if(!Array.isArray(snapshot.deals)||!Array.isArray(snapshot.categories)||!snapshot.guides||typeof snapshot.guides!=='object')throw new Error('Invalid catalog shape');
  const deals=products(snapshot.deals);
  const cats=categories(snapshot.categories).map(c=>{
    const row=snapshot.categories.find(v=>String(v.categoryId)===c.categoryId);
    return {...c,available:row.available===true,products:row.available===true&&Array.isArray(row.products)?products(row.products):[]};
  });
  if(!deals.length||!cats.length)throw new Error('Empty catalog');
  const guides=Object.fromEntries(Object.entries(GUIDE_QUERIES).map(([slug,g])=>[slug,products(Array.isArray(snapshot.guides[slug])?snapshot.guides[slug]:[]).filter(p=>g.match.test(p.productName))]));
  const expanded=products(Array.isArray(snapshot.expanded)?snapshot.expanded:[],MAX_EXPANDED_PRODUCTS);
  return {version:1,fetchedAt:new Date(fetched).toISOString(),deals,categories:cats,guides,expanded};
}

// Match only validated current catalog rows; no upstream calls or synthetic offers.
export function guideOffers(catalog,slug){
 const rule=GUIDE_QUERIES[slug];if(!catalog||!rule)return [];
 const pool=[...(catalog.guides[slug]??[]),...catalog.deals,...catalog.categories.flatMap(c=>c.products),...(catalog.expanded??[]),...Object.values(catalog.guides).flat()];
 return products(pool.filter(p=>rule.match.test(p.productName)),8);
}
