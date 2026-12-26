import {chromium,devices} from 'playwright-core';
import fs from 'node:fs';
import {compactList} from '../src/catalog-model.mjs';

const path='/c/allproducts?page=1&orderby=popular&orderway=asc&fp[]=Category__fq%3ABras%7CCategory__fq%3ABriefs%7CCategory__fq%3ACamisoles%7CCategory__fq%3ABoxers%7CDiscount__fq%3A30-40';
const live='https://vanheusenindia.abfrl.in';
const local=process.env.BASE_URL||'http://127.0.0.1:3000';
const dir='inspection/allproducts/';
fs.mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
async function check(origin,width){
 const ref=origin===live, name=(ref?'source':process.argv[2]||'before')+'-'+width;
 const page=await browser.newPage({...devices[width===375?'Pixel 7':'Desktop Chrome'],viewport:{width,height:width===375?812:900},deviceScaleFactor:1});
 const errors=[],data=[];
 await page.addInitScript(()=>sessionStorage.setItem('vh.login.closed','1'));
 page.on('pageerror',e=>errors.push(e.message.slice(0,70)));
 page.on('response',async res=>{
  const type=res.request().resourceType();
  if(!['xhr','fetch'].includes(type))return;
  if(!res.url().startsWith(origin+'/api/'))return;
  try{
   const d=await res.json();
   if(ref&&d.results?.products?.hits&&d.results.aggregations){
     const results=d.results;
     data.push({total:results.products.total,hits:results.products.hits.length});
     if(width===1440)fs.writeFileSync(dir+'products.json',JSON.stringify({products:results.products,aggregations:results.aggregations}));
   }else if(!ref&&res.url().includes('catalog/list')){
     data.push({total:d.total,items:d.items?.length,local:d.local,ids:d.items?.slice(0,4).map(p=>[p.id,p.category,p.discount]),url:res.url()});
   }
  }catch{}
 });
 try{
  const doc=await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:45000});
  if(ref&&width===1440&&doc.ok())fs.writeFileSync(dir+'source.html',await doc.text());
  await page.waitForSelector('[class*=ProductCard_productCardWrapper],.cat-no-results,.empty-list',{timeout:16000}).catch(()=>{});
  await page.waitForTimeout(1250);
  await page.locator('[class*=Login_closeBtn]').first().click({timeout:600}).catch(()=>{});
  await page.waitForTimeout(450);
  const output=await page.evaluate(()=>{
    const main=document.querySelector('main');
    const cards=[...document.querySelectorAll('[class*=ProductCard_productCardWrapper]')];
    const details={}
    for(const key of ['DeliveryNudge_nudge','DeliveryNudge_message','Mobile_Filter_fixed-footer','ProductCard_imageContainer','Desktop_Filter_applied_filters_wrapper']){
      const node=main?.querySelector('[class*="'+key+'"]')
      if(!node)continue
      const props=['position','top','left','height','width','padding','border','borderRadius','boxShadow','font','lineHeight','backgroundColor','transform','zIndex','animation','transition']
      const style=pseudo=>Object.fromEntries(props.map(k=>[k,getComputedStyle(node,pseudo)[k]]))
      details[key]={rect:node.getBoundingClientRect().toJSON(),style:style(),before:key==='DeliveryNudge_nudge'?style('::before'):undefined}
    }
    return {details,title:document.title,url:location.href,text:main?.innerText.slice(0,680),cards:cards.map(el=>({
      href:el.querySelector('a[href*="/p/"]')?.getAttribute('href'),title:el.querySelector('.description')?.textContent,price:el.querySelector('.price')?.textContent,discount:el.querySelector('.discount')?.textContent,
      image:el.querySelector('img[src*="/product/"],.cat-image img')?.src,rect:el.getBoundingClientRect().toJSON()})),html:main?.innerHTML}
  });
  fs.writeFileSync(dir+name+'.json',JSON.stringify({...output,data,errors},null,2));
  console.log(name,doc.status(),output.cards.length,output.cards[0]?.rect.y,data[0]?.total,errors.slice(0,1));
  await page.screenshot({path:dir+name+'.png'});
 }catch(e){console.log(name,e.message)}
 await page.close();
}
const origins=process.argv[2]==='after'?[local]:[live,local];
for(const width of [1440,1024,768,375])await Promise.all(origins.map(o=>check(o,width)));
await browser.close();
if(fs.existsSync(dir+'products.json')){
 const list=compactList(JSON.parse(fs.readFileSync(dir+'products.json')),fs.readFileSync(dir+'source.html'));
 console.log('products',list.total,list.items.length,list.facets.Category?.slice(0,7),list.facets.Discount,list.items.slice(0,4).map(p=>[p.id,p.name,p.category,p.discount]));
}
