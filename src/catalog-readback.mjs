import {guideOffers,validateCatalog} from './catalog-model.mjs';
import {render,catalogMarkup} from './render.mjs';
import {catalogCounts} from './catalog-search.mjs';
export async function verifyPublished(snapshot,{fetchImpl=fetch,delayImpl=ms=>new Promise(r=>setTimeout(r,ms)),attempts=12}={}){
  const origin='https://hicrewapps.com',endpoint=origin+'/api/catalog';
  const guides=Object.keys(snapshot.guides).filter(slug=>guideOffers(snapshot,slug).length);
  const category=snapshot.categories.find(c=>c.products.length)?.categoryId;
  const count=catalogCounts(snapshot).uniqueProducts;
  const expected=[['/search/',`找到 <strong>${count}</strong> 筆商品`],['/','id="daily-deals"'],['/deals/','每日特價'],...(category?[['/categories/'+category+'/','catalog-grid']]:[]),...guides.map(slug=>['/guides/'+slug+'/','id="guide-products"'])];
  for(let attempt=0;attempt<attempts;attempt++){
    try{
      const response=await fetchImpl(endpoint,{redirect:'error',signal:AbortSignal.timeout(10000),headers:{'Cache-Control':'no-cache'}});
      const status=await response.json();
      if(response.ok&&status.ready===true&&status.counts?.uniqueProducts===count&&Date.parse(status.fetchedAt)>=Date.parse(snapshot.fetchedAt)){
        let publicData;
        const pages=[];
        for(let i=0;i<expected.length;i+=5)pages.push(...await Promise.all(expected.slice(i,i+5).map(async ([path,marker])=>{
          const response=await fetchImpl(origin+path,{redirect:'error',signal:AbortSignal.timeout(10000),headers:{'Cache-Control':'no-cache'}});
          const html=await response.text();
          if(!response.ok)return false;
          // Keep the previous SSR verification during rollout and for legacy category URLs.
          if(!html.includes('data-catalog-target='))return html.includes(marker)&&html.includes('rel="sponsored nofollow noopener noreferrer"')&&html.includes('catalog-card')&&html.includes('NT
        })));
        if(pages.every(Boolean))return expected.length;
        console.warn(JSON.stringify({readbackMissing:expected.filter((_,i)=>!pages[i]).map(([path])=>path)}));
      }else console.warn(JSON.stringify({readbackReady:status.ready===true,countMatches:status.counts?.uniqueProducts===count,fresh:Date.parse(status.fetchedAt)>=Date.parse(snapshot.fetchedAt)}));
    }catch{console.warn('Catalog readback request failed');}
    if(attempt+1<attempts)await delayImpl(10000);
  }
  throw Error('Public page verification failed');
}
)&&(!path.startsWith('/guides/')||(html.includes('data-product-image')&&html.includes('assets/product-image.js')));
          if(!publicData)publicData=(async()=>{
            const response=await fetchImpl(origin+'/api/catalog-data',{redirect:'error',signal:AbortSignal.timeout(10000),headers:{'Cache-Control':'no-cache'}});
            if(!response.ok)throw Error('Public catalog unavailable');
            const current=validateCatalog(await response.json());
            if(Date.parse(current.fetchedAt)<Date.parse(snapshot.fetchedAt)||catalogCounts(current).uniqueProducts!==count)throw Error('Public catalog mismatch');
            if(Date.parse(current.fetchedAt)===Date.parse(snapshot.fetchedAt)&&JSON.stringify(current)!==JSON.stringify(validateCatalog(snapshot)))throw Error('Public catalog content mismatch');
            const script=await fetchImpl(origin+'/assets/catalog-client.mjs',{redirect:'error',signal:AbortSignal.timeout(10000)});
            if(!script.ok||!(await script.text()).includes('hydrateCatalog'))throw Error('Catalog client unavailable');
            return current;
          })();
          const current=await publicData;
          const key=path==='/'?'index.html':path.slice(1)+'index.html';
          if(!html.includes('data-catalog-target="'+key+'"')||!html.includes('assets/catalog-client.mjs')||!html.includes('assets/product-image.js'))return false;
          const slug=path.startsWith('/guides/')?path.split('/')[2]:null;
          if(slug&&!html.includes('data-live-guide="'+slug+'"'))return false;
          const live=slug?catalogMarkup(current).guideCatalog(slug):render([],[],'',current,new URLSearchParams(),{target:key,validatedSnapshot:true})[key]||'';
          return live.includes(marker)&&live.includes('rel="sponsored nofollow noopener noreferrer"')&&live.includes('catalog-card')&&live.includes('NT
        })));
        if(pages.every(Boolean))return expected.length;
        console.warn(JSON.stringify({readbackMissing:expected.filter((_,i)=>!pages[i]).map(([path])=>path)}));
      }else console.warn(JSON.stringify({readbackReady:status.ready===true,countMatches:status.counts?.uniqueProducts===count,fresh:Date.parse(status.fetchedAt)>=Date.parse(snapshot.fetchedAt)}));
    }catch{console.warn('Catalog readback request failed');}
    if(attempt+1<attempts)await delayImpl(10000);
  }
  throw Error('Public page verification failed');
}
)&&(!slug||live.includes('data-product-image'));
        })));
        if(pages.every(Boolean))return expected.length;
        console.warn(JSON.stringify({readbackMissing:expected.filter((_,i)=>!pages[i]).map(([path])=>path)}));
      }else console.warn(JSON.stringify({readbackReady:status.ready===true,countMatches:status.counts?.uniqueProducts===count,fresh:Date.parse(status.fetchedAt)>=Date.parse(snapshot.fetchedAt)}));
    }catch{console.warn('Catalog readback request failed');}
    if(attempt+1<attempts)await delayImpl(10000);
  }
  throw Error('Public page verification failed');
}
