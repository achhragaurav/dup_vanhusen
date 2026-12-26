import { chromium, devices } from 'playwright-core'
import fs from 'node:fs'
const browser = await chromium.launch({channel:'chrome'})
const page = await browser.newPage({...devices['Desktop Chrome'], viewport:{width:1440,height:900}})
const records = []
const visits = []
const pickLinks = data => {
 if (!data || typeof data!=='object') return
 const keys = Object.keys(data)
 const urls = keys.filter(key=>typeof data[key]==='string' && /^(https:\/\/[^/]+\.abfrl\.in\/|\/(?:c|shop|sale)\/)/.test(data[key]) && !/\.(png|jpg|svg|webp|css|js)/.test(data[key]))
 if (urls.length) {
 const label = keys.find(key=> /^(?:name|title|label|keyword|ctaText|displayName|displayText|brandName|searchText|text|occasionName|searchTerm|query|term|searchString|categoryName)$/i.test(key)&&typeof data[key]==='string')
 if(label) records.push([data[label].slice(0,100),data[urls[0]].slice(0,160)])
 else if(keys.some(k=>/^(?:festive|sale|bag shop|midnight venom|mens formal|womens formal|wedding)$/i.test(data[k])))console.log(keys)
 }
 for (const item of Object.values(data))pickLinks(item)
}
page.on('response',response=>{
 if(response.url().endsWith('/api/abfrl')&&response.ok()) visits.push(response.json().then(pickLinks).catch(()=>{}))
})
try{
 await page.goto('https://vanheusenindia.abfrl.in/',{waitUntil:'domcontentloaded'})
 await page.locator('[class*=Login_closeBtn]').first().click({timeout:7300}).catch(()=>{})
 await page.locator('header input').first().click({timeout:6300})
 await page.waitForTimeout(2000)
 await Promise.allSettled(visits)
 const list=Object.fromEntries(records.filter(([name])=>/sale|bag shop|festive|christmas|party wear|wedding|suits collection|innerwear|signature formal|midnight venom|formal|handbags|denim|womens jeans|allen solly|peter england|louis philippe|american eagle|simon carter|reebok|van heusen/i.test(name)))
 console.log(list)
 fs.writeFileSync('inspection/shell-links.json', JSON.stringify(list,null,2))
}finally{await browser.close()}
