import {chromium,devices} from 'playwright-core';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const local=process.env.BASE_URL||'http://127.0.0.1:3000';
const snapshots=JSON.parse(fs.readFileSync('inspection/allproducts/current.json'));
const promo=Object.keys(snapshots).find(p=>p.startsWith('/c/allproducts?')&&p.includes('Discount__fq'));
const total=snapshots[promo].total;
const browser=await chromium.launch({channel:'chrome'});
const errors=[];
try{
 const page=await browser.newPage({...devices['Desktop Chrome'],viewport:{width:1440,height:900}});
 await page.addInitScript(()=>sessionStorage.setItem('vh.login.closed','1'));
 page.on('pageerror',e=>errors.push(e.message.slice(0,120)));
 page.on('response',res=>{if(res.status()>=400&&res.url().startsWith(local))errors.push([res.status(),res.url().slice(0,100)])});
 const cards=page.locator('.cat-image');
 const count=page.locator('main [data-count]');
 const waitForCount=n=>page.waitForFunction(n=>document.querySelector('main [data-count]')?.textContent.startsWith(String(n)),n,{timeout:15000});
 await page.goto(local+'/',{waitUntil:'domcontentloaded'});
 const link=page.locator('a[href*="/c/allproducts?"][href*="Discount__fq"]').first();
 await link.waitFor({state:'attached'});
 assert.equal(await link.getAttribute('href'),promo);
 await link.evaluate(a=>{a.removeAttribute('target');a.click()});
 await waitForCount(total);
 assert.equal(new URL(page.url()).pathname,'/c/allproducts');
 console.log('Homepage promotion',await count.innerText());
 const expected=[];
 const more=page.locator('[class*=SubCategory_ctaButton] button');
 for(let i=1;i<=Math.ceil(total/32);i++){
   const data=snapshots[promo.replace('page=1','page='+i)];
   expected.push(...data.items);
   if(i>1)await more.click();
   await cards.nth(expected.length-1).waitFor({state:'attached',timeout:24000});
   const rendered=await cards.evaluateAll(els=>els.map(el=>[el.getAttribute('href'),el.querySelector('img').alt,el.closest('.productCard').querySelector('.price').textContent.trim()]));
   assert.deepEqual(rendered,expected.map(p=>[p.href+'?source=plp',p.name,'₹ '+p.price]));
   console.log('Page',i,'matched',rendered.length,'products');
 }
 assert.ok(await more.isHidden());
 assert.equal(await cards.count(),total);
 const failed=await cards.evaluateAll(async els=>{
   let failures=[];
   for(let i=0;i<els.length;i+=10){
     await Promise.all(els.slice(i,i+10).map(async el=>{
       const image=el.querySelector('img');
       image.loading='eager';
       try{await image.decode()}catch{failures.push(image.src)}
     }));
   }
   return failures;
 });
 console.log('Failed grid images',failed.length,failed.slice(0,2));
 await page.getByRole('button',{name:'Remove 31-40%'}).click();
 await waitForCount(snapshots[promo.split('%7CDiscount')[0]].total);
 assert.equal(await cards.count(),32);
 assert.equal(new URL(page.url()).searchParams.get('page'),'1');
 await page.getByRole('button',{name:'Clear All'}).click();
 await waitForCount(snapshots['/c/allproducts'].total);
 assert.ok(!page.url().includes('fp'));
 console.log('Discount removed and filters cleared');
 await page.goto(local+promo.replace('fp[]','fp%5B%5D'),{waitUntil:'domcontentloaded'});
 await waitForCount(total);
 await page.getByRole('button',{name:'Remove Bras'}).click();
 await page.waitForFunction(()=>document.querySelector('[class*=SubCategory_productGrid]')?.getAttribute('aria-busy')!=='true');
 console.log('After removing Bras',await count.innerText(),await cards.count());
 assert.ok(await cards.count()>0);
 assert.ok(!(await page.locator('.productCard .title').allTextContents()).includes('Bras'));
 assert.ok(page.url().includes('fp[]=')&&!page.url().includes('Bras'));
 console.log('Local runtime errors',errors.slice(0,5));
 assert.deepEqual(errors,[]);
 assert.equal(failed.length,0);
}finally{await browser.close()}

