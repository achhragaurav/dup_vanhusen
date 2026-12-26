import fs from 'node:fs';
import {chromium,devices} from 'playwright-core';
const browser=await chromium.launch({channel:'chrome'});
try{
for(const width of [375,1440]){
 const page=await browser.newPage({...devices[width===375?'Pixel 7':'Desktop Chrome'],viewport:{width,height:900}});
 for(const name of ['privacy-policy','terms-and-conditions','checkout']){
  await page.goto('https://vanheusenindia.abfrl.in/'+name,{waitUntil:'domcontentloaded'});
  await page.waitForTimeout(name==='checkout'?5500:1400);
  const result=await page.evaluate(()=>{
    const root=document.querySelector('main');
    if(!root)return {};
    const div=root.cloneNode(true);
    div.querySelectorAll('script,style,iframe,form,object,link,noscript').forEach(n=>n.remove());
    for(const node of div.querySelectorAll('*')){
     for(const attr of [...node.attributes]){
      if(attr.name.startsWith('on')||attr.value.startsWith('javascript:'))node.removeAttribute(attr.name)
     }
    }
    return {html:div.innerHTML,title:document.title,text:root.innerText.slice(0,92),src:root.querySelector('img')?.src};
  });
  console.log(width,name,page.url(),result.text,result.src);
  if(result.html&&name!=='checkout')fs.writeFileSync('inspection/paired/'+name+'-'+width+'.html',result.html)
 }
 await page.close()
}
}finally{await browser.close()}
