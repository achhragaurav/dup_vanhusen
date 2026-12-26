import {chromium,devices} from 'playwright-core';
import fs from 'node:fs';
const browser=await chromium.launch({channel:'chrome',headless:true});
const root='https://vanheusenindia.abfrl.in';
async function inspect(path) {
 const page=await browser.newPage({...devices['Desktop Chrome'],viewport:{width:1440,height:900}});
 await page.route('**/*',r=>{const t=r.request().resourceType(),u=r.request().url();return u.startsWith(root+'/')&&!['image','font','media','stylesheet'].includes(t)?r.continue():r.abort()});
 const result=page.waitForResponse(async r=>{
  if(r.request().resourceType()!=='xhr'||!r.url().startsWith(root+'/api/abfrl'))return false;
  const data=await r.json().catch(()=>null);
  return Boolean(data?.results?.products&&data?.results?.aggregations);
 },{timeout:10000}).catch(()=>null);
 const doc=await page.goto(root+path,{waitUntil:'domcontentloaded',timeout:30000});
 const response=await result;const file='inspection/catalog-data-'+path.slice(1).replace(/[^a-z0-9]/gi,'_');if(doc.ok())fs.writeFileSync(file+'.html',await doc.text());
 if(response) {
  const {results}=await response.json();
  console.log(path,Object.keys(results.products).slice(0,9),Object.keys(results.aggregations).slice(0,8));
  fs.writeFileSync('inspection/catalog-data-'+path.slice(1).replace(/[^a-z0-9]/gi,'_')+'.json',JSON.stringify(results));
  await page.waitForTimeout(250);const labels=await page.evaluate(()=>[...document.querySelectorAll('[class*=ProductCard_productCardWrapper]')].map(el=>el.querySelector('[class*=ProductCard_tag]')?.textContent||''));fs.writeFileSync(file+'.labels',JSON.stringify(labels));
 }
 await page.close();
}
for(const path of process.argv.slice(2))await inspect(path).catch(e=>console.log(e.message));
await browser.close();
