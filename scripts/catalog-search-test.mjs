import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseFilters,searchCatalog,catalogCounts} from '../src/catalog-search.mjs';
import {validateCatalog,guideOffers,GUIDE_QUERIES} from '../src/catalog-model.mjs';
import {render} from '../src/render.mjs';
const product=(id,name,price,rocket=false)=>({productId:id,productName:name,productPrice:price,isRocket:rocket,productImage:'https://t2c.coupangcdn.com/test.png',productUrl:'https://coupa.ng/test',categoryName:'電子配件'});
const one=product(1,'USB-C 充電器',499,true),two=product(2,'USB-C 充電線',199),three=product(3,'洗衣精',99,true);
const snapshot={version:1,fetchedAt:new Date().toISOString(),deals:[one,three],categories:[{categoryId:11,categoryName:'電子配件',available:true,products:[two,one]}],guides:{'usb-c-phone-charger':[one]}};
const catalog=validateCatalog(snapshot);
const run=q=>searchCatalog(catalog,parseFilters(new URLSearchParams(q))).map(p=>p.productId);
assert.deepEqual(run(''),['1','3','2']);
assert.deepEqual(run('q=USB-C&sort=price-asc'),['2','1']);
assert.deepEqual(run('q=ＵＳＢ－Ｃ+充電線'),['2']);
assert.deepEqual(run('category=11&max=200'),['2']);
assert.deepEqual(run('category=deals&rocket=1&sort=price-desc'),['1','3']);
assert.deepEqual(run('min=400&max=200'),[]);
assert.deepEqual(run('q=missing'),[]);
assert.deepEqual(run('min=-1&sort=invalid'),['1','3','2']);
assert.equal(parseFilters(new URLSearchParams('q='+('x'.repeat(100)))).q.length,80);
const guides=JSON.parse(await readFile('data/guides.json','utf8'));
const pages=render(guides,[],'',snapshot,new URLSearchParams('q=USB-C&max=200'));
const html=pages['search/index.html'];
assert(html.includes('USB-C 充電線'));assert(!html.includes('USB-C 充電器</h3>'));assert(html.includes('找到 <strong>1</strong> 筆商品'));
assert(pages['index.html'].includes('今天想買什麼？'));assert(pages['index.html'].includes('id="daily-deals"'));
assert(render(guides,[])['search/index.html'].includes('商品資料暫未同步'));
const evil=render(guides,[],'',snapshot,new URLSearchParams('q='+encodeURIComponent('"><script>alert(1)</script>')))['search/index.html'];
assert(!evil.includes('<script>alert(1)</script>'));
assert(render(guides,[],'',snapshot,new URLSearchParams('min=500&max=10'))['search/index.html'].includes('最低價格不能高於最高價格'));
console.log('Shopping discovery tests passed');

assert.deepEqual(catalogCounts(catalog),{deals:2,categoryProducts:2,guideProducts:1,keywordProducts:0,sourceRows:5,uniqueProducts:3,duplicateRows:2});assert(pages['search/index.html'].includes('全站 3 件不重複商品'));assert(pages['search/index.html'].includes('data-product-image'));assert(pages['search/index.html'].includes('assets/product-image.js'));console.log('Catalog count checks passed');

const expanded=validateCatalog({...snapshot,expanded:[product(4,'無線滑鼠',299),one]});assert.equal(catalogCounts(expanded).uniqueProducts,4);assert.equal(searchCatalog(expanded,parseFilters(new URLSearchParams('q=無線滑鼠'))).length,1);

assert.deepEqual(Object.keys(GUIDE_QUERIES).sort(),guides.map(g=>g.slug).sort());
const coverageSnapshot={...snapshot,expanded:[product(4,'無線滑鼠',299),product(5,'成人尿布',399),product(6,'嬰兒尿布',0),{...product(7,'嬰兒尿布',399),productUrl:'https://evil.example/product'}]};
const coverage=validateCatalog(coverageSnapshot);
assert.deepEqual(guideOffers(coverage,'usb-c-cable-60w-100w').map(p=>p.productId),['2']);
assert.deepEqual(guideOffers(coverage,'detergent-unit-price').map(p=>p.productId),['3']);
assert.deepEqual(guideOffers(coverage,'wireless-mouse').map(p=>p.productId),['4']);
assert.deepEqual(guideOffers(coverage,'diaper-unit-price'),[]);
assert.deepEqual(guideOffers(null,'wireless-mouse'),[]);
const coveragePages=render(guides,[],'',coverageSnapshot);
for(const slug of ['usb-c-cable-60w-100w','detergent-unit-price','wireless-mouse']){const html=coveragePages['guides/'+slug+'/index.html'];assert(html.includes('id="guide-products"'));assert(html.includes('rel="sponsored nofollow noopener noreferrer"'));}
assert(!coveragePages['guides/diaper-unit-price/index.html'].includes('id="guide-products"'));
const coverageFetched=Date.parse(coverageSnapshot.fetchedAt);
assert.doesNotThrow(()=>validateCatalog(coverageSnapshot,new Date(coverageFetched+7199999)));
assert.throws(()=>validateCatalog(coverageSnapshot,new Date(coverageFetched+7200000)));

