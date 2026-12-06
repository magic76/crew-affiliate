import {catalogCounts} from '../src/catalog-search.mjs';
import {auditCatalogImages} from './catalog-image-audit.mjs';
import {checkIdentity} from '../src/live-catalog.mjs';
import {verifyPublished,matchingCatalogEndpoint} from '../src/catalog-readback.mjs';
import {syncCatalog,validateCatalog} from '../src/catalog.mjs';
import {CATALOG_MAX_BYTES,CATALOG_RULES_REVISION} from '../src/catalog-model.mjs';
const endpoint='https://hicrewapps.com/api/catalog';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function waitForEndpoint(){
  const attempts=process.env.GITHUB_EVENT_NAME==='push'?24:3;
  let disabled=false;
  for(let i=0;i<attempts;i++){
    try{
      const res=await fetch(endpoint,{redirect:'error',signal:AbortSignal.timeout(10000),headers:{'Cache-Control':'no-cache'}});
      if(res.ok&&res.headers.get('Content-Type')?.includes('application/json')){
        const status=await res.json();
        if(matchingCatalogEndpoint(status)){
          if(status.enabled===true)return true;
          if(status.enabled===false){disabled=true;if(process.env.GITHUB_EVENT_NAME!=='push')return false;}
        }
      }
    }catch{}
    if(i+1<attempts)await delay(15000);
  }
  if(disabled)return false;
  throw Error('Catalog endpoint not available');
}
async function token(){
  const url=new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL);
  if(url.protocol!=='https:')throw Error('Unexpected identity URL');
  url.searchParams.set('audience',endpoint);
  const response=await fetch(url,{headers:{Authorization:'Bearer '+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN},redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('OIDC request failed');
  const body=await response.json();if(typeof body.value!=='string')throw Error('OIDC unavailable');
  return body.value;
}
let stage='preflight',httpStatus=null,authCheck=null;
try{
  if(process.env.GITHUB_REPOSITORY!=='magic76/crew-affiliate'||process.env.GITHUB_REF!=='refs/heads/main')throw Error('Not main');
  if(!await waitForEndpoint()){console.log('Catalog publishing disabled or endpoint not available. No provider request made.');process.exit(0);}
  stage='provider-sync';
  const synced=await syncCatalog({accessKey:process.env.COUPANG_ACCESS_KEY,secretKey:process.env.COUPANG_SECRET_KEY});
  console.log(JSON.stringify({imageDiagnostics:synced.imageDiagnostics,expansion:synced.expansion,guideDiagnostics:synced.guideDiagnostics}));
  const snapshot=validateCatalog(synced);
  // Never raise the server-side upload cap. Prefer base/guide rows over optional expansion.
  const emptyExpansion={...snapshot,expanded:[]};
  let bytes=Buffer.byteLength(JSON.stringify(emptyExpansion));
  if(bytes>CATALOG_MAX_BYTES)throw Error("Base catalog exceeds upload cap");
  let keep=0;
  for(const row of snapshot.expanded){
    const next=bytes+Buffer.byteLength(JSON.stringify(row))+(keep?1:0);
    if(next>CATALOG_MAX_BYTES)break;
    bytes=next;keep++;
  }
  if(keep<snapshot.expanded.length){console.log(JSON.stringify({byteCapApplied:true,removed:snapshot.expanded.length-keep}));snapshot.expanded=snapshot.expanded.slice(0,keep);}
  const payload=JSON.stringify(snapshot);
  stage='github-identity';
  const jwt=await token();
  const claims=JSON.parse(Buffer.from(jwt.split('.')[1],'base64url').toString('utf8'));
  console.log(JSON.stringify({identityChecks:{aud:claims.aud===endpoint,issuer:claims.iss==='https://token.actions.githubusercontent.com',repository:claims.repository==='magic76/crew-affiliate',repositoryId:String(claims.repository_id)==='1472854687',ref:claims.ref==='refs/heads/main',workflow:claims.workflow_ref==='magic76/crew-affiliate/.github/workflows/catalog-publish.yml@refs/heads/main',subjectPresent:typeof claims.sub==='string'&&claims.sub.length>0}}));
  authCheck=await checkIdentity(jwt);
  console.log(JSON.stringify({localOidcVerification:authCheck}));
  if(authCheck!=='ok')throw Error('Local identity validation failed');
  stage='upload';
  const res=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+jwt,'Content-Type':'application/json','X-Catalog-Rules-Revision':CATALOG_RULES_REVISION},body:payload,redirect:'error',signal:AbortSignal.timeout(20000)});
  httpStatus=res.status;
  if(!res.ok){
    const failure=await res.json().catch(()=>({}));
    authCheck=['format','claims','time','jwks','key','signature','invalid'].includes(failure.check)?failure.check:null;
    throw Error('Catalog upload rejected');
  }
  const result=await res.json();
  if(result.ok!==true)throw Error('Upload not acknowledged');
  stage='public-readback';
  const verifiedPages=await verifyPublished(snapshot);
  console.log(JSON.stringify({published:true,verifiedPages,counts:catalogCounts(snapshot),deals:snapshot.deals.length,categories:snapshot.categories.length,guideMatches:Object.fromEntries(Object.entries(snapshot.guides).map(([k,v])=>[k,v.length]))}));
  // A diagnostic failure must not misrepresent an already verified publication.
  try{console.log(JSON.stringify({imageHealth:await auditCatalogImages(snapshot)}));}
  catch{console.warn(JSON.stringify({imageHealth:{status:'unavailable',reason:'browser-audit-failed'}}));}
}catch{console.error(JSON.stringify({published:false,stage,httpStatus,authCheck}));process.exitCode=1;}
