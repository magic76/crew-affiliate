import {catalogCounts} from '../src/catalog-search.mjs';
import {writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {syncCatalog,validateCatalog,normalizeProduct,GUIDE_QUERIES,rotatedKeywords,EXPANSION_BUDGET_MS} from '../src/catalog.mjs';
import {SHOPPING_KEYWORDS,TARGET_UNIQUE_PRODUCTS} from '../src/catalog-model.mjs';
import {render} from '../src/render.mjs';

const fixture={productId:123,productName:'USB-C 充電器 cable',productImage:'https://t2c.coupangcdn.com/image/test.png',productUrl:'https://link.tw.coupang.com/re/test',productPrice:199,categoryName:'充電配件',isRocket:true};
const credentials={accessKey:process.env.COUPANG_ACCESS_KEY,secretKey:process.env.COUPANG_SECRET_KEY};
async function verify(snapshot){
  const guides=JSON.parse(await readFile('data/guides.json','utf8'));
  const products=JSON.parse(await readFile('data/products.json','utf8'));
  const files=render(guides,products,'',snapshot);
  assert(files['index.html'].includes('每日特價'));
  assert(files['deals/index.html'].includes('rel="sponsored nofollow noopener noreferrer"'));
  assert(!files['sitemap.xml']);
  for(const [path,html] of Object.entries(files)){
    if(!path.endsWith('.html'))continue;
    assert(html.includes('content="noindex,follow"'));
    assert(!html.includes('impressionUrl'));
    for(const m of html.matchAll(/(?:href|src)="([^"]+)"/g)){
      const target=m[1].split(/[?#]/)[0];
      if(!target||target.startsWith('https:'))continue;
      const resolved=new URL(target,'https://preview.invalid/'+path).pathname.slice(1);
      assert(['assets/site.css','assets/unit-price.js'].includes(resolved)||Object.hasOwn(files,resolved),'Broken preview link');
    }
  }
  assert.throws(()=>render(guides,products,'https://hicrewapps.com',snapshot));
  return Object.keys(files).filter(p=>p.endsWith('.html')).length;
}
if(process.argv.includes('--self-test')){
  const calls=[];
  const snapshot=await syncCatalog({accessKey:'test',secretKey:'secret',expand:false,fetchImpl:async(url,opts)=>{
    const u=new URL(url);calls.push(u.pathname);assert.equal(opts.redirect,'error');
    const rows=u.pathname.endsWith('/hotcategories')?[{categoryId:1,categoryName:'充電配件'}]:[fixture,fixture];
    return {ok:true,status:200,json:async()=>({rCode:'0',data:u.pathname.endsWith('/search')?{productData:rows}:rows})};
  }});
  assert.equal(calls.length,Object.keys(GUIDE_QUERIES).length+4);
  assert.equal(snapshot.deals.length,1);
  assert.equal(snapshot.categories[0].products.length,1);
  assert.equal(snapshot.guides['usb-c-phone-charger'].length,1);
  const when=new Date('2026-12-05T00:00:00Z');
  const later=new Date(when.getTime()+5400000);
  assert.deepEqual([...rotatedKeywords(when)].sort(),[...SHOPPING_KEYWORDS].sort());
  assert.notEqual(rotatedKeywords(when)[0],rotatedKeywords(later)[0]);
  assert(rotatedKeywords(when).includes('除濕機'));
  let nextId=1000;
  const searchCalls=[];
  const provider=async url=>{
    const u=new URL(url);
    if(u.pathname.endsWith('/hotcategories'))return {ok:true,status:200,json:async()=>({rCode:'0',data:[{categoryId:1,categoryName:'充電配件'}]})};
    if(u.pathname.endsWith('/search'))searchCalls.push(u.searchParams.get('keyword'));
    const n=Number(u.searchParams.get('limit')||30);
    const keyword=u.searchParams.get('keyword')||'充電器';
    const productName=keyword==='旅行轉接頭'?'不相容的手機殼':keyword;
    const rows=Array.from({length:n},(_,i)=>({...fixture,productId:++nextId,productName:keyword==='萬用轉接頭'&&i===0?'不相容的手機殼':productName}));
    return {ok:true,status:200,json:async()=>({rCode:'0',data:u.pathname.endsWith('/search')?{productData:rows}:rows})};
  };
  const grown=await syncCatalog({accessKey:'test',secretKey:'secret',now:when,clock:()=>0,delay:async()=>{},fetchImpl:provider});
  const grownValid=validateCatalog(grown,when);
  assert.equal(catalogCounts(grownValid).uniqueProducts,TARGET_UNIQUE_PRODUCTS);
  assert(grown.expansion.keywordRequests>0);
  assert(grown.expansion.skippedKeywords>0);
  assert(grown.expansion.reusedGuideProducts>0);
  assert.equal(new Set(searchCalls).size,searchCalls.length,'successful keyword queries are not repeated');
  assert.equal(grown.expansion.keywordYields.length,grown.expansion.keywordRequests);
  assert(grown.expanded.some(p=>p.productName==='不相容的手機殼'),'valid nonmatching guide rows reused in general search');
  assert(searchCalls.includes('萬用轉接頭'));
  assert(grown.guides['travel-plug-adapter'].length>=5);
  assert(grown.guides['travel-plug-adapter'].every(p=>GUIDE_QUERIES['travel-plug-adapter'].match.test(p.productName)));
  assert(grown.expanded.every(p=>Number(p.productId)>0));
  let fakeTime=0;
  const bounded=await syncCatalog({accessKey:'test',secretKey:'secret',now:when,clock:()=>fakeTime,delay:async()=>{fakeTime+=EXPANSION_BUDGET_MS;},fetchImpl:provider});
  assert.equal(bounded.expansion.keywordRequests,0);
  assert.equal(bounded.expansion.bestCategoryRequests,0);
  assert.equal(bounded.expansion.budgetExhausted,true);
  let rateLimitSeen=false,requestsAfterLimit=0;
  const limited=await syncCatalog({accessKey:'test',secretKey:'secret',now:when,clock:()=>0,delay:async()=>{},fetchImpl:async url=>{
    if(rateLimitSeen)requestsAfterLimit++;
    const u=new URL(url);
    if(u.pathname.endsWith('/search')&&u.searchParams.get('keyword')==='萬用轉接頭'){
      rateLimitSeen=true;return {ok:false,status:429};
    }
    return provider(url);
  }});
  assert(rateLimitSeen);
  assert.equal(limited.expansion.rateLimited,true);
  assert.equal(requestsAfterLimit,0);
  const signed='https://ads-partners.tw.coupang.com/image1/example?signature=original';
  const lifestyle='https://img1.coupangcdn.com/image/lifestyle.png';
  const main='https://img2.coupangcdn.com/image/main.png';
  const signedRow={...fixture,productImage:signed,lifestyleImageUrl:lifestyle};
  assert.equal(normalizeProduct(signedRow).productImage,lifestyle);
  assert.equal(normalizeProduct(signedRow).imageKind,'lifestyle');
  assert.deepEqual(normalizeProduct(normalizeProduct(signedRow)),normalizeProduct(signedRow));
  assert.equal(normalizeProduct({...signedRow,productImage:main}).productImage,main);
  assert.equal(normalizeProduct({...signedRow,productImage:main}).imageKind,undefined);
  assert.equal(normalizeProduct({...signedRow,lifestyleImageUrl:'https://img1.coupangcdn.com.evil.invalid/x'}).productImage,signed);
  assert.equal(normalizeProduct({...signedRow,lifestyleImageUrl:'https://ads-partners.tw.coupang.com/image1/other'}).productImage,signed);
  const imageSnapshot=await syncCatalog({accessKey:'test',secretKey:'secret',expand:false,fetchImpl:async url=>{
    const path=new URL(url).pathname;
    const rows=path.endsWith('/hotcategories')?[{categoryId:1,categoryName:'充電配件'}]:path.endsWith('/search')?[signedRow,{...signedRow,productId:124},{...signedRow,productId:125,productName:'另一款 USB-C 充電器',lifestyleImageUrl:undefined}]:[{...fixture,productImage:main},{...fixture,productId:125,productImage:main}];
    return {ok:true,status:200,json:async()=>({rCode:'0',data:path.endsWith('/search')?{productData:rows}:rows})};
  }});
  const imageRows=validateCatalog(imageSnapshot).guides['usb-c-phone-charger'];
  assert.equal(imageRows[0].productImage,main);
  assert.equal(imageRows[0].imageKind,undefined);
  assert.equal(imageRows[1].productImage,lifestyle);
  assert.equal(imageRows[1].imageKind,'lifestyle');
  assert.equal(imageRows[2].productImage,signed);
  assert(imageSnapshot.imageDiagnostics.mainImageReplacements>0);
  assert(imageSnapshot.imageDiagnostics.searchLifestyleCdn>0);
  const imageGuides=JSON.parse(await readFile('data/guides.json','utf8'));
  const imageHtml=render(imageGuides,[],'',imageSnapshot)['guides/usb-c-phone-charger/index.html'];
  assert(imageHtml.includes(main)&&imageHtml.includes(lifestyle)&&imageHtml.includes('AI 情境圖'));
  assert.equal(normalizeProduct({...fixture,productUrl:'https://link.tw.coupang.com.evil.invalid/x'}),null);
  assert.equal(normalizeProduct({...fixture,productImage:'https://evil.invalid/x'}),null);
  assert(normalizeProduct({...fixture,productImage:'https://ads-partners.tw.coupang.com/image/test.png',productUrl:'https://coupang.onelink.me/test?pid=test'}));
  assert.equal(normalizeProduct({...fixture,productImage:'https://ads-partners.tw.coupang.com.evil.invalid/image.png'}),null);
  assert.equal(normalizeProduct({...fixture,productImage:'https://other.tw.coupang.com/image.png'}),null);
  assert.throws(()=>validateCatalog({...snapshot,fetchedAt:'2000-01-01T00:00:00Z'}));
  const bad={...snapshot,deals:[{...fixture,productName:'<script>alert(1)</script>'}]};
  const guides=JSON.parse(await readFile('data/guides.json','utf8'));
  const html=render(guides,[],'',bad)['index.html'];
  assert(!html.includes('<script>alert(1)</script>'));
  await verify(snapshot);
  console.log('Catalog preview self-test passed');
}else{
  try{
    const snapshot=await syncCatalog(credentials);
    const pages=await verify(snapshot);
    const report={counts:catalogCounts(validateCatalog(snapshot)),expansion:snapshot.expansion,deals:snapshot.deals.length,categories:snapshot.categories.length,categoryPagesWithProducts:snapshot.categories.filter(c=>c.products.length).length,categoryProducts:snapshot.categories.reduce((sum,c)=>sum+c.products.length,0),guideDiagnostics:snapshot.guideDiagnostics,fallback:snapshot.fallback,guideMatches:Object.fromEntries(Object.entries(snapshot.guides).map(([k,v])=>[k,v.length])),previewPages:pages};
    if(process.env.CATALOG_PREVIEW_FILE){
      // Caller must choose an external private directory; do not write within checkout or public output.
      const target=process.env.CATALOG_PREVIEW_FILE;
      const {resolve,relative,isAbsolute}=await import('node:path');
      const rel=relative(process.cwd(),resolve(target));
      if(!isAbsolute(target)||!(rel==='..'||rel.startsWith('../')))throw Error('Preview snapshot must be outside checkout');
      await writeFile(target,JSON.stringify(snapshot),{mode:0o600,flag:'wx'});
    }
    console.log(JSON.stringify(report));
  }catch(e){
    // Fixed diagnostic only; never print raw provider responses or URLs.
    console.error('Catalog preview failed; no snapshot published.');process.exitCode=1;
  }
}
