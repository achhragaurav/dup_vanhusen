import {chromium,devices} from 'playwright-core';
import fs from 'node:fs';
const promo=JSON.parse(fs.readFileSync('public/data/routes.json')).extra.find(p=>p.includes('Discount__fq'));
const browser=await chromium.launch({channel:'chrome'});
try{
for(const origin of ['https://vanheusenindia.abfrl.in','http://127.0.0.1:3000']){
 const p=await browser.newPage({...devices['Pixel 7'],viewport:{width:375,height:812},deviceScaleFactor:1});
 await p.goto(origin+promo,{waitUntil:'domcontentloaded'});
 const img=p.locator('main .productCard img[src*="/product/"]').first();
 await img.waitFor({timeout:9500});
 await img.evaluate(image=>image.decode());
 console.log(origin,await img.evaluate(node=>{
  const rows=[];
  for(let el=node;el&&!el.classList.contains('productCard');el=el.parentElement){
   const s=getComputedStyle(el),r=el.getBoundingClientRect();
   rows.push([el.tagName,r.x,r.y,r.width,r.height,s.objectFit,s.overflow,s.transform]);
  }
  return [node.naturalWidth,node.naturalHeight,rows];
 }));
 await p.close();
}
}finally{await browser.close()}
