import { chromium, devices } from 'playwright-core';
import fs from 'node:fs';
const source='https://vanheusenindia.abfrl.in';
const paths=JSON.parse(fs.readFileSync('public/data/routes.json')).extra.filter(p=>p.includes('fp[]'));
const browser=await chromium.launch({channel:'chrome'});
try{
for(const path of [paths[0],paths[5]]){
 for(const query of new Set([path,path.replace('fp[]','fp%5B%5D'),path.replaceAll('%20','+')])){
  const page=await browser.newPage(devices['Desktop Chrome']);
  const req=page.waitForResponse(r=>r.url()===source+'/api/abfrl'&&r.request().postData()?.includes('"GET_PRODUCTS"'),{timeout:18000}).catch(()=>null);
  await page.goto(source+query,{waitUntil:'domcontentloaded'});
  const response=await req;
  console.log(query.slice(0,85), (await response?.json())?.results?.products?.total, response?.request().postData()?.match(/.{0,15}(?:Bras|Academy).{0,45}/g));
  await page.close();
 }
}
}finally{await browser.close()}

