import {chromium,devices} from 'playwright-core';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const base=process.env.BASE_URL||'http://127.0.0.1:3000';
const browser=await chromium.launch({channel:'chrome'});
const folder='inspection/verification/';
const results=[];
const page=await browser.newPage({...devices['Desktop Chrome'],viewport:{width:1440,height:900}});
page.setDefaultTimeout(8000);
const errors=[];
page.on('pageerror',e=>errors.push(e.message.slice(0,130)));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,110))});
const visit=path=>page.goto(base+path,{waitUntil:'domcontentloaded',timeout:30000});
const one=q=>page.locator(q).first();
const click=q=>one(q).click();
const wait=q=>one(q).waitFor();
async function run(label,test){
 try{await test();results.push([label,true])}
 catch(e){results.push([label,false,e.message.slice(0,400)]);await page.screenshot({path:folder+label+'.png'})}
 console.log(results.at(-1));
}
await run('fresh-login',async()=>{
  await visit('/');
  await wait('.Login_closeBtn__x0ntr');
  await page.waitForTimeout(350);
  await page.screenshot({path:folder+'login.png'});
  await click('.Login_closeBtn__x0ntr');
  await page.waitForTimeout(450);
});
await run('markup',async()=>{
 const expected=JSON.parse(fs.readFileSync('src/generated/shell-desktop.json'));
 const comparison=await page.evaluate(async expected=>{
  const source=await (await fetch('/')).text();
  const d=new DOMParser().parseFromString(source,'text/html');
  const diffs=[];
  for(const key of ['header','footer']){
   const other=document.createElement(key);
   other.innerHTML=expected[key].markup;
   const a=d.querySelector(key).innerHTML,b=other.innerHTML;
   let i=0;while(a[i]===b[i]&&i<a.length)i++;
   diffs.push([key,i,a.length,b.length,a.slice(i-40,i+100),b.slice(i-40,i+100)]);
  }
  return diffs
 },expected);
 for (const [tag,equalLength,actual,wanted] of comparison){
   assert.equal(actual,wanted,tag);
   assert.equal(equalLength,wanted,tag);
 }
});
await run('hero',async()=>{
  await click('.swiper-button-next');
  await page.waitForTimeout(2100);
  assert.ok(await one('.swiper-slide-active img').getAttribute('alt')!=='End Of Season Sale Men');
});
await run('menu',async()=>{
 await one('header a[href="/c/men"]').hover();
 await wait('header a[href="/c/men-formal-shirts"]');
 await page.mouse.move(0,0);
});
await run('tabs-and-wishlist',async()=>{
 await click('[class*=ProductCategories_buttonContainer] button:nth-of-type(1):text("Women")');
 await wait('[class*=NewArrivals_newarrivalsContainer] [class*=ProductCategories_activeButton] button:text("Women")');
 await click('[class*=NewArrivals_newarrivalsContainer] [class*=ProductCard_wishlistContainer]');
 await visit('/wishlist');
 await wait('.bag-item');
});
await run('filter',async()=>{
 await visit('/c/men-formal-shirts');
 await click('label[for=size-1]');
 assert.ok(page.url().includes('Sizes'));
 await click('[class*=CustomDropdown_selectedText]');
 await click('[data-sort="4"]');
 assert.ok(page.url().includes('orderby=price'));
});
await run('buy',async()=>{
 await visit('/p/men-charcoal-slim-fit-solid-full-sleeves-formal-shirt-40586334.html');
 await click('[data-value="40"]');
 await click('[data-cart]');
 await visit('/cart');
 await wait('.bag-item');
 await page.selectOption('.bag-item select','2');
 await click('a[href="/checkout"]');
 await wait('.basket-layout');
});
await run('stores',async()=>{
 await visit('/storelocator');
 await one('[class*=StoreLocator_box]').fill('Mumbai');
 await click('.store-choice');
 await wait('[class*=StoreDetails_storeName]');
});
await run('mobile-drawer',async()=>{
 await page.setViewportSize({width:375,height:812});
 await visit('/');
 await click('header [aria-label="Menu"]');
 await wait('.MuiDrawer-paper');
 await page.keyboard.press('Escape');
});
await browser.close();
fs.writeFileSync(folder+'flows.json',JSON.stringify({results,errors},null,2));
console.log(errors.slice(0,4));
if(results.some(r=>!r[1]))process.exitCode=1;
