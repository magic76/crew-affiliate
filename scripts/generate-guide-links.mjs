// Manual operator tool. No scheduled requests, no catalog changes, no secret logs.
import {readFile,writeFile} from 'node:fs/promises';
import {sign} from './coupang-smoke.mjs';
import {GUIDE_QUERIES} from '../src/catalog-model.mjs';
import {DEFAULT_SUB_ID,validSubId,guideTag,partnerLink} from '../src/attribution.mjs';
import {pathToFileURL} from 'node:url';
export async function createGuideLink({slug,keyword,subId,accessKey,secretKey,fetchImpl=fetch}){
 if(!validSubId(subId)||!/^[a-z0-9-]{1,80}$/.test(slug)||typeof keyword!=='string'||!keyword.trim())throw Error('Invalid guide or channel');
 const url=new URL('https://www.tw.coupang.com/search');url.searchParams.set('component','');url.searchParams.set('q',keyword);url.searchParams.set('channel','user');
 const path='/v2/providers/affiliate_open_api/apis/openapi/v1/deeplink';
 const res=await fetchImpl('https://api-gateway.tw.coupang.com'+path,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),headers:{Authorization:sign({accessKey,secretKey,path}),Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({coupangUrls:[url.href],subId,subParam:guideTag(slug)})});
 if(!res.ok)throw Error('Deeplink failed HTTP '+res.status);
 const data=await res.json();const row=Array.isArray(data.data)?data.data.find(x=>x.originalUrl===url.href):null;
 const link=partnerLink(row?.shortenUrl)||partnerLink(row?.landingUrl);if(String(data.rCode)!=='0'||!link)throw Error('Invalid deeplink response');return link;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const output=process.argv[2];if(!output||!output.startsWith('/tmp/')||process.env.COUPANG_REGISTERED_CHANNEL!=='1')throw Error('Use registered channel and explicit /tmp/ output');
  const subId=process.env.COUPANG_REPORT_SUB_ID||DEFAULT_SUB_ID;if(!validSubId(subId))throw Error('Invalid subId');
  const guides=JSON.parse(await readFile('data/guides.json','utf8')),links={};
  for(const g of guides){const rule=GUIDE_QUERIES[g.slug];if(!rule)continue;links[g.slug]=await createGuideLink({slug:g.slug,keyword:rule.keyword,subId,accessKey:process.env.COUPANG_ACCESS_KEY,secretKey:process.env.COUPANG_SECRET_KEY});await new Promise(r=>setTimeout(r,2000));}
  await writeFile(output,JSON.stringify({version:1,subId,links}),{mode:0o600,flag:'wx'});console.log('Guide deeplink file generated; configure production Pages environment manually.');
 }catch{console.error('Guide link generation failed; verify registered channel, credentials and new output path. No URLs or credentials logged.');process.exitCode=1;}
}
