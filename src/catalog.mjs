import fs from 'node:fs';
import path from 'node:path';
import {compactList,compactProduct,pageProps} from './catalog-model.mjs';

const source='https://vanheusenindia.abfrl.in';
const base=path.join(process.cwd(),'public','data');
const read=name=>JSON.parse(fs.readFileSync(path.join(base,name),'utf8'));
const routes=read('routes.json');
const categories=new Set([...routes.categories,...routes.extra,...routes.menuData,...routes.homeSections,...routes.homepage.map(v=>v.href)].map(s=>s.split('?')[0]));
const gallery=read('products.json');
const products=new Map(), lists=new Map(), cache=new Map();
for(const item of read('swatch-products.json'))products.set(item.href,item);
for(const file of fs.readdirSync(path.join(base,'catalog'))){
  if(!/^(?:c|shop|b)_[\w]+\.json$/.test(file))continue;
  const list=read('catalog/'+file);
  const url='/'+file.slice(0,-5).replace('_','/').replaceAll('_','-');
  lists.set(url,list);
  categories.add(url);
  for(const item of list.items)products.set(item.href,item);
}

const availableSorts=new Set(['popular','position','price','discount','newest','new','date_add','sellingprice','bestseller']);
const validFacet=/^[\w -]+__fq:[\p{L}\p{N}#()., &%/+'_-]+$/u;
export function listingUrl(pathname,params){
  const url=new URL(pathname,source);
  const page=Math.max(1,Math.min(530,parseInt(params.get('page'),10)||1));
  const sort=params.get('orderby');
  const filters=[...new Set(params.getAll('fp[]').join('|').split('|').filter(f=>f.length<140&&validFacet.test(f)))].slice(0,32);
  if(page>1||filters.length||sort){
    url.searchParams.set('page',String(page));
    url.searchParams.set('orderby',availableSorts.has(sort)?sort:'popular');
    url.searchParams.set('orderway',params.get('orderway')==='desc'?'desc':'asc');
  }
  if(pathname==='/c/search')url.searchParams.set('search_query',(params.get('search_query')||'').trim().slice(0,100));
  // The storefront tests the raw parameter name before decoding the value.
  // Encoding the brackets as %5B%5D silently requests the whole catalog.
  if(filters.length)url.search+='&fp[]='+encodeURIComponent(filters.join('|'));
  return url;
}

function lookupKey(target){
  const p=target.searchParams;
  const sort=p.get('orderby')||'popular',dir=p.get('orderway')||'asc';
  const filters=(p.get('fp[]')||'').split('|').sort();
  return JSON.stringify([target.pathname,p.get('page')||'1',sort,dir,filters,p.get('search_query')]);
}

const snapshots=new Map();
for(const [href,list] of Object.entries(read('filtered-catalog.json'))){
  const url=new URL(href,source);
  categories.add(url.pathname);
  snapshots.set(lookupKey(url),list);
  for(const item of list.items)products.set(item.href,item);
}

let active=0;
async function cached(key,load){
  const found=cache.get(key);
  if(found&&found.until>Date.now())return found.value;
  if(active>=3||process.env.CATALOG_OFFLINE==='1')return null;
  active++;
  const value=load().catch(error=>{
    console.warn('Catalog lookup failed',error.message.split('\n')[0]);
    return null;
  }).finally(()=>{active--});
  if(cache.size>=120)cache.delete(cache.keys().next().value);
  cache.set(key,{until:Date.now()+15*60*1000,value});
  const result=await value;
  if(!result)cache.delete(key);
  return result;
}

// Public category HTML is delivered without the actual items. Read the
// result of the storefront's own anonymous product lookup in a clean page.
async function browse(url){
  const {chromium,devices}=await import('playwright-core');
  const browser=await chromium.launch({channel:process.env.CATALOG_CHROME_CHANNEL||'chrome',headless:true,timeout:6000});
  try{
    const page=await browser.newPage({...devices['Desktop Chrome'],serviceWorkers:'block'});
    await page.route('**/*',route=>{
      const request=route.request(), target=new URL(request.url());
      const type=request.resourceType();
      const allowed=target.origin===source&&(
        request.method()==='GET'&&(['document','fetch'].includes(type)&&target.pathname===url.pathname||['script','stylesheet'].includes(type))||
        type==='xhr'&&target.pathname==='/api/abfrl'&&/"GET_(PRODUCTS|PLP_ENGINE_SEARCH|COLORS_FILTER|SHOP_INFO|MESSAGES)"/.test(request.postData()||''));
      return allowed?route.continue():route.abort();
    });
    const offset=r=>Number(r.request().postData()?.match(/"offset":(\d+)/)?.[1]||0);
    const waitForProducts=(expected=0)=>page.waitForResponse(async response=>{
      if(response.request().resourceType()!=='xhr'||!response.ok())return false;
      if(offset(response)!==expected)return false;
      const data=await response.json().catch(()=>null);
      return Boolean(data?.results?.products?.hits&&(expected>0||data.results.aggregations));
    },{timeout:8500}).catch(()=>null);
    const results=waitForProducts();
    const firstUrl=url.href.replace(/\?page=\d+&/,'?page=1&');
    const doc=await page.goto(firstUrl,{waitUntil:'domcontentloaded',timeout:7000});
    if(!doc?.ok())return null;
    let reply=await results;
    if(!reply)return null;
    // A direct page=N visit can still start at offset zero.
    const pageNumber=Number(url.searchParams.get('page'))||1;
    const initial=(await reply.json()).results;
    const first=initial.products;
    const wanted=(pageNumber-1)*(first.hits.length||32);
    const deadline=Date.now()+12000;
    if(wanted>=first.total&&pageNumber>1)return {items:[],total:first.total,facets:{},breadcrumbs:[]};
    while(offset(reply)<wanted){
      if(Date.now()>deadline)return null;
      const previous=offset(reply);
      // The CTA is present alongside skeletons, before React commits the batch.
      // Wait for the first link from this batch before requesting another one.
      const id=(await reply.json()).results.products.hits[0]?._source?.ProductID;
      if(!id)return null;
      if(!previous)await page.locator('main a[href*="-'+Number(id)+'.html"]').first().waitFor({state:'attached',timeout:4000});
      await page.waitForTimeout(600);
      const next=waitForProducts(previous+first.hits.length);
      await page.locator('[class*=SubCategory_ctaButton] button:not(:disabled)').first()
        .evaluate(b=>b.click(),null,{timeout:3000});
      reply=await next;
      if(!reply||offset(reply)<=previous)throw new Error('Catalog pagination failed after offset '+previous);
    }
    const resultsPage=(await reply.json()).results;
    const list=compactList({...resultsPage,aggregations:resultsPage.aggregations||initial.aggregations},await doc.text());
    for(const item of list.items){
      if(products.size<4000)products.set(item.href,item);
    }
    return list;
  }finally{await browser.close()}
}

async function detail(href){
  const response=await fetch(source+href,{redirect:'error',signal:AbortSignal.timeout(4500)});
  if(!response.ok)return null;
  const info=pageProps(await response.text());
  const product=compactProduct(info.product);
  return product&&{...product,pageTitle:info.pageTitle};
}

const words=text=>text.toLowerCase().split(/[^a-z0-9]+/).filter(v=>v&&!['all','for','and','by','van','heusen','collection'].includes(v)).map(v=>v.replace(/s$/,''));
const searchTerms=new WeakMap();
function localResults(route,query){
  const search=route==='/c/search';
  const tokens=route==='/c/allproducts'?[]:words(search?query:route.split('/').pop());
  const matches=[...products.values()].filter(p=>{
    if(!searchTerms.has(p))searchTerms.set(p,words([p.name,p.category,p.href,...Object.values(p.features)].join(' ')));
    const keys=searchTerms.get(p);
    return tokens.every(t=>keys.some(k=>k.startsWith(t)));
  });
  const title=search?'Search results for “'+query+'”':routes.homepage.find(r=>r.href===route)?.text||route.split('/').pop().replaceAll('-',' ');
  return {title,breadcrumbs:[[title,route]],items:matches,total:matches.length,facets:{},local:true};
}

export async function catalogApi(url){
  const params=url.searchParams;
  const href=params.get('path')||'';
  if(url.pathname==='/api/catalog/product'){
    if(!/^\/p\/[a-zA-Z0-9_-]+-\d+\.html$/.test(href)||!(Object.hasOwn(gallery,href)||products.has(href)))return null;
    const live=await cached(href,()=>detail(href));
    if(live)return live;
    if(products.has(href))return products.get(href);
    const id=href.match(/-(\d+)\.html$/)[1];
    const images=gallery[href].map(s=>routes.imageBase+s);
    return {id,href,images,name:href.slice(3,-6-id.length).replaceAll('-',' '),sizes:[],features:{},breadcrumbs:[],brand:'Van Heusen',unavailable:true};
  }
  if(url.pathname!=='/api/catalog/list')return null;
  if(href==='/c/search'){
    const target=listingUrl(href,params);
    const query=target.searchParams.get('search_query');
    if(query){
      const result=await cached(lookupKey(target),()=>browse(target));
      if(result)return {...result,title:result.title||'Search results for “'+query+'”'};
    }
    return localResults(href,query);
  }
  if(!/^\/(?:c|shop|b)\/[a-zA-Z0-9_-]+$/.test(href)||!categories.has(href))return null;
  const target=listingUrl(href,params), saved=lists.get(href);
  const snapshot=snapshots.get(lookupKey(target));
  // Reuse captured continuation pages only while the current first page
  // agrees with the capture. A changed count or ranking requires fresh pages.
  if(snapshot&&Number(target.searchParams.get('page'))>1){
    const start=new URL(target);
    start.searchParams.set('page','1');
    const key=lookupKey(start),entry=cache.get(key),savedStart=snapshots.get(key);
    const current=entry&&entry.until>Date.now()?await entry.value:null;
    if(current&&current.total===snapshot.total&&savedStart?.items.length===current.items.length&&
        current.items.every((item,i)=>item.id===savedStart.items[i].id&&item.price===savedStart.items[i].price)){
      return {...snapshot,fromSnapshot:true};
    }
  }
  const live=await cached(lookupKey(target),()=>browse(target));
  if(live)return live;
  if(snapshot)return {...snapshot,fromSnapshot:true};
  if(saved&&!target.search)return saved;
  if(Number(target.searchParams.get('page'))>1)throw new Error('Could not retrieve the next page');
  return {...(saved||localResults(href)),local:true};
}
