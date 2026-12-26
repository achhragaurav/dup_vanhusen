import {chromium,devices} from 'playwright-core';
import fs from 'node:fs';
import pixelmatch from 'pixelmatch';
import {PNG} from 'pngjs';
const read=p=>JSON.parse(fs.readFileSync(p));
const dir='inspection/paired/';
fs.mkdirSync(dir,{recursive:true});
const base=process.env.BASE_URL||'http://127.0.0.1:3000';
const live='https://vanheusenindia.abfrl.in';
const paths=['/',read('public/data/routes.json').extra.find(p=>p.includes('Discount__fq')),...read('inspection/verification/routes.json').filter(r=>r.width===375).map(r=>r.path),'/cart','/checkout','/privacy-policy','/bulkorder'];
const browser=await chromium.launch({channel:'chrome'});
paths.push(...Object.entries(read('public/data/products.json')).filter(([,images])=>!images.length).map(([href])=>href));
const width=+(process.argv[2]||375),height=width===375?812:900;
const context=await browser.newContext({...devices[width<641?'Pixel 7':'Desktop Chrome'],viewport:{width,height},deviceScaleFactor:1});
const file=dir+width+'.json', report=fs.existsSync(file)?read(file):{};
async function capture(origin,path,stem){
 const page=await context.newPage(),errors=[];
 try{
  page.on('pageerror',e=>errors.push(e.message.slice(0,80)));
  await page.addInitScript(()=>sessionStorage.setItem('vh.login.closed','1'));
  const response=await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:30000});
  if(path.startsWith('/c/search?'))await page.waitForURL('**/c/allproducts?*',{timeout:14000}).catch(()=>{});
  const selector=path.startsWith('/c/')?'main .productCard,main .empty-list':'main > *';
  await page.waitForSelector(selector,{timeout:20000,state:'attached'}).catch(()=>{});
  if(path==='/cart')await page.waitForFunction(()=>document.querySelector('main img[src*="/product/"]')?.naturalWidth>0,null,{timeout:7000}).catch(()=>{});
  const home=path==='/'||path==='/bulkorder';
  await page.waitForTimeout(home?2800:1250);
  if(home)await page.locator('[class*=Login_closeBtn]').first().click({timeout:950}).catch(()=>{});
  await page.evaluate(()=>{
   document.querySelector('[class*=Login_closeBtn]')?.click();
   document.querySelectorAll('.swiper').forEach(el=>el.swiper?.autoplay?.stop());
   const hero=document.querySelector('.homepage-container .swiper')?.swiper;
   if(hero)hero.slideToLoop(0,0,false);
   for(const a of document.getAnimations())if(a.effect?.getComputedTiming().iterations===Infinity){a.pause();a.currentTime=4000}
  });
  await page.waitForTimeout(500);
  await page.evaluate(()=>document.fonts.ready);
  const data=await page.evaluate(()=>{
   const main=document.querySelector('main');
   const elements=[...document.querySelectorAll('main *,header,footer')].filter(n=>n.offsetHeight&&n.getBoundingClientRect().top<innerHeight);
   return {title:document.title,text:main?.innerText.slice(0,220),width:document.body.scrollWidth,
    boxes:elements.slice(0,240).map(n=>{const {x,y,width,height}=n.getBoundingClientRect();return [n.classList[0]||n.tagName,x,y,width,height]}),
    broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src.slice(0,100)).slice(0,5)};
  });
  await page.screenshot({path:stem+'.png',timeout:8000});
  fs.writeFileSync(stem+'.json',JSON.stringify(data));
  return {status:response.status(),errors,broken:data.broken,width:data.width,title:data.title};
 }finally{await page.close()}
}
try{
 for(const [i,path] of paths.entries()){
  if(process.argv[3]&&process.argv[3]!=='all'&&!process.argv[3].split(',').includes(String(i)))continue;
  const stem=dir+width+'-'+i;
  try{
   const [source,local]=await Promise.all([process.argv.includes('--local')?report[i]?.source:capture(live,path,stem+'-source'),capture(base,path,stem+'-local')]);
   const [a,b]=['source','local'].map(n=>PNG.sync.read(fs.readFileSync(stem+'-'+n+'.png')));
   const mismatch=pixelmatch(a.data,b.data,null,width,height,{threshold:0.1});
   report[i]={path,source,local,percent:+(100*mismatch/(width*height)).toFixed(3)};
   console.log(i,path.split('?')[0],source.status,local.status,report[i].percent,local.errors.length,local.broken.length);
  }catch(e){console.log(i,e.message.slice(0,115));report[i]={path,error:e.message.slice(0,190)}}
  fs.writeFileSync(file,JSON.stringify(report,null,2));
 }
}finally{await browser.close()}
