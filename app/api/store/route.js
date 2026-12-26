import {chromium,devices} from 'playwright-core';
import directory from '../../../public/data/routes.json';

const known=new Set(directory.stores);
const cache=new Map();
let active=0;

export async function GET(request){
  const params=new URL(request.url).searchParams;
  const path='/storelocator/details?id='+params.get('id')+'&pin='+params.get('pin');
  if(!known.has(path))return Response.json(null,{status:404});
  if(cache.has(path))return Response.json(cache.get(path));
  if(active>=2)return Response.json(null,{status:503});
  active++;
  let browser;
  try{
    browser=await chromium.launch({channel:'chrome',headless:true});
    const page=await browser.newPage({...devices['Desktop Chrome'],serviceWorkers:'block'});
    await page.goto('https://vanheusenindia.abfrl.in'+path,{waitUntil:'domcontentloaded',timeout:12000});
    await page.waitForSelector('[class*=StoreDetails_storeName]',{timeout:5000});
    const store=await page.evaluate(()=>{
      const get=key=>document.querySelector('[class*=StoreDetails_'+key+']')?.textContent.trim();
      return {name:get('storeName'),address:get('address__'),phone:get('tel'),express:!!get('services__')};
    });
    if(store.name&&store.address)cache.set(path,store);
    return Response.json(store);
  }catch{
    return Response.json(null,{status:503});
  }finally{
    active--;
    await browser?.close();
  }
}
