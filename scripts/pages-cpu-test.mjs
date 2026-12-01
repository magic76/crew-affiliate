import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {render} from '../src/render.mjs';
import {catalogPage,KEY} from '../src/live-catalog.mjs';
import {validateCatalog,CATALOG_MAX_AGE_MS} from '../src/catalog-model.mjs';
const guides=JSON.parse(await readFile('data/guides.json','utf8'));
const products=JSON.parse(await readFile('data/products.json','utf8'));
const rows=Array.from({length:500},(_,i)=>({productId:String(i+1),productName:'USB-C 65W GaN 多孔充電器 '+i,productImage:'https://ads-partners.tw.coupang.com/example.png',productUrl:'https://coupa.ng/test',productPrice:100+i,categoryName:'電子配件',isRocket:true}));
const snapshot=validateCatalog({version:1,fetchedAt:new Date().toISOString(),deals:rows.slice(0,20),categories:[{categoryId:1,categoryName:'電子配件',available:true,products:rows.slice(20,50)}],guides:{'usb-c-phone-charger':rows.slice(50,80)},expanded:rows});
const params=new URLSearchParams('q=USB-C&sort=price-desc&id=1&id=2');
const base='https://hicrewapps.com',options={production:true,metricsEnabled:true};
for(const data of [null,snapshot]){
 const all=render(guides,products,base,data,params,options);
 for(const [path,body] of Object.entries(all)){
  const selected=render(guides,products,base,data,params,{...options,target:path});
  assert.deepEqual(Object.keys(selected),[path],path);
  assert.equal(selected[path],body,path);
 }
 assert.deepEqual(render(guides,products,base,data,params,{...options,target:'unknown.html'}),{});
}
let reads=0,raw=JSON.stringify(snapshot);
const env={SEO_INDEX_ENABLED:'1',CATALOG_PUBLISH_ENABLED:'1',CATALOG_KV:{get:async key=>{assert.equal(key,KEY);reads++;return raw;}}};
const next=()=>new Response('fallback',{status:404});
for(const path of ['/robots.txt','/sitemap.xml','/about/','/guides/','/tools/','/tools/electricity-cost/','/unit-price/']){
 const res=await catalogPage(new Request(base+path),env,next,guides,products);
 assert.equal(res.status,200,path);
}
assert.equal(reads,0,'catalog-independent pages must not access KV');
for(const path of ['/','/search/?q=USB-C','/compare/?id=1&id=2','/guides/usb-c-phone-charger/','/tools/charging-power/']){
 const res=await catalogPage(new Request(base+path),env,next,guides,products);
 assert.equal(res.status,200,path);assert((await res.text()).includes('USB-C'),path);
}
assert.equal(reads,5);
raw=JSON.stringify({...snapshot,fetchedAt:new Date(Date.now()-CATALOG_MAX_AGE_MS).toISOString()});
const stale=await catalogPage(new Request(base+'/search/'),env,next,guides,products);
assert((await stale.text()).includes('商品資料暫未同步'));
raw=null;
const missing=await catalogPage(new Request(base+'/search/'),env,next,guides,products);
assert((await missing.text()).includes('商品資料暫未同步'));
// Non-gating CPU benchmark: compare former full-site workload to requested-page workload.
const measure=fn=>{fn();const start=process.cpuUsage();for(let i=0;i<5;i++)fn();const used=process.cpuUsage(start);return Math.round((used.user+used.system)/5000*100)/100;};
for(const target of ['index.html','guides/usb-c-phone-charger/index.html','search/index.html','compare/index.html','sitemap.xml']){
 const full=measure(()=>render(guides,products,base,snapshot,params,options));
 const scoped=measure(()=>render(guides,products,base,snapshot,params,{...options,target,validatedSnapshot:true}));
 console.log(JSON.stringify({target,fullSiteCpuMs:full,scopedCpuMs:scoped}));
}
console.log('Pages CPU regression checks passed');
