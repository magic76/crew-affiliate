import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {normalizeProduct,isCdnProductImage} from '../src/catalog-model.mjs';
const exec=promisify(execFile);
const groupOf=p=>p.imageKind==='lifestyle'?'lifestyle':isCdnProductImage(p.productImage)?'cdnMain':'signedMain';
const groups=['signedMain','cdnMain','lifestyle'];
const MAX_PER_GROUP=8;
export function sampleImages(snapshot){
  const pools=Object.fromEntries(groups.map(g=>[g,[]]));
  const seen=new Set();
  const rows=[...Object.values(snapshot.guides).flat(),...snapshot.deals,...snapshot.categories.flatMap(c=>c.products),...(snapshot.expanded??[])];
  for(const raw of rows){
    const p=normalizeProduct(raw);
    if(!p||seen.has(p.productImage))continue;
    seen.add(p.productImage);
    pools[groupOf(p)].push(p.productImage);
  }
  // Rotate the starting position and spread samples across the fresh pool.
  const round=Math.floor(Date.parse(snapshot.fetchedAt)/5400000)||0;
  const samples=[];
  for(const group of groups){
    const urls=pools[group],n=Math.min(MAX_PER_GROUP,urls.length);
    for(let i=0;i<n;i++)samples.push({group,url:urls[(round+Math.floor(i*urls.length/n))%urls.length]});
  }
  return {samples,population:Object.fromEntries(groups.map(g=>[g,pools[g].length]))};
}
const escapeHtml=s=>s.replace(/[&"<>]/g,c=>({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[c]));
export function imageAuditPage(samples){
  // Actual browser image decoding, same no-referrer policy as public product cards.
  // No remote scripts, no provider credentials, no affiliate link navigation.
  return '<!doctype html><meta charset="utf-8"><title>Image audit</title><pre id="audit">pending</pre>'+samples.map(s=>'<img width="32" height="32" referrerpolicy="no-referrer" loading="eager" src="'+escapeHtml(s.url)+'">').join('')+'<script>const report=()=>{document.getElementById("audit").textContent=JSON.stringify(Array.from(document.images,i=>!i.complete?"pending":i.naturalWidth>0?"loaded":"failed"));};window.addEventListener("load",report);setTimeout(report,15000);</script>';
}
export function parseImageAudit(stdout,samples,population){
  const match=stdout.match(/<pre id="audit">([^<]+)<\/pre>/);
  if(!match)throw Error('Missing image audit output');
  const results=JSON.parse(match[1]);
  if(!Array.isArray(results)||results.length!==samples.length||results.some(v=>!['loaded','failed','pending'].includes(v)))throw Error('Invalid image audit output');
  const byType=Object.fromEntries(groups.map(g=>[g,{population:population[g],sampled:0,loaded:0,failed:0,pending:0}]));
  results.forEach((v,i)=>{const r=byType[samples[i].group];r.sampled++;r[v]++;});
  return {byType,results};
}
export async function auditCatalogImages(snapshot,{run=exec,fetchImpl=fetch}={}){
  const {samples,population}=sampleImages(snapshot);
  if(!samples.length)return {status:'no-samples'};
  const dir=await mkdtemp(join(tmpdir(),'crew-image-audit-'));
  try{
    const file=join(dir,'audit.html');
    await writeFile(file,imageAuditPage(samples),{mode:0o600});
    const {stdout}=await run('google-chrome',['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--no-default-browser-check','--user-data-dir='+join(dir,'profile'),'--dump-dom','--timeout=20000',pathToFileURL(file).href],{timeout:35000,maxBuffer:512*1024});
    const {byType,results}=parseImageAudit(stdout,samples,population);
    // Diagnose a bounded subset of failed images with ordinary GET, not HEAD/range.
    // Never print URLs or response bodies. HTTP status is supplemental, not decode proof.
    const failed=samples.filter((_,i)=>results[i]==='failed').slice(0,8);
    const httpStatus={};
    for(let i=0;i<failed.length;i+=4)await Promise.all(failed.slice(i,i+4).map(async s=>{
      let status='network-error';
      try{
        const response=await fetchImpl(s.url,{redirect:'manual',signal:AbortSignal.timeout(5000),referrerPolicy:'no-referrer'});
        status=String(response.status);
        await response.body?.cancel().catch(()=>{});
      }catch{}
      const key=s.group+':'+status;
      httpStatus[key]=(httpStatus[key]??0)+1;
    }));
    return {status:'sampled',method:'headless-chrome-no-referrer',byType,httpStatus};
  }finally{await rm(dir,{recursive:true,force:true}).catch(()=>{});}
}