// Reject accessories regardless of where the exclusion occurs in the title.
const detergentCoverage=validateCatalog({...snapshot,expanded:[product(81,'空瓶 洗衣精',99),product(82,'洗衣精 空瓶',99),product(83,'洗衣精瓶',99),product(84,'洗衣精收納架',99),product(85,'濃縮洗衣精 補充包',99)],guides:{...snapshot.guides,'detergent-unit-price':[product(86,'空瓶 洗衣精',99)]}});
assert.deepEqual(guideOffers(detergentCoverage,'detergent-unit-price').map(p=>p.productId),['3','85']);
assert.deepEqual(detergentCoverage.guides['detergent-unit-price'],[]);

import {productBenefits} from '../src/product-benefits.mjs';
const benefitFixture=product(91,'65W GaN 三孔充電器',799,true);
const bankFixture=product(92,'10000mAh 自帶線行動電源',599);
const storageFixture=product(93,'透明可堆疊收納箱',299);
const unknownFixture=product(94,'未辨識商品',399);
const negativeFixture=product(95,'充電器 不支援 PD',99);
assert(productBenefits(benefitFixture).advantages.some(v=>v.includes('多孔')));
assert(productBenefits(benefitFixture).advantages.some(v=>v.includes('氮化鎵')));
assert(productBenefits(bankFixture).advantages.some(v=>v.includes('少帶一條')));
assert(productBenefits(storageFixture).advantages.some(v=>v.includes('不用每次打開')));
assert.equal(productBenefits(unknownFixture),null);
assert.equal(productBenefits(negativeFixture),null);
assert.equal(productBenefits(product(96,'充電器收納包',99)),null);
assert.equal(productBenefits(product(97,'充電器 充電線 組合',99)),null);
assert.equal(productBenefits(product(98,'USB-C 充電器',199)).advantages.length,0);
const benefitSnapshot={...snapshot,deals:[benefitFixture,bankFixture,unknownFixture],categories:[{categoryId:11,categoryName:'電子配件',available:true,products:[benefitFixture,storageFixture]}],guides:{'usb-c-phone-charger':[benefitFixture]}};
const benefitPages=render(guides,[],'',benefitSnapshot);
for(const path of ['index.html','search/index.html','deals/index.html','categories/11/index.html','guides/usb-c-phone-charger/index.html']){
 const html=benefitPages[path];
 assert(html.includes('class="product-benefits"'),path);
 assert(html.includes('減少攜帶多個充電器'),path);
 assert(html.includes('rel="sponsored nofollow noopener noreferrer"'),path);
}
assert(!benefitPages['compare/index.html'].includes('class="product-benefits"'));
const unknownOnly=render(guides,[],'',benefitSnapshot,new URLSearchParams('q=未辨識商品'))['search/index.html'];
assert(!unknownOnly.includes('class="product-benefits"'));
console.log('Product benefits tests passed');


// Winter foot bath: only product-name matches, no baths salts or accessories.
const footBathProducts={...snapshot,expanded:[
 product(151,'Kinyo 自動按摩恆溫足浴機 IFM6003',1266),
 product(152,'可摺疊電動足浴盆 恆溫加熱',2860),
 product(153,'足浴機泡腳專用浴鹽',199),
 product(154,'按摩泡腳桶替換零件',299)
]};
assert.deepEqual(guideOffers(validateCatalog(footBathProducts),'foot-bath').map(p=>p.productId),['151','152']);
const footBathPage=render(guides,[],'',footBathProducts)['guides/foot-bath/index.html'];
assert(footBathPage.includes('Kinyo 自動按摩恆溫足浴機'));
assert(footBathPage.includes('相關商品')&&footBathPage.includes('參考資料與編輯說明'));
assert(render(guides,[],'https://hicrewapps.com')['sitemap.xml'].includes('/guides/foot-bath/'));

// New household and travel guides: validated matching offers only, indexed with existing SEO contract.
for(const [i,[slug,good,bad]] of [["dehumidifier","日立 12L 除濕機","除濕機專用濾網"],["air-purifier","家用 HEPA 空氣清淨機","空氣清淨機專用濾網"],["air-fryer","5L 氣炸鍋","氣炸鍋專用烘焙紙"],["robot-vacuum","掃拖機器人 自動集塵","掃地機器人替換拖布"],["cordless-vacuum","手持無線吸塵器","無線吸塵器替換濾網"],["rice-cooker","IH 電子鍋 6人份","電子鍋專用內鍋"],["electric-kettle","1.5L 不鏽鋼快煮壺","快煮壺替換底座"],["hand-warmer","手握式暖暖包 30入","暖暖包收納袋"],["down-duvet","雙人 90% 羽絨被","羽絨被專用被套"],["luggage","20吋登機箱 萬向輪","行李箱保護套"]].entries()){
 const goodId=200+i*2,badId=goodId+1;
 const fresh={...snapshot,expanded:[product(goodId,good,999),product(badId,bad,199)]};
 assert.deepEqual(guideOffers(validateCatalog(fresh),slug).map(p=>p.productId),[String(goodId)],slug);
 const guidePage=render(guides,[],'',fresh)['guides/'+slug+'/index.html'];
 assert(guidePage.includes(good)&&guidePage.includes('參考資料與編輯說明'),slug);
 assert(render(guides,[],'https://hicrewapps.com')['sitemap.xml'].includes('/guides/'+slug+'/'),slug);
}
