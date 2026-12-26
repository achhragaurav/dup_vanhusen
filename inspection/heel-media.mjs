import {chromium,devices} from 'playwright-core';
import {pageProps} from '../src/catalog-model.mjs';
import fs from 'node:fs';
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage(devices['Desktop Chrome']);
 for(const [url,photos] of Object.entries(JSON.parse(fs.readFileSync('public/data/products.json')))){
   if(photos.length)continue;
   const doc=await page.goto('https://vanheusenindia.abfrl.in'+url,{waitUntil:'domcontentloaded'});
   const product=pageProps(await doc.text()).product;
   await page.waitForTimeout(750);
   const imgs=await page.locator('main img').evaluateAll(imgs=>imgs.filter(i=>i.width>180).slice(0,7).map(i=>[i.src,i.naturalWidth]));
   console.log(url,product.ProductID,JSON.stringify(product.Media).slice(0,245),imgs.slice(0,2));
   fs.writeFileSync('inspection/paired/'+url.slice(3)+'.json',JSON.stringify({product,imgs}));
 }
}finally{await browser.close()}
