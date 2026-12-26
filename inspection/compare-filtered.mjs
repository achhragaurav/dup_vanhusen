import fs from 'node:fs';
import assert from 'node:assert/strict';
import {PNG} from 'pngjs';
import pixelmatch from 'pixelmatch';
const dir='inspection/allproducts/';
const read=name=>fs.readFileSync(dir+name);
const report=[];
for(const width of [1440,1024,768,375]){
 const names=['source',process.argv[2]||'after'];
 const [source,local]=names.map(name=>JSON.parse(read(name+'-'+width+'.json')));
 assert.deepEqual(local.errors,[]);
 assert.equal(local.data[0].total,source.data[0].total);
 assert.equal(local.cards.length,source.data[0].hits);
 for(const [i,card] of source.cards.entries()){
  const current=local.cards[i];
  assert.equal(current.href,card.href.replace('https://vanheusenindia.abfrl.in',''));
  for(const key of ['rect','price','discount','title','image']){
    if(card[key]!=null)assert.deepEqual(current[key],card[key],width+' '+i+' '+key);
  }
 }
 const [a,b]=names.map(name=>PNG.sync.read(read(name+'-'+width+'.png')));
 const top=Math.round(source.cards[0].rect.top);
 const gridPixels=width*(a.height-top);
 const changed=pixelmatch(a.data.subarray(top*width*4),b.data.subarray(top*width*4),null,width,a.height-top,{threshold:0.1});
 report.push({width,top,cardsCompared:source.cards.length,total:local.data[0].total,gridPixels,changed});
}
console.table(report);
fs.writeFileSync(dir+'comparison.json',JSON.stringify(report,null,2));
