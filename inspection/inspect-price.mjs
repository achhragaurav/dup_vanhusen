import {chromium,devices} from 'playwright-core';
import fs from 'node:fs';
const promo=JSON.parse(fs.readFileSync('public/data/routes.json')).extra.find(p=>p.includes('Discount__fq')).replace('popular','price');
const browser=await chromium.launch({channel:'chrome'});
const origin='https://vanheusenindia.abfrl.in';
try{
 for(const mode of ['public-read','with-session']){
  const p=await browser.newPage(devices['Desktop Chrome']);
  await p.route('**/*',route=>{
    const r=route.request(),u=new URL(r.url());
    if(u.origin===origin&&r.postData())console.log(u.pathname,r.resourceType(),r.postData().match(/"[A-Z_]{4,}"/g)?.slice(0,3));
    const allowed=u.origin===origin&&!['image','font','media'].includes(r.resourceType())&&(!r.postData()||r.postData().includes('"GET_')||mode==='with-session'&&r.postData().includes('"CHECK_SESSION"'));
    return allowed?route.continue():route.abort();
  });
  p.on('response',async res=>{
    if(!res.request().postData()?.includes('"GET_PRODUCTS"'))return;
    try{
     const data=(await res.json()).results;
     console.log(mode,res.request().postData().match(/"offset":\d+/)?.[0],data.products.total,data.products.hits[0]._source.ProductID,data.products.hits[0]._source.SellingPrice);
    }catch{}
  });
  await p.goto(origin+promo,{waitUntil:'domcontentloaded'});
  await p.waitForTimeout(2200);
  console.log(mode,await p.locator('main a[href*="/p/"]').first().getAttribute('href',{timeout:1300}).catch(()=>''),(await p.locator('main').innerText()).slice(270,480));
  await p.locator('[class*=SubCategory_ctaButton] button').first().evaluate(b=>b.click(),null,{timeout:2000}).catch(()=>{});
  await p.waitForTimeout(1700);
  await p.close();
 }
}finally{await browser.close()}
