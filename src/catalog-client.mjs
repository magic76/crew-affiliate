import {render,catalogMarkup} from './render.mjs';
import {validateCatalog,CATALOG_MAX_AGE_MS} from './catalog-model.mjs';
export function freshSnapshot(value,now=Date.now()){
 try{return validateCatalog(value,new Date(now));}catch{return null;}
}
export function pageMarkup(target,catalog,params=new URLSearchParams()){
 return render([],[],'',catalog,params,{target,validatedSnapshot:true})[target]||'';
}
function fragment(html){const t=document.createElement('template');t.innerHTML=html;return t.content;}
export async function hydrateCatalog(target,{fetchImpl=fetch}={}){
 const main=document.querySelector('main');
 if(!main)return;
 const original=main.innerHTML;
 const slots=[...main.querySelectorAll('[data-live-guide]')];
 const params=new URLSearchParams(location.search);
 const home=target==='index.html';
 const homeShortcuts=home?main.querySelector('.shop-shortcuts'):null;
 const originalShortcuts=homeShortcuts?.innerHTML;
 let current=null,timer,trending=[];
 function display(catalog){
  if(slots.length){
   const markup=catalog?catalogMarkup(catalog,trending):null;
   for(const slot of slots)slot.replaceChildren(fragment(markup?markup.guideCatalog(slot.dataset.liveGuide):''));
   return;
  }
  const html=pageMarkup(target,catalog,params);
  if(home){
   for(const id of ['daily-deals','trending-products','popular-categories'])main.querySelector('#'+id)?.remove();
   if(catalog){
    const anchor=main.querySelector('#affiliate-products')||main.querySelector('#guides');
    if(anchor)anchor.before(fragment(catalogMarkup(catalog,trending).dealSection()));
    const shortcuts=fragment(html).querySelector('.shop-shortcuts');
    if(homeShortcuts&&shortcuts)homeShortcuts.replaceChildren(...shortcuts.childNodes);
   }else if(homeShortcuts)homeShortcuts.innerHTML=originalShortcuts;
   return;
  }
  const replacement=fragment(html).querySelector('main');
  if(replacement)main.replaceChildren(...replacement.childNodes);
  else main.innerHTML=original;
 }
 function expire(){
  if(current&&Date.now()-Date.parse(current.fetchedAt)>=CATALOG_MAX_AGE_MS){
   current=null;display(null);
  }
 }
 function watch(){
  clearTimeout(timer);
  if(current)timer=setTimeout(expire,Math.max(0,Date.parse(current.fetchedAt)+CATALOG_MAX_AGE_MS-Date.now()));
 }
 window.addEventListener('pageshow',expire);
 document.addEventListener('visibilitychange',expire);
 try{
  const [response,trendResponse]=await Promise.all([fetchImpl('/api/catalog-data',{credentials:'omit',referrerPolicy:'no-referrer'}),fetchImpl('/api/trending-products',{credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>null)]);
  if(response.ok)current=freshSnapshot(await response.json());
  if(trendResponse?.ok){const data=await trendResponse.json();trending=Array.isArray(data.products)?data.products:[];}
 }catch{}
 if(!current){
  if(target==='search/index.html'||target==='categories/index.html')display(null);
  return;
 }
 display(current);watch();expire();
}
if(typeof document!=='undefined'&&location.origin==='https://hicrewapps.com'){
 const target=document.querySelector('script[data-catalog-target]')?.dataset.catalogTarget;
 if(target)hydrateCatalog(target);
}
