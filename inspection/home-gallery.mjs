import {load} from 'cheerio';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const json=file=>JSON.parse(readFileSync('inspection/'+file+'.json'));
const base=json('routes').imageBase, products=json('products');
const existing=JSON.parse(readFileSync('public/data/assets.json'));
const urls = new Set(['https://imagescdn.vanheusenindia.com/img/app/brands/superapp/favicon/favicon_vh.ico']);
for(const name of ['clean-1440','clean-375','state-1440-women','state-375-women']){
 const $=load(readFileSync('inspection/'+name+'.html'));
 for(const el of $('.swiper [class*=ProductCard_productCardWrapper]').toArray()){
  const route=new URL($(el).find('a').first().attr('href'),'https://vanheusenindia.abfrl.in').pathname;
  for(const img of (products[route]||[]).slice(0,2)){
   const url=base+img+'?auto=format&w=487';
   if(!existing[url])urls.add(url);
  }
 }
}
const assets={};
const queue=[...urls];
async function run(){
 while(queue.length){
  const url=queue.shift();
  const hash=createHash('sha256').update(url).digest('hex').slice(0,16);
  try{
    const r=await fetch(url,{headers:{Accept:'image/avif,image/webp,image/*,*/*;q=0.8'},signal:AbortSignal.timeout(12000)});
    if(!r.ok)throw Error(r.status);
    const body=Buffer.from(await r.arrayBuffer());
    writeFileSync('inspection/resources/'+hash,body);
    assets[url]=[hash,r.headers.get('content-type'),body.length];
  }catch(e){console.log(e.message,url)}
 }
}
await Promise.all(Array.from({length:4},run));
writeFileSync('inspection/gallery-assets.json',JSON.stringify(assets));
console.log(Object.keys(assets).length,urls.size);
