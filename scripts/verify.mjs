import { chromium, devices } from 'playwright-core';
import fs from 'node:fs';
import pixelmatch from 'pixelmatch';
import {PNG} from 'pngjs';
const out='inspection/verification/';
fs.mkdirSync(out,{recursive:true});
const base=process.env.BASE_URL||'http://127.0.0.1:3000';
const browser=await chromium.launch({channel:'chrome'});
const report=[];
const args=process.argv.slice(2);
async function check(width,path){
 const height=width===375?812:900;
 const page=await browser.newPage({...devices[width===375?'Pixel 7':'Desktop Chrome'],viewport:{width,height},deviceScaleFactor:1});
 const record={width,path,errors:[],failed:[]};
 page.on('pageerror',e=>record.errors.push(e.message.slice(0,250)));
 page.on('console',m=>{if(m.type()==='error')record.errors.push(m.text().slice(0,190))});
 page.on('response',r=>{if(r.status()>=400)record.failed.push([r.status(),r.url().slice(0,130)])});
 await page.addInitScript(()=>{
  sessionStorage.setItem('vh.login.closed','1');
  window.shifts=[];
  window.layoutSources=[];
  new PerformanceObserver(list=>{for(const entry of list.getEntries())if(!entry.hadRecentInput){
    window.shifts.push(entry.value);
    const first=entry.sources[0];
    if(first)window.layoutSources.push({value:entry.value,element:first.node?.className||first.node?.parentElement?.className,from:first.previousRect.y,to:first.currentRect.y});
  }}).observe({type:'layout-shift',buffered:true});
 });
 page.setDefaultTimeout(12000);
 try{
  record.status=(await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:60000})).status();
  if(path==='/')await page.waitForFunction(()=>document.querySelector('.homepage-container .swiper')?.swiper?.initialized);
  else await page.waitForSelector('main > div,main > section,main > h1,main iframe').catch(()=>{});
  await page.waitForTimeout(path==='/'?450:1300);
  await page.evaluate(async()=>{
    await document.fonts.ready;
    document.querySelectorAll('.swiper').forEach(s=>s.swiper?.autoplay?.stop());
    for(const a of document.getAnimations())if(a.effect?.getComputedTiming().iterations===Infinity){a.pause();a.currentTime=4000}
  });
  const name=width+'-'+(path==='/'?'home':path.split('?')[0].replaceAll('/','_'));
  await page.screenshot({path:out+name+'.png'});
  if(path==='/'){
    await page.evaluate(async()=>{
      const images=[...document.images];
      for(const im of images)im.loading='eager';
      await Promise.allSettled(images.map(i=>i.decode()));
    });
    await page.waitForTimeout(350);
    const screen=await page.screenshot({path:out+name+'-full.png',fullPage:true});
    const a=PNG.sync.read(screen),b=PNG.sync.read(fs.readFileSync('inspection/full-'+width+'.png'));
    const h=Math.min(a.height,b.height);
    if(a.width===b.width){
      const diff=new PNG({width,height:h});
      const pixels=pixelmatch(a.data.slice(0,h*width*4),b.data.slice(0,h*width*4),diff.data,width,h,{threshold:0.1});
      record.diff={heightDelta:a.height-b.height,pixels,percent:+(100*pixels/(h*width)).toFixed(3)};
      fs.writeFileSync(out+name+'-diff.png',PNG.sync.write(diff));
    }
  }
  Object.assign(record,await page.evaluate(()=>({
    title:document.title,cls:window.shifts.reduce((a,b)=>a+b,0),layoutSources:window.layoutSources,text:document.querySelector('main')?.innerText.slice(0,115),
    scrollWidth:document.body.scrollWidth,broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src.slice(0,130)).slice(0,6),
    bounds:[...document.querySelectorAll('body>header,main,.homepage-container>div,footer')].map(e=>[e.offsetTop,e.offsetHeight])
  })));
 }catch(e){record.errors.push(e.message.slice(0,200))}
 await page.close();
 console.log(JSON.stringify(record));report.push(record);
}
const widths=(process.env.WIDTHS||(args.length?'1440,375':'1440,1024,768,375')).split(',').map(Number);
for(const path of args.length?args:['/'])for(let i=0;i<widths.length;i+=2)await Promise.all(widths.slice(i,i+2).map(w=>check(w,path)));
await browser.close();
const file=out+(args.length?'routes':'home')+'.json';
if(args.length&&fs.existsSync(file)){
  const previous=JSON.parse(fs.readFileSync(file));
  report.push(...previous.filter(old=>!report.some(latest=>latest.width===old.width&&latest.path===old.path)));
}
fs.writeFileSync(file,JSON.stringify(report,null,2));
