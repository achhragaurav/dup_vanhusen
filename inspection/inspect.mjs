import {chromium,devices} from 'playwright-core';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const browser=await chromium.launch({channel:'chrome',headless:true});
const root='https://vanheusenindia.abfrl.in';
const id=u=>createHash('sha256').update(u).digest('hex').slice(0,16);
const folder='inspection/resources';
fs.mkdirSync(folder,{recursive:true});
const save=(name,data)=>fs.writeFileSync('inspection/'+name,typeof data==='string'?data:JSON.stringify(data,null,1));
async function inspect(width){
 const page=await browser.newPage({...devices[width===375?'Pixel 7':'Desktop Chrome'],viewport:{width,height:width===375?812:900},deviceScaleFactor:1});
 const client=await page.context().newCDPSession(page);
 const assets={},failures=[],requests=[],pending=[];
 page.on('requestfailed',r=>failures.push([r.url().split('?')[0],r.failure().errorText]));
 page.on('pageerror',e=>console.log(width,e.message.slice(0,120)));
 page.on('response',r=>{
  const url=r.url(),type=r.request().resourceType();
  requests.push([type,r.status(),url.split('?')[0]]);
  if(r.status()!==200||!['image','stylesheet','font'].includes(type)||!/^https:/.test(url))return;
  pending.push((async()=>{try{
   const body=await r.body();
   if(!body.length)return;
   fs.writeFileSync(folder+'/'+id(url),body);
   assets[url]=[id(url),r.headers()['content-type'],body.length];
  }catch{}})());
 });
 const doc=await page.goto(root,{waitUntil:'domcontentloaded',timeout:60000});
 if(!doc.ok())throw Error('Unavailable '+doc.status());
 save('source-'+width+'.html',await doc.text());
 await page.waitForSelector('.swiper-initialized',{timeout:18000}).catch(()=>{});
 await page.waitForTimeout(1000);
 console.log(width,await page.evaluate(()=>[document.title,document.body.offsetHeight,document.images.length,document.querySelectorAll('.swiper-initialized').length,document.body.innerText.slice(0,350)]));
 await page.screenshot({path:'inspection/initial-'+width+'.png',timeout:12000}).catch(()=>{});
 await page.locator('[class*="Login_closeBtn"]').first().click({timeout:5000}).catch(()=>{});
 await page.waitForTimeout(550);
 await page.screenshot({path:'inspection/clean-'+width+'.png',timeout:12000}).catch(()=>{});
 save('requests-'+width+'.json',requests);
 const listeners={};
 for(const target of ['window','document','document.body','document.querySelector("header")','document.querySelector(".swiper")','document.querySelector(".swiper-button-next")']){
  const obj=(await client.send('Runtime.evaluate',{expression:target})).result;
  if(obj.objectId)listeners[target]=(await client.send('DOMDebugger.getEventListeners',{objectId:obj.objectId,depth:1})).listeners.map(l=>[l.type,l.useCapture,l.passive]);
 }
 save('events-'+width+'.json',listeners);
 const inspectDOM=async(state)=>{
  const report=await page.evaluate(()=>{
   const report={};
   const selector='header,header *,main,main *,footer,footer *';
   const round=v=>Math.round(v*1000)/1000;
   for(const el of document.querySelectorAll(selector)){
    const key=el.tagName.toLowerCase()+'.'+[...el.classList].join('.');
    if(report[key])continue;
    const s=getComputedStyle(el),r=el.getBoundingClientRect();
    if(!r.width&&!r.height)continue;
    const styles={};
    for(const k of 'display position top zIndex width height maxWidth aspectRatio margin padding gap justifyContent alignItems flex gridTemplateColumns textAlign fontFamily fontSize fontWeight lineHeight letterSpacing color backgroundColor border borderRadius boxShadow objectFit transform transition animation'.split(' '))styles[k]=s[k];
    report[key]={rect:[r.x,r.y,r.width,r.height].map(round),...styles};
   }
   const swipers=[...document.querySelectorAll('.swiper')].map(el=>{
    const opts=el.swiper?.params||{};
    return {class:el.className,length:el.querySelectorAll('.swiper-slide').length,config:Object.fromEntries('speed slidesPerView slidesPerGroup spaceBetween effect loop autoplay breakpoints centeredSlides freeMode rewind direction autoHeight'.split(' ').map(k=>[k,opts[k]]))};
   });
   const css=[...document.styleSheets].map(sheet=>{
    try{return {url:sheet.href,css:[...sheet.cssRules].map(rule=>rule.cssText).join('\n')}}catch{return {url:sheet.href}}
   });
   const clone=document.body.cloneNode(true);
   clone.querySelectorAll('script,style,link,iframe,noscript').forEach(e=>e.remove());
   return {report,css,swipers,html:clone.innerHTML,bodyClass:document.body.className,htmlClass:document.documentElement.className};
  });
  const {html,css,...data}=report;
  save(state+'-'+width+'.html',html);
  save(state+'-'+width+'.json',data);
  save('styles-'+width+'.json',css);
 };
 await inspectDOM('first');
 for(let n=0;n<38;n++){
  if(n%5===1)await page.keyboard.press('Escape');
  const end=await page.evaluate(()=>{window.scrollBy(0,620);return scrollY+innerHeight>=document.documentElement.scrollHeight-1});
  await page.waitForTimeout(480);
  if(end)break;
 }
 await page.evaluate(()=>{ for(const im of document.images)im.loading='eager'; });
 await page.waitForTimeout(2400);
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
 await page.waitForTimeout(850);
 await inspectDOM('clean');
 await page.evaluate(async()=>{
  for (const s of document.querySelectorAll('.swiper')){s.swiper?.autoplay?.stop();s.swiper?.slideToLoop(0,0,false)}
  await Promise.all(document.getAnimations().filter(a=>a.effect?.getComputedTiming().iterations===Infinity).map(a=>{a.pause();a.currentTime=4000}));
 });
 await page.waitForTimeout(600);
 await page.screenshot({path:'inspection/full-'+width+'.png',fullPage:true,timeout:18000}).catch(()=>{});
 await Promise.allSettled(pending);
 save('additional-'+width+'.json',assets);
 save('requests-'+width+'.json',requests);
 save('failures-'+width+'.json',failures);
 console.log(width,'finished',Object.keys(assets).length,failures.slice(0,3),await page.evaluate(()=>[document.images.length,document.body.scrollHeight]));
 await page.close();
}
for(const pair of [[1440,375],[1024,768]])await Promise.all(pair.map(w=>inspect(w).catch(e=>console.log(w,e))));
await browser.close();
