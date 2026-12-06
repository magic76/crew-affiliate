import {sign,PRODUCT_PATHS} from '../scripts/coupang-smoke.mjs';
const ORIGIN='https://api-gateway.tw.coupang.com';
import {GUIDE_QUERIES,products,categories,normalizeProduct,isCdnProductImage,SHOPPING_KEYWORDS,MAX_EXPANDED_PRODUCTS,TARGET_UNIQUE_PRODUCTS} from './catalog-model.mjs';
export {GUIDE_QUERIES,products,categories,normalizeProduct,normalizeCategory,validateCatalog} from './catalog-model.mjs';
export async function fetchRows({path,query='',accessKey,secretKey,fetchImpl=fetch}){
  const auth=sign({accessKey,secretKey,path,query,method:'GET'});
  const res=await fetchImpl(ORIGIN+path+(query?'?'+query:''),{headers:{Authorization:auth,Accept:'application/json'},method:'GET',redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Object.assign(new Error('Catalog request failed: '+res.status),{httpStatus:res.status});
  const body=await res.json();
  if(String(body?.rCode)!=='0')throw Object.assign(new Error('Catalog API rejected request'),{apiRejected:true});
  const rows=Array.isArray(body.data)?body.data:body.data?.productData;
  if(!Array.isArray(rows))throw new Error('Unknown catalog response shape');
  return rows;
}
// Keep the original collection timestamp and reserve time for the 5-minute upload guard.
export const EXPANSION_BUDGET_MS=225000;
export function rotatedKeywords(now){
  // Rotate every 90 minutes; no persistent cursor and no per-visitor provider calls.
  const offset=(Math.floor(now.getTime()/5400000)*17)%SHOPPING_KEYWORDS.length;
  return [...SHOPPING_KEYWORDS.slice(offset),...SHOPPING_KEYWORDS.slice(0,offset)];
}
export async function syncCatalog({accessKey,secretKey,fetchImpl=fetch,now=new Date(),expand=true,delay=ms=>new Promise(resolve=>setTimeout(resolve,ms)),clock=Date.now}){
  const started=clock();
  const withinBudget=()=>clock()-started<EXPANSION_BUDGET_MS;
  const mainImages=new Map();
  const imageKey=p=>JSON.stringify([p.productId,p.productName]);
  const imageDiagnostics={searchRows:0,searchCdnMain:0,searchSignedMain:0,searchLifestyleProvided:0,searchLifestyleCdn:0,mainImageReplacements:0,lifestyleRows:0};
  const request=async(path,query='')=>{
    const rows=await fetchRows({path,query,accessKey,secretKey,fetchImpl});
    for(const raw of rows){
      if(path===PRODUCT_PATHS.search){
        imageDiagnostics.searchRows++;
        if(isCdnProductImage(raw?.productImage))imageDiagnostics.searchCdnMain++;
        else if(typeof raw?.productImage==='string'&&raw.productImage.startsWith('https://ads-partners.tw.coupang.com/'))imageDiagnostics.searchSignedMain++;
        if(typeof raw?.lifestyleImageUrl==='string'&&raw.lifestyleImageUrl)imageDiagnostics.searchLifestyleProvided++;
        if(isCdnProductImage(raw?.lifestyleImageUrl))imageDiagnostics.searchLifestyleCdn++;
      }
      const p=normalizeProduct(raw);
      if(p&&p.imageKind!=='lifestyle'&&isCdnProductImage(p.productImage)&&!mainImages.has(imageKey(p)))mainImages.set(imageKey(p),p.productImage);
    }
    return rows;
  };
  const [rawDeals,rawCategories]=await Promise.all([request(PRODUCT_PATHS.goldbox),request(PRODUCT_PATHS.hotcategories)]);
  // Reuse current-run results only; no price or availability survives the snapshot.
  const searches=new Map();
  let searchLimit=expand?10:5,reusedQueries=0;
  const search=async(keyword,limit=searchLimit)=>{
    const cached=searches.get(keyword);
    if(cached&&cached.limit>=limit){reusedQueries++;return cached.rows;}
    if(expand)await delay(2000);
    const rows=await request(PRODUCT_PATHS.search,'keyword='+encodeURIComponent(keyword)+'&limit='+limit);
    searches.set(keyword,{limit,rows});
    return rows;
  };
  const rawGuides=[];
  for(const g of Object.values(GUIDE_QUERIES)){
    try{rawGuides.push(await search(g.keyword));}
    catch(error){
      // Explicit parameter rejection is the only reason to retry at limit=5.
      if(searchLimit!==10||!(error.httpStatus===400||error.apiRejected))throw error;
      searchLimit=5;
      rawGuides.push(await search(g.keyword));
    }
  }
  const deals=products(rawDeals),cats=categories(rawCategories);
  if(!deals.length||!cats.length)throw new Error('No usable deals or categories; refuse replacement');
  const categoryResults=[];
  // Bound concurrency to three. Category detail endpoint confirmed in Document; no undocumented query parameters.
  for(let i=0;i<cats.length;i+=3){
    const batch=await Promise.all(cats.slice(i,i+3).map(async c=>{
      try{return {...c,products:products(await request(PRODUCT_PATHS.hotcategories+'/'+c.categoryId)),available:true};}
      catch{return {...c,products:[],available:false};}
    }));
    categoryResults.push(...batch);
  }
  const entries=Object.entries(GUIDE_QUERIES);
  const guides=Object.fromEntries(entries.map(([slug,g],i)=>[slug,products(products(rawGuides[i]).filter(p=>g.match.test(p.productName)),8)]));
  const guideDiagnostics=Object.fromEntries(entries.map(([slug],i)=>[slug,{returned:rawGuides[i].length,usable:products(rawGuides[i]).length,matched:guides[slug].length}]));
  let fallback=null,limited=false;
  // Use a small set of reviewed alternate queries only for weak guides.
  // All rows must still pass the guide matcher and normal product validation.
  if(expand)for(const [slug,g] of entries){
    if(limited||!withinBudget())break;
    if(!g.alternate||guides[slug].length>=5)continue;
    try{
      const rows=await search(g.alternate);
      guides[slug]=products([...guides[slug],...products(rows).filter(p=>g.match.test(p.productName))],8);
      guideDiagnostics[slug].matched=guides[slug].length;
    }catch(error){
      if([429,401,403].includes(error.httpStatus))limited=true;
      // A rejected limit=10 must not make the existing primary search fail.
    }
  }
  if(!limited&&(!expand||withinBudget())&&entries.some(([slug])=>guides[slug].length===0)){
    // One bounded fallback using the previously verified broad search keyword.
    try{
      const rows=await search('USB-C',5);
      const usable=products(rows);
      fallback={returned:rows.length,usable:usable.length};
      for(const [slug,g] of entries){if(!guides[slug].length)guides[slug]=usable.filter(p=>g.match.test(p.productName));}
    }catch(error){fallback={unavailable:true};if([429,401,403].includes(error.httpStatus))limited=true;}
  }
  const pool=[...deals,...categoryResults.flatMap(c=>c.products),...Object.values(guides).flat()];
  const seen=new Set(pool.map(p=>p.productId)),expanded=[];
  const diagnostic={keywordRequests:0,bestCategoryRequests:0,keywordLimit:searchLimit,returned:0,added:0,reusedGuideProducts:0,reusedQueries:0,skippedKeywords:0,keywordYields:[],failed:0,rateLimited:limited,budgetExhausted:false,target:TARGET_UNIQUE_PRODUCTS};
  const add=rows=>{const before=expanded.length;diagnostic.returned+=rows.length;for(const p of products(rows,30)){if(!seen.has(p.productId)&&expanded.length<MAX_EXPANDED_PRODUCTS&&seen.size<TARGET_UNIQUE_PRODUCTS){seen.add(p.productId);expanded.push(p);}}return expanded.length-before;};
  const canExpand=()=>!diagnostic.rateLimited&&seen.size<TARGET_UNIQUE_PRODUCTS&&expanded.length<MAX_EXPANDED_PRODUCTS&&withinBudget();
  if(expand){
    // Retain valid search rows that did not match their particular guide, for general search.
    for(const {rows} of searches.values())diagnostic.reusedGuideProducts+=add(rows);
    const pending=rotatedKeywords(now).filter(keyword=>{
      if(searches.get(keyword)?.limit>=searchLimit){diagnostic.skippedKeywords++;return false;}
      return true;
    });
    // Prefer less-covered product families, retaining rotation as a tie-breaker.
    const families=keyword=>entries.filter(([,g])=>g.match.test(keyword)).map(([,g])=>g.match);
    const keywordRules=new Map(pending.map(keyword=>[keyword,families(keyword)]));
    const coverage=keyword=>{
      const rules=keywordRules.get(keyword);
      const term=keyword.toLowerCase();
      return [...pool,...expanded].filter(p=>rules.length?rules.some(rule=>rule.test(p.productName)):p.productName.toLowerCase().includes(term)).length;
    };
    while(pending.length&&canExpand()){
      let best=0,minimum=coverage(pending[0]);
      for(let i=1;i<pending.length;i++){const count=coverage(pending[i]);if(count<minimum){best=i;minimum=count;}}
      const [keyword]=pending.splice(best,1);
      try{
        diagnostic.keywordRequests++;
        const rows=await search(keyword,diagnostic.keywordLimit);
        diagnostic.keywordYields.push({keyword,returned:rows.length,added:add(rows)});
      }catch(error){
        diagnostic.failed++;
        if(error.httpStatus===429||error.httpStatus===401||error.httpStatus===403){diagnostic.rateLimited=true;break;}
        if(diagnostic.keywordLimit===10&&(error.httpStatus===400||error.apiRejected))diagnostic.keywordLimit=5;
      }
    }
    // Documented bestcategories endpoint; no undocumented query parameters. Only needed if keyword expansion misses target.
    if(seen.size<TARGET_UNIQUE_PRODUCTS)for(const c of cats){
      if(!canExpand())break;
      await delay(2000);
      try{diagnostic.bestCategoryRequests++;add(await request(PRODUCT_PATHS.hotcategories.replace('/hotcategories','/bestcategories')+'/'+c.categoryId));}
      catch(error){diagnostic.failed++;if([429,401,403].includes(error.httpStatus)){diagnostic.rateLimited=true;break;}}
    }
  }
  diagnostic.budgetExhausted=expand&&!withinBudget();
  diagnostic.reusedQueries=reusedQueries;
  diagnostic.added=expanded.length;
  // Supplement weak guides with strictly matching current products; keep guide cards bounded.
  if(expand)for(const [slug,g] of entries){
    guides[slug]=products([...guides[slug],...pool.filter(p=>g.match.test(p.productName)),...expanded.filter(p=>g.match.test(p.productName))],8);
    guideDiagnostics[slug].matched=guides[slug].length;
  }
  // Reuse only the official main image for the exact same product ID and name.
  // Do this once during publishing, not on each visitor request.
  const preferMain=p=>{
    const main=mainImages.get(imageKey(p));
    if(main&&(p.imageKind==='lifestyle'||!isCdnProductImage(p.productImage))){
      const {imageKind,...rest}=p;
      imageDiagnostics.mainImageReplacements++;
      return {...rest,productImage:main};
    }
    if(p.imageKind==='lifestyle')imageDiagnostics.lifestyleRows++;
    return p;
  };
  return {version:1,fetchedAt:now.toISOString(),deals:deals.map(preferMain),categories:categoryResults.map(c=>({...c,products:c.products.map(preferMain)})),guides:Object.fromEntries(Object.entries(guides).map(([slug,rows])=>[slug,rows.map(preferMain)])),expanded:expanded.map(preferMain),expansion:diagnostic,guideDiagnostics,fallback,imageDiagnostics};
}
