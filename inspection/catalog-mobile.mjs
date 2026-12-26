import {chromium,devices} from 'playwright-core';
import fs from 'node:fs';
const browser=await chromium.launch({channel:'chrome',headless:true});
const root='https://vanheusenindia.abfrl.in';
const save=(name,v)=>fs.writeFileSync('inspection/catalog-'+name,Buffer.isBuffer(v)||typeof v==='string'?v:JSON.stringify(v,null,1));
async function inspect(id,route) {
 const page=await browser.newPage({...devices["Pixel 7"],viewport:{width:375,height:812},deviceScaleFactor:1});
 const client=await page.context().newCDPSession(page);
 let requests=[],pending=[],styleSheets={},events={};
 page.on('pageerror',e=>console.log(id,e.message.slice(0,150)));
 page.on('response',r=>{
   const url=r.url(),type=r.request().resourceType();
   requests.push([type,r.status(),url.split('?')[0]]);
   if(type==='document'&&url===root+route)pending.push(r.body().then(b=>save(id+'.html',b)).catch(()=>{}));
   if(type==='stylesheet')pending.push(r.text().then(b=>styleSheets[url]=b).catch(()=>{}));
   if(type==='xhr'||type==='fetch')pending.push(r.json().then(b=>{
    if(JSON.stringify(b).length>10000&&/abfrl/i.test(url)&&/product/i.test(JSON.stringify(b))){
      const n=JSON.stringify(b).length;
      console.log('JSON response shape',Object.keys(b),Object.keys(b.results||{}).slice(0,25)); console.log(url.split('?')[0],n,Object.keys(b).slice(0,16));
    }
   }).catch(()=>{}));
 });
 await page.goto(root+route,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForTimeout(6800);
 for(const width of [375]) {
   await page.setViewportSize({width,height:width===375?812:900});
   await page.waitForTimeout(width===1440?170:1250);
   console.log(id,width,await page.evaluate(()=>[document.title,document.body.offsetHeight,document.images.length,document.querySelector('main')?.innerText.slice(0,550)]));
   await page.screenshot({path:'inspection/catalog-'+id+'-'+width+'.png',timeout:10000}).catch(()=>{});
   const {css,html,report}=await page.evaluate(()=>{
     const report={};
     for(const el of document.querySelectorAll('main,main *')){
       const sel=el.tagName.toLowerCase()+'.'+[...el.classList].join('.');
       if(report[sel])continue;
       const s=getComputedStyle(el),r=el.getBoundingClientRect();if(!r.width&&!r.height)continue;
       const o={rect:[r.x,r.y,r.width,r.height]};
       for(const k of 'display position top zIndex width height maxWidth aspectRatio margin padding gap justifyContent alignItems flex gridTemplateColumns textAlign fontFamily fontSize fontWeight lineHeight letterSpacing color backgroundColor border borderRadius boxShadow objectFit transform transition animation'.split(' '))o[k]=s[k];
       report[sel]=o;
     }
     const css=[...document.styleSheets].flatMap(sheet=>{try{return [{url:sheet.href,css:[...sheet.cssRules].map(rule=>rule.cssText).join('\n')}]}catch{return []}});
     const el=(document.querySelector('main')||document.body).cloneNode(true);
     el.querySelectorAll('script,style,link,iframe,noscript').forEach(e=>e.remove());
     return {css,html:el.innerHTML,report};
   });
   save(id+'-'+width+'.html',html);save(id+'-'+width+'.json',report);
   if(width===1440||width===375)save(id+'-'+width+'-styles.json',css);
   if(width===1440){
    for(const target of ['window','document','document.querySelector("main")','document.querySelector("main button")','document.querySelector("main img")']){
     const obj=(await client.send('Runtime.evaluate',{expression:target})).result;
     if(obj.objectId)events[target]=(await client.send('DOMDebugger.getEventListeners',{objectId:obj.objectId,depth:1})).listeners.map(l=>[l.type,l.useCapture,l.passive]);
    }
    save(id+'-events.json',events);
   }
 }
 await Promise.allSettled(pending);
 save(id+'-requests.json',requests);save(id+'-styles.json',styleSheets);await page.close();
}
await Promise.allSettled([inspect('mformal','/c/men-formal-shirts'),inspect('mproduct','/p/men-charcoal-slim-fit-solid-full-sleeves-formal-shirt-40586334.html')]).then(v=>console.log(v));
await browser.close();

