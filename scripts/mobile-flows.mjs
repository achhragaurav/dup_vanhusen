import {chromium,devices} from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const base=process.env.BASE_URL||'http://127.0.0.1:3000';
const browser=await chromium.launch({channel:'chrome'});
const results=[],errors=[];
try{
 const page=await browser.newPage({...devices['Pixel 7'],viewport:{width:375,height:812},deviceScaleFactor:1});
 page.setDefaultTimeout(16000);
 page.on('pageerror',e=>errors.push(e.message.slice(0,90)));
 page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))errors.push([r.status(),r.url()])});
 const visit=async path=>page.goto(base+path,{waitUntil:'domcontentloaded'});
 const find=q=>page.locator(q).first();
 async function check(label,fn){
   try{await fn();assert.ok(await page.evaluate(()=>document.body.scrollWidth<=375));results.push([label,true])}
   catch(e){results.push([label,false,e.message.slice(0,185)])}
   console.log(results.at(-1));
 }
 await check('FAQ initial answer and switching',async()=>{
   await visit('/faqdetail');
   const buttons=page.locator('[data-answers="0"] > .MuiAccordion-root > h3 button');
   await buttons.first().waitFor();
   assert.equal(await buttons.first().getAttribute('aria-expanded'),'true');
   await buttons.nth(1).click();
   assert.equal(await buttons.nth(1).getAttribute('aria-expanded'),'true');
   assert.equal(await buttons.first().getAttribute('aria-expanded'),'false');
 });
 await check('signed-out wishlist and login close',async()=>{
   await visit('/wishlist');
   await find('main button').click();
   await find('[class*=Login_closeBtn]').click();
   await find('.MuiDialog-root').waitFor({state:'hidden'});
 });
 await check('checkout back and recommendation wishlist',async()=>{
   await visit('/checkout');
   await find('[class*=Checkout_ui_backBtnMobile]').click();
   await find('.bag-picks button').click();
   await visit('/wishlist');
   await find('.bag-item').waitFor();
   await find('.bag-item button').click();
   await find('.account-guest').waitFor();
 });
 await check('blog dismiss',async()=>{
   await visit('/blog');
   const close=page.frameLocator('iframe[title="Van Heusen Blog"]').locator('.mfp-close').first();
   await close.click();
   await close.waitFor({state:'hidden'});
 });
 await check('shirt search and mobile filter count',async()=>{
   await visit('/c/search?search_query=shirt');
   await find('.productCard').waitFor();
   assert.equal(await find('[class*=Mobile_Filter_applied_count]').textContent(),'4');
   await find('[class*=Mobile_Filter_button-filter]').click();
   assert.equal(await page.locator('dialog input:checked').count(),4);
   await find('dialog [aria-label=Close]').click();
 });
 await check('jeans banner, gallery swipe and size choice',async()=>{
   await visit('/c/men-jeans');
   await find('.cat-banner img').evaluate(i=>i.decode());
   const link=await find('.cat-image').getAttribute('href');
   await visit(link);
   await find('.cat-gallery img').waitFor();
   const gallery=find('.cat-gallery');
   await gallery.evaluate(el=>el.scrollTo({left:el.clientWidth,behavior:'instant'}));
   assert.ok(await gallery.evaluate(el=>el.scrollLeft>0));
   await find('[data-value]:not([disabled])').click();
 });
}finally{
 await browser.close();
 fs.writeFileSync('inspection/verification/mobile-flows.json',JSON.stringify({results,errors},null,2));
 console.log(errors.slice(0,4));
 if(errors.length||results.some(r=>!r[1]))process.exitCode=1;
}
