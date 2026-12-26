import {chromium,devices} from 'playwright-core';
import fs from 'node:fs';
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const width of [375,1440]){
  const page=await browser.newPage({...devices[width===375?'Pixel 7':'Desktop Chrome'],viewport:{width,height:900},deviceScaleFactor:1});
  await page.goto('https://vanheusenindia.abfrl.in/cart',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('main .productCard');
  const items=new Map();
  for(let i=0;i<10;i++){
   await page.evaluate(index=>document.querySelector('main .swiper')?.swiper?.slideTo(index,0),i);
   await page.waitForTimeout(430);
   for(const item of await page.locator('main .productCard').evaluateAll(cards=>cards.map(card=>{
    const href=card.closest('a')?.href||card.querySelector('a')?.href;
    const text=key=>card.querySelector('.'+key)?.innerText;
    return {href,id:href?.match(/-(\d+)\.html/)?.[1],image:card.querySelector('img[src*="/product/"]')?.src,name:text('description'),category:text('title'),price:Number(text('price')?.replace(/[^0-9.]/g,'')),mrp:text('actual-price'),offer:text('discount'),color:card.querySelector('[class*=productColorText]')?.textContent,tag:card.querySelector('[class*=ProductCard_tag]')?.textContent};
   }))){
    if(item.image&&item.id&&item.name&&item.price&&/^https:\/\/[a-z0-9.]+\.abfrl\.in\//.test(item.href))items.set(item.id,item)
   }
  }
  console.log(width,items.size);
  if(items.size)fs.writeFileSync('public/data/cart-'+width+'.json',JSON.stringify([...items.values()]));
  await page.close()
 }
}finally{await browser.close()}
