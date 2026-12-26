import fs from 'node:fs';
import {load} from 'cheerio';
const path='inspection/support/';
const assets={},missing=new Set();
for(const f of fs.readdirSync(path).filter(n=>/-(1440|375|extra-assets)\.json$/.test(n)&&!n.startsWith('styles-'))){
 const record=JSON.parse(fs.readFileSync(path+f,'utf8'));
 for(const [url,row] of Object.entries(record.assets||record)){
  if(!url.startsWith('https://')||!Array.isArray(row)||!row[1]||!/^(image|font|application\/(?:x-font|font))/.test(row[1]))continue;
  if(!/^(imagescdn\.(?:vanheusenindia\.com|abfrl\.in)|vanheusenindia\.abfrl\.in|assets\.vanheusenindia\.com|fonts\.gstatic\.com|secure\.gravatar\.com)$/.test(new URL(url).hostname))continue;
  if(row[2])assets[url]=row;
 }
}
for(const f of fs.readdirSync(path).filter(n=>/-(1440|375|tab[0-3]|Mumbai)\.html$/.test(n)&&!n.startsWith('bulk-'))){
 const $=load(fs.readFileSync(path+f,'utf8'));
 $('img').each((_,el)=>{
  for(const attr of ['src','data-src']){
   const u=$(el).attr(attr);
   if(u&&!assets[u]&&/^https:\/\/(imagescdn\.|vanheusenindia.abfrl.in|assets.vanheusenindia.com)/.test(u))missing.add(u);
  }
 });
 $('[style]').each((_,el)=>{for(const m of $(el).attr('style').matchAll(/https:\/\/(imagescdn\.|vanheusenindia.abfrl.in|assets.vanheusenindia.com)[^"'\s)]+/g))if(!assets[m[0]])missing.add(m[0]);});
}
if(fs.existsSync(path+'manual-assets.json'))Object.assign(assets,JSON.parse(fs.readFileSync(path+'manual-assets.json','utf8')));
const needed=[...missing].filter(u=>!(u in assets));
console.log(Object.keys(assets).length,needed.length,needed.slice(0,16));
fs.writeFileSync('inspection/pages-assets.json',JSON.stringify(assets,null,1));
fs.writeFileSync(path+'missing.json',JSON.stringify(needed,null,1));
