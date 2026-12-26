import { chromium,devices } from 'playwright-core';
import { compactList } from '../src/catalog-model.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const site='https://vanheusenindia.abfrl.in';
const routes=JSON.parse(fs.readFileSync('public/data/routes.json')).extra.filter(p=>p.includes('fp[]'));
const promo=routes.find(p=>p.startsWith('/c/allproducts?'));
const browser=await chromium.launch({channel:'chrome'});
const context=await browser.newContext(devices['Desktop Chrome']);
const snapshots={};
const verify=process.argv.includes('--verify');
async function capture(href){
 const page=await context.newPage();
 try{
  const request=page.waitForResponse(r=>r.url()===site+'/api/abfrl'&&r.request().postData()?.includes('"GET_PRODUCTS"'),{timeout:20000}).catch(()=>null);
  const doc=await page.goto(site+href,{waitUntil:'domcontentloaded'});
  const reply=await request;
  assert.ok(reply?.ok(),href);
  const {results}=await reply.json();
  const list=compactList(results,await doc.text());
  const selection=await page.locator('main [class*=SelectSize_selectSize_heading]').first().textContent({timeout:2200}).catch(()=>'');
  console.log(decodeURIComponent(href).slice(-50),list.total,list.items.length,list.items[0]?.id,selection,reply.request().postData().match(/"offset":\d+/)?.[0]);
  assert.equal(list.items.length,results.products.hits.length);
  if(selection==='Select Your Category')list.quickFilter='Category';
  snapshots[href]=list;
  if(href===promo){
   for(let index=2;index<=Math.ceil(list.total/list.items.length)&&index<15;index++){
    const next=page.waitForResponse(r=>r.url()===site+'/api/abfrl'&&r.request().postData()?.includes('"GET_PRODUCTS"'),{timeout:12000}).catch(()=>null);
    const button=page.locator('[class*=SubCategory_ctaButton] button').first();
    await button.evaluate(b=>b.click(),null,{timeout:5000});
    const response=await next;
    assert.ok(response?.ok());
    const part=compactList((await response.json()).results,await doc.text());
    console.log('page',index,part.items.length,part.items[0]?.id,response.request().postData().match(/"offset":\d+/)?.[0]);
    snapshots[href.replace('page=1','page='+index)]={...part,quickFilter:list.quickFilter};
    await page.waitForTimeout(450);
   }
  }
 }finally{await page.close()}
}
try{
 await capture(promo);
 const {total,items}=snapshots[promo];
 const count=Math.ceil(total/items.length);
 assert.ok(count>0&&count<15);
 const paths=['/c/allproducts',promo.split('%7CDiscount')[0],...(verify?[]:routes.filter(r=>r!==promo))];
 for(const path of paths){
  if(!snapshots[path])await capture(path);
 }
 const ids=Object.entries(snapshots).filter(([p])=>p.includes('Discount__fq')).flatMap(([,l])=>l.items.map(p=>p.id));
 console.log('unique',new Set(ids).size,'of',total);
 assert.equal(new Set(ids).size,total);
 fs.writeFileSync(verify?'inspection/allproducts/current.json':'public/data/filtered-catalog.json',JSON.stringify(snapshots));
}finally{await browser.close()}
