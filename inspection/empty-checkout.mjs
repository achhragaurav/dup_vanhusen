import fs from 'node:fs';
import {chromium,devices} from 'playwright-core';
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const width of [375,1440]){
  const page=await browser.newPage({...devices[width===375?'Pixel 7':'Desktop Chrome'],viewport:{width,height:900},deviceScaleFactor:1});
  await page.goto('https://vanheusenindia.abfrl.in/checkout',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('[class*=Checkout_ui_container]');
  await page.waitForTimeout(1400);
  const result=await page.evaluate(()=>{
   const main=document.querySelector('main');
   const root=main.querySelector('[class*=Checkout_ui_container]').parentElement;
   const classes=new Set([...root.querySelectorAll('[class]')].flatMap(n=>[...n.classList]));
   const css=[];
   function filter(rules){
    let text='';
    for(const rule of rules){
     if(rule.media&&rule.cssRules){const inner=filter(rule.cssRules);if(inner)text+='@media '+rule.conditionText+'{'+inner+'}';continue}
     if(!rule.selectorText){if(rule.name&&rule.name.startsWith('animation-'))text+=rule.cssText;continue}
     const selectors=rule.selectorText.split(',').filter(s=>[...s.matchAll(/\.([\w-]+)/g)].some(m=>classes.has(m[1])&&/^(Checkout_|Address_|OrderSummary_|mui-|Payment_|PriceDetails_)/.test(m[1])));
     if(selectors.length&&!/url\(/i.test(rule.style.cssText))text+=selectors.join(',')+'{'+rule.style.cssText+'}\n'
    }
    return text;
   }
   for(const sheet of document.styleSheets)try{css.push(filter(sheet.cssRules))}catch{}
   const el=root.cloneNode(true);
   el.querySelectorAll('script,iframe,style,link,object,form,noscript,input').forEach(x=>x.remove());
   for(const n of el.querySelectorAll('*')){
    for(const attr of [...n.attributes])if(/^on|^href|^action|^srcset|^id/i.test(attr.name)||/^javascript:/i.test(attr.value))n.removeAttribute(attr.name);
    if(n.tagName==='IMG'&&!n.src.startsWith('https://imagescdn.'))n.remove();
    if(n.matches('button,[role=button]')||/^(shopping bag|view details|place order|proceed to pay)$/i.test(n.textContent.trim()))n.dataset.checkout=n.textContent.trim().toLowerCase();
   }
   return {markup:el.innerHTML,css:css.join('')};
  });
  console.log(width,result.markup.length,result.css.length,result.markup.match(/data-checkout="[^"]*"/g));
  fs.writeFileSync('public/data/pages/checkout-'+width+'.css',result.css);
  fs.writeFileSync('src/generated/checkout-'+width+'.json',JSON.stringify({markup:result.markup}));
  await page.close()
 }
}finally{await browser.close()}
