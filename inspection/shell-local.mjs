import fs from 'node:fs'
import { load } from 'cheerio'
import { chromium } from 'playwright-core'
const read = n=>fs.readFileSync(n,'utf8')
const json = n=>JSON.parse(read(n))
const browser=await chromium.launch({channel:'chrome'})
const assets=json('public/data/assets.json')
const local = html=>html.replace(/https:\/\/[^"'<) ]+/g,u=>assets[u.replaceAll('&amp;','&')]||u)
async function test(width){
 const page=await browser.newPage({viewport:{width,height:850}})
 const errors = []
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 const variant=width===375?'mobile':'desktop'
 const {header,footer,login}=json('src/generated/shell-'+variant+'.json')
 const markup='<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/'+variant+'.css"><link rel="stylesheet" href="/shell.css"></head><body><header class="'+header.className+'">'+header.markup+'</header><main style="height:1440px"></main><footer class="'+footer.className+'">'+footer.markup+'</footer><template id="login">'+login+'</template><script type="module">import {mountShell} from "/shell.js";for(const n of document.querySelectorAll("vh-p,vh-a")){const newNode=document.createElement(n.tagName.slice(3).toLowerCase());for (const attr of n.attributes)newNode.setAttribute(attr.name,attr.value);newNode.append(...n.childNodes);n.replaceWith(newNode)}mountShell()</script></body></html>'
 await page.route('**/*',route=>{
   const url=new URL(route.request().url())
   const path=url.pathname
   if(url.hostname!=='localhost'){ console.log(url.href);return route.abort()}
   if(path==='/')return route.fulfill({contentType:'text/html',body:markup})
   if(path==='/store.js'&&!fs.existsSync('public/store.js'))return route.fulfill({contentType:'application/javascript',body:'export const getBag=()=>[],getWishes=()=>[],toast=message=>window.message=message;'})
   if (fs.existsSync('public'+path))return route.fulfill({path:'public'+path})
   return route.fulfill({status:404})
 })
 page.setDefaultTimeout(3000)
 const snap=async name=>{
  await page.waitForTimeout(400)
  await page.screenshot({path:'inspection/shell-local-'+width+'-'+name+'.png'})
 }
 const close=async()=>{await page.keyboard.press('Escape'); await page.waitForTimeout(260)}
 try{
  await page.goto('http://localhost/')
  await page.waitForTimeout(2100)
  await snap('login')
  await page.locator('.shell-dialog .Login_closeBtn__x0ntr').first().click()
  await page.waitForTimeout(280)
  if(width===375){
   await page.locator('.MobileMenu_hamburger__5vHtg').click()
   await snap('menu')
   await page.locator('.MobileMenu_haschildren__JSTNr').nth(1).click()
   await snap('menu-men')
   await page.locator('.MobileMenu_sub-menus2__Zkbx1 li').first().click()
   await snap('menu-shirts')
   await close()
   await page.locator('.Header_search_icon_VH__cm6dK').first().click()
  }else{
   await page.locator('.Header_moreBtnContainer__pB31y').click()
   await snap('brands')
   await close()
   await page.locator('header input').click()
  }
  await snap('search')
  await page.locator('header input').fill('shirts')
  await snap('suggestions')
  await close()
  await page.locator(width===375?'.DeliveryStrip_deliveryStripContainer__Ay_cG':'.ExpressDelivery_addDeliveryLocation__lxq1_').first().click()
  await snap('location')
  await page.locator('#addressInput').fill('000000')
  await page.locator('.FindLocation_apply_button__4m98X').click()
  if(!await page.locator('.shell-message').isVisible())throw Error('invalid address accepted')
  await page.locator('#addressInput').fill('110001')
  await page.locator('.FindLocation_apply_button__4m98X').click()
  await page.waitForTimeout(240)
  if(width===375) {
   await page.locator('footer .MuiAccordionSummary-root').first().click()
   await snap('accordion')
  }
 }catch(e){errors.push(e.message.slice(0,500))}finally{ console.log(width,errors);await page.close()}
}
await Promise.all([test(375),test(1440)])
await browser.close()
