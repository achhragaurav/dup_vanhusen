import {chromium, devices} from 'playwright-core';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const origin = 'https://vanheusenindia.abfrl.in';
const folder = 'inspection/support/';
const gallery = 'inspection/resources/';
fs.mkdirSync(folder,{recursive:true});
const save = (file, data) => fs.writeFileSync(folder+file, typeof data==='string'||Buffer.isBuffer(data)?data:JSON.stringify(data, null, 1));
const routes = {contact:'/contactus',faq:'/faq',shipping:'/shipping-policy',returns:'/returns-cancel-policy',membership:'/terms-and-conditions-for-membership-program',refer:'/terms-and-conditions/refer-earn',bulk:'/bulkorder',stores:'/storelocator',store:'/storelocator/details?id=21591&pin=400705',blog:'/blog',lookbook:'/lookbook',suits:'/sale/suit-store',handbags:'/sale/handbags',suitguide:'/sale/suit-style-guide'};
const width=Number(process.argv[2]||1440);
const browser=await chromium.launch({channel:'chrome',headless:true});
const ctx=await browser.newContext({...devices[width===375?'Pixel 7':'Desktop Chrome'],viewport:{width,height:width===375?812:900},deviceScaleFactor:1});
const extras={faqdetail:'/faqdetail?uid=How%20can%20I%20cancel%20my%20order?',grey:'/lookbook/view?uid=19023',executive:'/lookbook/view?uid=19024',business:'/lookbook/view?uid=19025',structured:'/lookbook/view?uid=19217'};
const jobs=Object.entries({...routes,...extras}).filter(([k])=>process.argv.length<4||process.argv.slice(3).includes(k));
const sheets={};
if(process.argv.includes('static')){
 for(const [name,url] of [['store',routes.store],['blog','/blog/step-up-your-game-the-warmest-socks-for-men-this-winter/']]){
  const res=await ctx.request.get(origin+url,{timeout:18000});
  const html=await res.text();
  console.log(name,res.status(),html.length,html.includes('Inorbit'),html.indexOf('Vashi'));
  if(name==='store'){
   const pos=html.indexOf('Vashi');
   if(pos>0)console.log(html.slice(pos-140,pos+140));
  }
 }
 await browser.close();process.exit(0);
}
if(process.argv.includes('missing')){
 const assets={};
 for(const url of JSON.parse(fs.readFileSync(folder+'missing.json'))){
  if(!/^https:\/\/(?:imagescdn\.(?:vanheusenindia\.com|abfrl\.in)|vanheusenindia\.abfrl\.in)\//.test(url))continue;
  const res=await ctx.request.get(url,{timeout:10000}).catch(()=>null);
  if(!res?.ok()){console.log('unavailable',url);continue;}
  const body=await res.body();
  const key=createHash('sha256').update(url).digest('hex').slice(0,16);
  fs.writeFileSync(gallery+key,body);
  assets[url]=[key,res.headers()['content-type'],body.length];
 }
 save('manual-assets.json',assets);await browser.close();process.exit(0);
}
if(process.argv.includes('directory')){
 const page=await ctx.newPage();
 const tasks=[];
 let n=0;
 page.on('response',r=>{
  if(!r.url().startsWith(origin+'/api/abfrl'))return;
  tasks.push(r.json().then(json=>{
   const body=JSON.stringify(json);
   if(/pincode|latitude|storeName|storename/i.test(body)&&body.length>600){console.log('data',n,body.length,body.slice(0,125));save('directory-'+n++ +'.json',json);}
  }).catch(()=>{}));
 });
 await page.goto(origin+routes.stores,{waitUntil:'domcontentloaded'});
 await page.waitForTimeout(2200);
 for(const city of ['Mumbai','Bengaluru','Delhi','Hyderabad','Pune','Chennai','Kolkata']){
  try{
   await page.keyboard.press('Escape');
   await page.locator('#addressInput').fill(city);
   await page.waitForTimeout(1300);
   await page.locator('[class*=StoreLocator_resultitem]').first().click({timeout:3000});
   await page.waitForTimeout(1900);
   console.log(city,(await page.locator('main').innerText()).slice(0,125));
   save('directory-'+city+'.html',await page.locator('main').innerHTML());
  }catch(e){console.log(e.message.slice(0,80));}
 }
 await Promise.allSettled(tasks);
 await browser.close();process.exit(0);
}
if(process.argv.includes('actions')){
 const promises=[];
 for(const name of ['suits','lookbook','stores','contact','faq','handbags']){
  const page=await ctx.newPage();
  const assets={};
  let idx=0;
  page.on('response',r=>{
   const url=r.url(),type=r.request().resourceType();
   if(r.status()===200&&['image','font'].includes(type)&&url.startsWith('https:')&&!/google|facebook/.test(url)){
    promises.push(r.body().then(body=>{
     const key=createHash('sha256').update(url).digest('hex').slice(0,16);
     fs.writeFileSync(gallery+key,body); assets[url]=[key,r.headers()['content-type'],body.length];
    }).catch(()=>{}));
   }
   if(!url.startsWith(origin+'/api/abfrl'))return;
   promises.push(r.json().then(b=>{
    const body=JSON.stringify(b);
    if(!/faq|a_section_name|a_link|storeName|store_name|lookbook|how can i cancel/i.test(body))return;
    console.log(name,idx,body.length,Object.keys(b),body.slice(0,80));
    save(name+'-public-'+idx++ +'.json',b);
   }).catch(()=>{}));
  });
  try{
   await page.goto(origin+routes[name],{waitUntil:'domcontentloaded',timeout:25000});
   await page.waitForTimeout(2100);
   await page.keyboard.press('Escape');
   const links=await page.evaluate(()=>{
    const found=[];
    for(const el of document.querySelectorAll('script')){
     if(!el.textContent.startsWith('self.__next_f.push('))continue;
     try{
      const data=JSON.parse(el.textContent.slice(19,-1))[1];
      if(!data||!data.includes('a_section_name'))continue;
      for(const m of data.matchAll(/"(a_section_name|a_link|targetLink|a_image|productIds|lookId|productId)":"([^"]+)"/g))found.push([m[1],m[2]]);
     }catch{}
    }return found;
   });save(name+'-links.json',links);
   if(name==='contact'){
    for(let i=0;i<4;i++){
     await page.locator('main [class*=QuestionAnswer_tabBtn]').nth(i).click({timeout:2000});
     await page.waitForTimeout(470);
     save('contact-tab'+i+'.html',await page.locator('main').innerHTML());
    }
   }
   if(name==='faq'||name==='lookbook'){
    await page.locator(name==='faq'?'main a[role=button]':'main [class*=LookbookGallery_imgcontent]').first().click({timeout:3500});
    await page.waitForTimeout(2200);
    console.log(name,page.url(),await page.locator('main').innerText({timeout:2500}).then(x=>x.slice(0,180)));
    save(name+'-detail.html',await page.locator('main').innerHTML());
    const styles=await page.evaluate(()=>[...document.styleSheets].flatMap(sheet=>{try{return [{url:sheet.href,css:[...sheet.cssRules].map(rule=>rule.cssText).join('\n')}]}catch{return []}}));
    save(name+'-detail-styles.json',styles);
    save(name+'-modal.html',await page.locator('[role=dialog]').first().innerHTML({timeout:600}).catch(()=>''));
   }
   if(name==='stores'){
    await page.locator('#addressInput').fill('Mumbai');
    await page.waitForTimeout(1700);
    console.log(name,await page.locator('main').innerText().then(x=>x.slice(0,240)));
    const first=page.locator('.pac-item').first();
    if(await first.isVisible())await first.click({timeout:2000});
    else{await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');}
    await page.waitForTimeout(2600);
    save('stores-search.html',await page.locator('main').innerHTML());
   }
  }catch(e){console.log(name,e.message.slice(0,180));}
  await Promise.allSettled(promises);
  save(name+'-extra-assets.json',assets);
  await page.close();
 }
 await browser.close();
 process.exit(0);
}
async function inspect([id,path]){
 const prefix=id+'-'+width;
 const page=await ctx.newPage(), client=await ctx.newCDPSession(page), pending=[],assets={},net=[],events={},errors=[];
 page.on('pageerror',e=>errors.push(e.message.slice(0,250)));
 page.on('response',r=>{
  const url=r.url(),type=r.request().resourceType();
  net.push([type,r.status(),url.split('?')[0]]);
  if(r.status()!==200||!['image','stylesheet','font'].includes(type)||!/^https:/.test(url))return;
  pending.push((async()=>{
   const body=await r.body();
   if(!body.length)return;
   const key=createHash('sha256').update(url).digest('hex').slice(0,16);
   fs.writeFileSync(gallery+key,body);
   assets[url]=[key,r.headers()['content-type'],body.length];
  })().catch(()=>{}));
 });
 try{
 const doc=await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForTimeout(2200);
 if(!page.url().startsWith(origin+'/')){console.log('External',id,page.url());save(prefix+'.json',{path,status:doc.status(),redirect:page.url().split('?')[0]});return;}
 await page.keyboard.press('Escape');
 for(let n=0;n<15;n++){
  const end=await page.evaluate(()=>{window.scrollBy(0,750);return scrollY+innerHeight>=document.documentElement.scrollHeight-1});
  if(end)break;
  await page.waitForTimeout(200);
 }
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
 await page.waitForTimeout(700);
 const report=await page.evaluate(()=>{
  const title=document.title;
  const main=document.querySelector('main')||document.body;
  const nodes={};
  for(const el of [main,...main.querySelectorAll('*')]){
   const selector=el.tagName.toLowerCase()+'.'+[...el.classList].join('.');
   if(nodes[selector])continue;
   const s=getComputedStyle(el),r=el.getBoundingClientRect();if(!r.width&&!r.height)continue;
   const row={rect:[r.x,r.y,r.width,r.height]};
   for(const k of 'display position top zIndex width height maxWidth aspectRatio margin padding gap justifyContent alignItems flex gridTemplateColumns textAlign fontFamily fontSize fontWeight lineHeight letterSpacing color backgroundColor border borderRadius boxShadow objectFit transform transition animation'.split(' '))row[k]=s[k];
   nodes[selector]=row;
  }
  const css=[...document.styleSheets].flatMap(sheet=>{try{return [{url:sheet.href,css:[...sheet.cssRules].map(rule=>rule.cssText).join('\n')}]}catch{return []}});
  const clone=main.cloneNode(true);clone.querySelectorAll('script,style,link,iframe,noscript').forEach(el=>el.remove());
  const html=clone.outerHTML;
  const nav=[...main.querySelectorAll('a[href]')].map(el=>[el.textContent.trim(),el.getAttribute('href')]);
  const widgets=[...main.querySelectorAll('.swiper')].map(el=>{
   const opts=el.swiper?.params||{};
   return {class:el.className,length:el.querySelectorAll('.swiper-slide').length,config:Object.fromEntries('speed slidesPerView slidesPerGroup spaceBetween effect loop autoplay breakpoints centeredSlides freeMode rewind direction autoHeight'.split(' ').map(k=>[k,opts[k]]))};
  });
  return {title,url:location.href,html,css,widgets,nodes,nav,intro:main.innerText.slice(0,250),images:main.querySelectorAll('img').length,scrollHeight:main.scrollHeight};
 });
 for(const target of ['window','document','document.querySelector("main")','document.querySelector("main button")','document.querySelector("main input")','document.querySelector("main a")']){
  const obj=(await client.send('Runtime.evaluate',{expression:target})).result;
  if(obj.objectId)events[target]=(await client.send('DOMDebugger.getEventListeners',{objectId:obj.objectId,depth:1})).listeners.map(l=>[l.type,l.useCapture,l.passive]);
 }
 const {html,css,...rest}=report;
 save(prefix+'.html',html);
 const styleKeys=css.map(({url,css})=>{const key=createHash('sha256').update(css).digest('hex').slice(0,16);sheets[key]={url,css};return key;});
 console.log(prefix,doc.status(),rest.title.slice(0,70),rest.scrollHeight,rest.images,rest.intro.slice(0,75),errors.slice(0,1));
 await page.screenshot({path:folder+prefix+'.png',timeout:10000}).catch(()=>{});
 await Promise.allSettled(pending);
 save(prefix+'.json',{path,status:doc.status(),events,assets,net,errors,styleKeys,...rest});
 }catch(e){console.log(id,e.message.slice(0,180));}
 finally{await page.close();}
}
while(jobs.length)await Promise.all(jobs.splice(0,2).map(inspect));
save('styles-'+width+'.json',{...(fs.existsSync(folder+'styles-'+width+'.json')?JSON.parse(fs.readFileSync(folder+'styles-'+width+'.json')):{}),...sheets});
await browser.close();
