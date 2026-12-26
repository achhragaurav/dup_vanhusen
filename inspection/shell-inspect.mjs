import fs from 'node:fs';import {createHash} from 'node:crypto';
import {chromium,devices} from 'playwright-core';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
const home='https://vanheusenindia.abfrl.in/';
const output=(f,content)=>fs.writeFileSync('inspection/shell-'+f,content)
async function inspect(width,mobile){
 const context=await browser.newContext({...devices[mobile?'Pixel 7':'Desktop Chrome'],viewport:{width,height:850},deviceScaleFactor:1})
 const page=await context.newPage()
 page.setDefaultTimeout(3200)
 const errors=[];

 page.on('pageerror',e=>errors.push(e.message.slice(0,120)))
 const assets={},resources=[]
 const stylesheet=new Map()
 page.on('response',r=>{
 const url=r.url()
 if(r.ok()&&['image','stylesheet','font'].includes(r.request().resourceType())&&url.startsWith('https://')){
  resources.push((async()=>{try{
  const b=await r.body(),id=createHash('sha256').update(url).digest('hex').slice(0,16)
  if(b.length>0){fs.writeFileSync('inspection/resources/'+id,b);assets[url]=[id,r.headers()['content-type'],b.length]}
  }catch{}})())
 }
 })
 page.on('response',async r=>{
 if(r.request().resourceType()==='stylesheet'&&r.ok()&&r.url().startsWith(home)) {
     try{stylesheet.set(r.url(),await r.text())}catch{}
 }
 })
 const dump=async(name,delay=560)=>{
  await page.waitForTimeout(delay)
  const tag=width+'-'+name
  await page.screenshot({path:'inspection/shell-'+tag+'.png',timeout:9000})
  const result=await page.evaluate(()=>{
     const simplify=n=> {
       const r=n.getBoundingClientRect(),cs=getComputedStyle(n)
       return [n.className,n.textContent?.trim().slice(0,32),[r.x,r.y,r.width,r.height],cs.position,cs.zIndex,cs.font,cs.color,cs.backgroundColor,cs.transition,cs.display,cs.padding,cs.margin].join('|')
     }
     const els=Array.from(document.querySelectorAll('header,header *,footer,footer *,body > div:not(.homepage-container),[role=dialog] *')).filter(el=>el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0)
     return {
        html:Array.from(document.body.children).filter(n=>!['SCRIPT','STYLE','MAIN','NOSCRIPT','IFRAME'].includes(n.tagName)).map(n=>n.outerHTML).join('\n'),
        metrics:els.map(simplify).join('\n'),
        css:Array.from(document.querySelectorAll('style')).map(n=>{try{return Array.from(n.sheet.cssRules,r=>r.cssText).join('\n')}catch{return ''}}).join('\n'),
     }
  })
  for (const [k,v] of Object.entries(result))output(tag+'.'+k,v)
  console.log(tag,result.html.length,stylesheet.size)
 }
 const go=async()=>{
   await page.goto(home,{waitUntil:'domcontentloaded',timeout:55000})
   await page.waitForTimeout(3500)
 }
 const click=async(sel,name)=>{
  try{await page.locator(sel).first().click();await dump(name,1300);return true}catch(e){console.log(name,e.message.slice(0,120));return false}
 }
 try{
  await go()
  if(!await page.locator('header').count())throw Error('Header missing'); await dump('base')
  await page.locator('[class*=Login_closeBtn] img').first().click().catch(()=>{})
  await dump('closed')
  await page.evaluate(()=>window.scrollBy(0,700))
  await dump('scrolled')
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight))
  await dump('footer')
  await page.evaluate(()=>window.scrollTo(0,0))
  await page.waitForTimeout(850)
  if(!mobile) {
    await page.locator('a[title=MEN]').first().hover()
    await dump('men')
    await page.mouse.move(130,40)
    await page.waitForTimeout(450)
    if(await click('[class*=Header_moreBtnContainer]','brands')){
      await page.keyboard.press('Escape')
      if (await page.locator('[class*=Logo_topLogo_item_link]:visible').count())await page.locator('[class*=Header_moreBtnContainer]').first().click()
      if(page.url()!==home)await go()
    }
    if(await click('[class*=ExpressDelivery_addDeliveryLocation]','location')){
      await page.keyboard.press('Escape')
      await page.waitForTimeout(600)
    }
    if(!await click('header input:visible','search')){await go();await click('header input:visible','search')}
    await page.locator('header input:visible').first().fill('shirts').catch(()=>{})
    await dump('suggestions',1500)
  }else{
    if(await click('header [class*=MobileMenu_hamburger]','menu')){
      await click('.MuiDrawer-root [class*=MobileMenu_haschildren]:text-is(\"MEN\")','menu-men')
      await click('.MuiDrawer-root :text-is(\"Shirts\")','menu-shirts')
      await page.keyboard.press('Escape')
      await page.waitForTimeout(570)
    }
    if (await click('header [class*=Header_search_icon]','search')){
      await page.locator('header input:visible').first().fill('shirts').catch(()=>{})
      await dump('suggestions',1500)
      await page.keyboard.press('Escape')
    }
    await page.locator('header [class*=Header_closebtn]').first().click().catch(()=>{}); await page.evaluate(()=>window.scrollTo(0,0)); await page.waitForTimeout(550); await click('[class*=DeliveryStrip_deliveryStrip]','location')
  }
 }catch(e){errors.push(e.message.slice(0,500))}finally{
   await Promise.allSettled(resources); if(stylesheet.size){output(width+'-stylesheets.json',JSON.stringify(Object.fromEntries(stylesheet)));output(width+'-assets.json',JSON.stringify(assets,null,1))}
   console.log(width,errors)
   await context.close()
 }
}
await Promise.all([inspect(1440,false),inspect(375,true)])
await browser.close()


