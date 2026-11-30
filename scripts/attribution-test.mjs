import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {render} from '../src/render.mjs';
import {configuredLinks,measurementId,ga4Client,partnerLink} from '../src/attribution.mjs';
import {createGuideLink} from './generate-guide-links.mjs';
import {collectCoupangReports,validateCoupangReport,REPORT_PATHS,reportQuery} from '../src/coupang-report.mjs';
const slug='usb-c-phone-charger',link='https://coupa.ng/abc123',subId='hicrewapps',raw=JSON.stringify({version:1,subId,links:{[slug]:link}});
assert.equal(configuredLinks(raw)[slug],link);assert.equal(configuredLinks(raw,'other')[slug],undefined);assert.equal(partnerLink('https://coupa.ng.evil.example/a'),'');assert.equal(partnerLink('https://coupa.ng/a?x=1'), 'https://coupa.ng/a?x=1');assert.equal(measurementId('G-ABC1234567'),'G-ABC1234567');assert.equal(measurementId('G-ABC"'), '');
let requests=0;
assert.equal(await createGuideLink({slug,keyword:'USB-C 充電器',subId,accessKey:'test',secretKey:'secret',fetchImpl:async(url,opts)=>{requests++;const b=JSON.parse(opts.body);assert.equal(b.subId,subId);assert.equal(b.subParam,'guide-'+slug);assert.equal(new URL(b.coupangUrls[0]).searchParams.get('q'),'USB-C 充電器');assert.equal(opts.redirect,'error');return Response.json({rCode:'0',data:[{originalUrl:b.coupangUrls[0],shortenUrl:link}]});}}),link);assert.equal(requests,1);
const guides=JSON.parse(await readFile('data/guides.json','utf8')),products=JSON.parse(await readFile('data/products.json','utf8')),path='guides/'+slug+'/index.html';
const options={ga4Id:'G-ABC1234567',coupangGuideLinks:raw,metricsEnabled:true};
assert(!render(guides,products,'',null,new URLSearchParams(),options)[path].includes('data-measurement-id'));
const html=render(guides,products,'https://hicrewapps.com',null,new URLSearchParams(),{...options,production:true})[path];assert(html.includes('data-measurement-id="G-ABC1234567"'));assert(html.includes('data-coupang-guide="'+slug+'"'));assert(html.includes('href="'+link+'"'));assert(html.includes('assets/metrics.js'));
assert(!render(guides,products,'',null,new URLSearchParams(),{production:true})[path].includes('data-measurement-id'));
for(const [origin,nav,windowDnt,expected] of [['https://hicrewapps.com',{},'',1],['https://preview.pages.dev',{},'',0],['https://hicrewapps.com',{globalPrivacyControl:true},'',0],['https://hicrewapps.com',{doNotTrack:'1'},'',0],['https://hicrewapps.com',{},'1',0]]){
 const tags=[],events=[],win={doNotTrack:windowDnt},doc={currentScript:{dataset:{measurementId:'G-ABC1234567'}},referrer:'https://www.google.com/search?q=private',createElement:()=>({}),head:{appendChild:s=>tags.push(s)},addEventListener:(n,fn)=>events.push(fn)};
 new Function('location','navigator','window','document',ga4Client)({origin,href:origin+'/guides/test/?q=private&utm_source=google'},nav,win,doc);
 assert.equal(tags.length,expected);if(expected){assert(tags[0].src.endsWith('G-ABC1234567'));assert(!JSON.stringify(win.dataLayer).includes('private'));assert(JSON.stringify(win.dataLayer).includes('utm_source=google'));assert(JSON.stringify(win.dataLayer).includes('page_view'));}
}
assert.equal(reportQuery('20261120','20261126',1,subId),'startDate=20261120&endDate=20261126&subId=hicrewapps&page=1');
const report=await collectCoupangReports({start:'20261120',end:'20261126',subId,request:async(path,q)=>{assert(q.includes('&subId=hicrewapps&'));const row={date:'20261120',subId,subParam:'guide-'+slug,quantity:2,gmv:100,commission:3};return path===REPORT_PATHS.orders?[row,{...row,subId:'other'}]:path===REPORT_PATHS.cancels?[{...row,quantity:-1,gmv:-50,commission:-1.5}]:[];}});
assert.equal(report.guideAttribution[0].orderedQuantity,2);assert.equal(report.guideAttribution[0].cancelledQuantity,-1);assert.deepEqual(validateCoupangReport(report),report);
console.log('GA4 privacy/host gate, official deeplink body and guide attribution tests passed');
