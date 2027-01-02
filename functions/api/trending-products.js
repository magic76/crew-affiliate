import {readCatalog} from '../../src/live-catalog.mjs';

const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'}});
const day=(date)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
export async function onRequest({request,env}){
 const url=new URL(request.url);
 if(url.origin!=='https://hicrewapps.com')return json({error:'not found'},404);
 if(request.method!=='GET')return json({error:'method'},405);
 if(env.METRICS_ENABLED!=='1'||!env.METRICS_DB)return json({products:[]});
 try{
  const end=day(new Date()),startDate=new Date(end+'T00:00:00Z');
  startDate.setUTCDate(startDate.getUTCDate()-13);
  const start=day(startDate);
  const result=await env.METRICS_DB.prepare("SELECT product_id,SUM(count) AS clicks FROM daily_product_metrics WHERE day>=?1 AND day<=?2 AND provider='coupang' GROUP BY product_id HAVING SUM(count)>=5 ORDER BY clicks DESC,product_id ASC LIMIT 8").bind(start,end).all();
  const catalog=await readCatalog(env);
  if(!catalog)return json({products:[]});
  const all=[...catalog.deals,...catalog.expanded,...catalog.categories.flatMap(c=>c.products),...Object.values(catalog.guides).flat()];
  const byId=new Map(all.map(p=>[p.productId,p]));
  const products=(result.results??[]).map(r=>byId.get(r.product_id)).filter(Boolean).slice(0,4);
  return json({products});
 }catch{return json({products:[]});}
}
