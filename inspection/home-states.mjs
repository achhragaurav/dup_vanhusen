import fs from 'node:fs';
import {chromium,devices} from 'playwright-core';
import {createHash} from 'node:crypto';
const browser=await chromium.launch({channel:'chrome'});
const assets={};
async function capture(width){
 const page=await browser.newPage({...devices[width===375?'Pixel 7':'Desktop Chrome'],viewport:{width,height:900},deviceScaleFactor:1});
 page.on('response',async r=>{
   if(!['image','font'].includes(r.request().resourceType())||r.status()!==200||!r.url().startsWith('https://'))return;
   const hash=createHash('sha256').update(r.url()).digest('hex').slice(0,16);
   try{const b=await r.body();fs.writeFileSync('inspection/resources/'+hash,b);assets[r.url()]=[hash,r.headers()['content-type'],b.length]}catch{}
 });
 const save=(name,v)=>fs.writeFileSync('inspection/state-'+width+'-'+name,typeof v==='string'?v:JSON.stringify(v));
 await page.goto('https://vanheusenindia.abfrl.in/',{waitUntil:'domcontentloaded'});
 page.setDefaultTimeout(6000);
 await page.locator('[class*=Login_closeBtn]').first().click().catch(()=>{});
 for(let i=0;i<24;i++){
   await page.evaluate(()=>window.scrollBy(0,500));
   await page.waitForTimeout(360);
   if(await page.locator('.homepage-container [class*=AppDownload_title]').count())break;
 }
 await page.waitForTimeout(1100);
 const btn=page.locator('[class*=ProductCategories_buttonContainer] button').filter({hasText:'Women'}).first();
 await btn.scrollIntoViewIfNeeded();
 await page.waitForTimeout(800);
 await btn.click();
 await page.waitForTimeout(1600);
 if(await page.locator('[class*=ProductCategories_active]').first().innerText()!=='Women')await btn.click();
 await page.waitForTimeout(2200);
 await page.evaluate(()=>{for(const i of document.images)i.loading='eager'});
 await page.waitForTimeout(650);
 save('women.html',await page.locator('.homepage-container > div').nth(5).innerHTML());
 await page.screenshot({path:'inspection/women-'+width+'.png'});
 const first=page.locator('[class*=ProductCard_productCardWrapper]').first();
 await first.hover().catch(()=>{});
 await page.waitForTimeout(1050);
 save('hover.html',await first.innerHTML());
 const looks=page.locator('[class*=ShopLook_hoverbtn]');
 await looks.first().click().catch(()=>{});
 await page.waitForTimeout(1500);
 save('look.html',await page.locator('body').evaluate(el=>{
  const c=el.cloneNode(true);c.querySelectorAll('script,link,style,iframe,header,footer').forEach(x=>x.remove());return c.innerHTML;
 }));
 console.log(width,page.url(),(await page.locator('body').innerText()).slice(-570));
 await page.screenshot({path:'inspection/look-'+width+'.png'});
 save('styles.json',await page.evaluate(()=>[...document.styleSheets].map(sheet=>{try{return {url:sheet.href,css:[...sheet.cssRules].map(rule=>rule.cssText).join('\n')}}catch{return {}}})));
 await page.close();
}
Object.assign(assets,JSON.parse(fs.readFileSync('inspection/state-assets.json')));
await capture(1440).catch(e=>console.log(e.message));
fs.writeFileSync('inspection/state-assets.json',JSON.stringify(assets));
await browser.close();
