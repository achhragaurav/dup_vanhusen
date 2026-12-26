import { chromium,devices } from 'playwright-core';
import fs from 'node:fs';
const browser=await chromium.launch({channel:'chrome'});
const site='https://vanheusenindia.abfrl.in';
try{
for(const width of [375,1440]){
const context=await browser.newContext({...devices[width===375?'Pixel 7':'Desktop Chrome'],viewport:{width,height:width===375?812:900},deviceScaleFactor:1});
for(const path of ['/c/search?search_query=shirt','/c/men-jeans','/wishlist','/cart']){
 const page=await context.newPage();
 await page.goto(site+path,{waitUntil:'domcontentloaded'});
 await page.waitForTimeout(2900);
 const data=await page.evaluate(()=>{
 const main=document.querySelector('main');
 return {url:location.href,txt:main?.innerText.slice(0,300),markup:main?.innerHTML.slice(0,22000),assets:[...document.querySelectorAll('main img')].filter(i=>i.width>230).slice(0,3).map(i=>[i.src,i.width,i.height]),
 styles:[...document.querySelectorAll('main [class*=Account_],main button,main [class*=Banner],main [class*=banner]')].slice(0,7).map(n=>{let s=getComputedStyle(n);return [n.classList[0],s.font,s.padding,s.margin,s.color,s.backgroundColor,s.borderRadius,n.getBoundingClientRect()]})}
 });
 console.log(width,path,data.url,data.assets?.[0]);
 fs.writeFileSync('inspection/paired/'+width+path.split('?')[0].replaceAll('/','-')+'.json',JSON.stringify(data));
 await page.close();
}
}
}finally{await browser.close()}
