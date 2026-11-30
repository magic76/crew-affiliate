export const DEFAULT_SUB_ID='hicrewapps';
export const validSubId=v=>typeof v==='string'&&/^[A-Za-z0-9]{1,20}$/.test(v);
export const measurementId=v=>typeof v==='string'&&/^G-[A-Z0-9]{4,20}$/.test(v)?v:'';
export const guideTag=slug=>'guide-'+slug;
export const guideSlug=tag=>typeof tag==='string'&&/^guide-[a-z0-9-]{1,80}$/.test(tag)?tag.slice(6):null;
export function partnerLink(value){
 if(typeof value!=='string'||value.length>4096||/[\s\\<>"']/.test(value))return '';
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&['coupa.ng','link.tw.coupang.com','coupang.onelink.me'].includes(u.hostname)&&u.pathname!=='/'?value:'';}catch{return '';}
}
// Only official generated URLs are accepted; never append query parameters to affiliate short links.
export function configuredLinks(raw,subId=DEFAULT_SUB_ID){
 if(typeof raw!=='string'||raw.length>262144||!validSubId(subId))return {};
 try{
  const data=JSON.parse(raw);if(data.version!==1||data.subId!==subId||!data.links||typeof data.links!=='object'||Array.isArray(data.links))return {};
  const result=Object.create(null);
  for(const [slug,link] of Object.entries(data.links)){if(/^[a-z0-9-]{1,80}$/.test(slug)&&partnerLink(link))result[slug]=link;}
  return result;
 }catch{return {};}
}
export function gaMarkup(id,production,prefix){
 const valid=measurementId(id);return production&&valid?'<script src="'+prefix+'assets/ga4.js" data-measurement-id="'+valid+'" defer></script>':'';
}
export function gaClient(){
 if(location.origin!=='https://hicrewapps.com'||navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1')return;
 const id=document.currentScript?.dataset.measurementId;
 if(!/^G-[A-Z0-9]{4,20}$/.test(id??'')||window.__crewGA4)return;
 window.__crewGA4=true;
 window.dataLayer=window.dataLayer||[];
 function gtag(){window.dataLayer.push(arguments);}
 window.gtag=gtag;
 gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});
 gtag('js',new Date());
 // Restrict page URLs to the path plus common campaign parameters. Never send internal search terms or product IDs.
 const u=new URL(location.href);const page=new URL(u.origin+u.pathname);
 for(const k of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id']){const v=u.searchParams.get(k);if(v&&/^[A-Za-z0-9_.-]{1,100}$/.test(v))page.searchParams.set(k,v);}
 let ref='';try{if(document.referrer){const r=new URL(document.referrer);ref=r.origin===u.origin?r.origin+r.pathname:r.origin;}}catch{}
 gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:page.href,page_referrer:ref});
 gtag('event','page_view',{send_to:id,page_location:page.href,page_referrer:ref});
 const click=e=>{if(!e.isTrusted||(e.type==='auxclick'&&e.button!==1)||(e.type==='click'&&e.button!==0))return;const a=e.target instanceof Element?e.target.closest('a[rel~="sponsored"]'):null;if(!a)return;try{const host=new URL(a.href).hostname;const provider=['coupa.ng','link.tw.coupang.com','coupang.onelink.me'].includes(host)?'coupang':['s.shopee.tw','shope.ee','shopee.tw'].includes(host)?'shopee':null;if(provider)gtag('event','affiliate_outbound',{send_to:id,provider,guide_attribution:a.dataset.coupangGuide?'tagged':'untagged',page_location:page.href});}catch{}};
 document.addEventListener('click',click);document.addEventListener('auxclick',click);
 const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+id;document.head.appendChild(script);
}
export const ga4Client='('+gaClient.toString()+')();';
