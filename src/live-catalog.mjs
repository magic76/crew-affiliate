import {catalogCounts} from './catalog-search.mjs';
import {indexable,canonicalPath} from './seo.mjs';
import {validateCatalog,CATALOG_MAX_AGE_MS,CATALOG_MAX_BYTES,CATALOG_RULES_REVISION} from './catalog-model.mjs';
import {render} from './render.mjs';
export const KEY='catalog-v1';
export const HOST='hicrewapps.com';
export const AUDIENCE='https://hicrewapps.com/api/catalog';
const ISSUER='https://token.actions.githubusercontent.com';
const WORKFLOW='magic76/crew-affiliate/.github/workflows/catalog-publish.yml@refs/heads/main';
const REPO_ID='1472854687';
const MAX_BYTES=CATALOG_MAX_BYTES;
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
const enabled=env=>env.CATALOG_PUBLISH_ENABLED==='1'&&!!env.CATALOG_KV;
const bytes=s=>{
  if(typeof s!=='string'||!/^[A-Za-z0-9_-]+$/.test(s))throw Error('Invalid token');
  return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
};
const parse=s=>JSON.parse(new TextDecoder().decode(bytes(s)));
const numericDate=value=>Number.isSafeInteger(value)?value:(typeof value==='string'&&/^\d{1,12}$/.test(value)?Number(value):null);
export async function checkIdentity(token,{fetchImpl=fetch,now=Date.now(),purpose='catalog'}={}){
  let stage='format';
  try{
    if(typeof token!=='string'||token.length>16000)return stage;
    const parts=token.split('.');
    if(parts.length!==3)return stage;
    const [h,p,s]=parts,header=parse(h),claims=parse(p);
    const seconds=Math.floor(now/1000);
    if(header.alg!=='RS256'||typeof header.kid!=='string'||!header.kid.length||header.kid.length>200)return stage;
    stage='claims';
    const policies={gsc:{aud:'https://hicrewapps.com/api/private-gsc',repo:'magic76/crew-seo',id:'1473953409',workflow:'magic76/crew-seo/.github/workflows/gsc-daily.yml@refs/heads/main'},draft:{aud:'https://hicrewapps.com/api/private-draft',repo:'magic76/crew-affiliate',id:REPO_ID,workflow:'magic76/crew-affiliate/.github/workflows/editorial-live.yml@refs/heads/main'},catalog:{aud:AUDIENCE,repo:'magic76/crew-affiliate',id:REPO_ID,workflow:WORKFLOW},report:{aud:'https://hicrewapps.com/api/private-report',repo:'magic76/crew-affiliate',id:REPO_ID,workflow:'magic76/crew-affiliate/.github/workflows/coupang-report-live.yml@refs/heads/main'}};
    const policy=policies[purpose];if(!policy)return stage;
    if(claims.iss!==ISSUER||claims.aud!==policy.aud||claims.repository!==policy.repo||String(claims.repository_id)!==policy.id||claims.ref!=='refs/heads/main'||claims.workflow_ref!==policy.workflow||(typeof claims.sub!=='string'||!claims.sub.length)||!['push','schedule','workflow_dispatch'].includes(claims.event_name))return stage;
    stage='time';
    const exp=numericDate(claims.exp),iat=numericDate(claims.iat),nbf=claims.nbf===undefined?iat:numericDate(claims.nbf);
    // Reject expired, future and old tokens even if GitHub issues a longer-lived credential.
    if(exp===null||iat===null||nbf===null||exp<=seconds||exp<=iat||nbf>seconds+30||iat>seconds+30||seconds-iat>600)return stage;
    stage='jwks';
    // Workers does not implement redirect:'error'; manual + exact HTTP 200 rejects redirects safely.
    const res=await fetchImpl(ISSUER+'/.well-known/jwks',{redirect:'manual',signal:AbortSignal.timeout(10000)});
    if(res.status!==200)return stage;
    const jwks=await res.json();
    stage='key';
    const key=jwks.keys?.find(k=>k.kid===header.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256'));
    if(!key)return stage;
    const pub=await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    stage='signature';
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',pub,bytes(s),new TextEncoder().encode(h+'.'+p))?'ok':stage;
  }catch{return stage;}
}
export async function authorize(token,opts){return await checkIdentity(token,opts)==='ok';}
// Keep one validated snapshot per isolate; KV remains authoritative on every read.
let cachedRaw=null,cachedCatalog=null,cachedPublic=null;
async function readCatalogRecord(env){
  if(!enabled(env))return null;
  try{
    const raw=await env.CATALOG_KV.get(KEY);
    if(!raw)return null;
    const now=Date.now();
    if(raw===cachedRaw&&cachedCatalog){
      const fetched=Date.parse(cachedCatalog.fetchedAt);
      if(fetched<=now+60000&&now-fetched<CATALOG_MAX_AGE_MS)return {body:cachedPublic,catalog:cachedCatalog};
      return null;
    }
    const catalog=validateCatalog(JSON.parse(raw),new Date(now));
    cachedRaw=raw;cachedCatalog=catalog;cachedPublic=JSON.stringify(catalog);
    return {body:cachedPublic,catalog};
  }catch{return null;}
}
export async function readCatalog(env){return (await readCatalogRecord(env))?.catalog??null;}
export async function publicCatalog(request,env){
 if(new URL(request.url).origin!=='https://'+HOST)return json({error:'not found'},404);
 if(!['GET','HEAD'].includes(request.method))return json({error:'method'},405);
 const record=await readCatalogRecord(env);
 if(!record)return json({error:'catalog unavailable'},503);
 const remaining=Math.floor((Date.parse(record.catalog.fetchedAt)+CATALOG_MAX_AGE_MS-Date.now())/1000);
 if(remaining<=0)return json({error:'catalog expired'},503);
 return new Response(request.method==='HEAD'?null:record.body,{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age='+Math.min(60,remaining)+', must-revalidate','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'}});
}
async function readBody(request){
  const reader=request.body?.getReader();
  if(!reader)throw Error('Missing body');
  const chunks=[];let size=0;
  while(true){
    const {value,done}=await reader.read();if(done)break;
    size+=value.byteLength;
    if(size>MAX_BYTES){await reader.cancel();throw Error('Too large');}
    chunks.push(value);
  }
  const out=new Uint8Array(size);let offset=0;
  for(const c of chunks){out.set(c,offset);offset+=c.byteLength;}
  return JSON.parse(new TextDecoder().decode(out));
}
export async function catalogApi(request,env,{verify=checkIdentity}={}){
  if(new URL(request.url).hostname!==HOST)return json({enabled:false},404);
  if(request.method==='GET'){
    const current=await readCatalog(env);
    return json({protocol:5,rulesRevision:CATALOG_RULES_REVISION,enabled:enabled(env),ready:!!current,...(current?{fetchedAt:current.fetchedAt,deals:current.deals.length,categories:current.categories.length,counts:catalogCounts(current),guideMatches:Object.fromEntries(Object.entries(current.guides).map(([k,v])=>[k,v.length]))}:{})});
  }
  if(request.method!=='POST')return json({error:'method'},405);
  if(!enabled(env))return json({error:'disabled'},503);
  const auth=request.headers.get('Authorization')||'';
  const check=auth.startsWith('Bearer ')?await verify(auth.slice(7)):'format';
  if(check!==true&&check!=='ok')return json({error:'unauthorized',check:['format','claims','time','jwks','key','signature'].includes(check)?check:'invalid'},401);
  if(request.headers.get('X-Catalog-Rules-Revision')!==CATALOG_RULES_REVISION)return json({error:'catalog rules revision mismatch'},409);
  let snapshot;
  try{
    if(!request.headers.get('Content-Type')?.startsWith('application/json'))throw Error('Content type');
    snapshot=validateCatalog(await readBody(request));
    if(Date.now()-Date.parse(snapshot.fetchedAt)>5*60*1000)throw Error('Stale upload');
  }catch{return json({error:'invalid catalog'},400);}
  try{
    const old=await readCatalog(env);
    if(old&&Date.parse(old.fetchedAt)>=Date.parse(snapshot.fetchedAt))return json({ok:true,unchanged:true});
    const ttl=Math.floor((Date.parse(snapshot.fetchedAt)+CATALOG_MAX_AGE_MS-Date.now())/1000);
    if(ttl<60)return json({error:'expired'},400);
    await env.CATALOG_KV.put(KEY,JSON.stringify(snapshot),{expirationTtl:ttl});
    return json({ok:true,deals:snapshot.deals.length,categories:snapshot.categories.length});
  }catch{return json({error:'storage unavailable'},503);}
}
function route(path){
  if(path==='/'||path==='/index.html'||path==='/index')return 'index.html';
  const clean=path.replace(/\/(?:index(?:\.html)?)$/,'/').replace(/\/$/,'');
  if(/^\/tools\/[a-z0-9-]+$/.test(clean)&&indexable(clean.slice(1)+'/index.html'))return clean.slice(1)+'/index.html';
  if(/^\/(?:guides|unit-price|tools|about|search|compare|deals|categories\/[1-9]\d{0,15}|guides\/[a-z0-9-]+)$/.test(clean))return clean.slice(1)+'/index.html';
  return null;
}
export async function catalogPage(request,env,next,guides,products){
  const url=new URL(request.url);
  if(url.hostname!==HOST||!['GET','HEAD'].includes(request.method))return next();
  if(url.pathname==='/affiliate'||url.pathname.startsWith('/affiliate/')){
    const rest=url.pathname.slice('/affiliate'.length)||'/';
    const target=route(rest);
    if(!target||target.startsWith('guides/')&&target!=='guides/index.html'&&!guides.some(g=>'guides/'+g.slug+'/index.html'===target))return new Response('Not found',{status:404,headers:{'X-Robots-Tag':'noindex','Cache-Control':'no-store'}});
    const category=target.match(/^categories\/([1-9]\d{0,15})\/index\.html$/);url.pathname=category?'/categories/':canonicalPath(target);if(category)url.searchParams.set('category',category[1]);return Response.redirect(url.href,301);
  }
  // Old category links need only a redirect, never a KV read or HTML render.
  const legacyCategory=route(url.pathname)?.match(/^categories\/([1-9]\d{0,15})\/index\.html$/);
  if(legacyCategory){url.pathname='/categories/';url.searchParams.set('category',legacyCategory[1]);return Response.redirect(url.href,301);}
  const base=env.SEO_INDEX_ENABLED==='1'?'https://'+HOST:'';
  const key=route(url.pathname);
  if(url.pathname==='/robots.txt'||url.pathname==='/sitemap.xml'){
    const body=render(guides,products,base,null,new URLSearchParams(),{target:url.pathname.slice(1)})[url.pathname.slice(1)];
    if(body===undefined)return new Response('Not found',{status:404});
    return new Response(request.method==='HEAD'?null:body,{headers:{'Content-Type':url.pathname.endsWith('.xml')?'application/xml; charset=utf-8':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
  }
  if(!key)return next();
  const eligible=!!base&&indexable(key);
  if(url.pathname!==canonicalPath(key)){url.pathname=canonicalPath(key);return Response.redirect(url.href,301);}
  // These pages do not display live offers. Keep the existing SEO/metrics host gate,
  // but do not fetch or validate the catalog when it cannot affect their content.
  const catalogIndependent=key==='guides/index.html'||(eligible&&['unit-price/index.html','tools/index.html','tools/electricity-cost/index.html','tools/ownership-cost/index.html','tools/dehumidifier/index.html','tools/air-conditioner/index.html','tools/tv-size/index.html','about/index.html'].includes(key));
  const current=catalogIndependent?null:await readCatalog(env);
  if(!current&&!eligible&&!['guides/index.html','search/index.html','compare/index.html'].includes(key))return next();
  const html=render(guides,products,base,current,url.searchParams,{target:key,validatedSnapshot:true,production:true,metricsEnabled:env.METRICS_ENABLED==='1'&&!!env.METRICS_DB,ga4Id:env.GA4_MEASUREMENT_ID,coupangSubId:env.COUPANG_REPORT_SUB_ID||undefined,coupangGuideLinks:env.COUPANG_GUIDE_LINKS_JSON})[key];
  if(!html)return new Response('Not found',{status:404,headers:{'X-Robots-Tag':'noindex','Cache-Control':'no-store'}});
  return new Response(request.method==='HEAD'?null:html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':eligible?'index, follow':'noindex, follow','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
}
