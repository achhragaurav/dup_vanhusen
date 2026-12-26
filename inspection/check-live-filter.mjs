import fs from 'node:fs';
import assert from 'node:assert/strict';
const local=process.env.BASE_URL||'http://127.0.0.1:3000';
const promo=JSON.parse(fs.readFileSync('public/data/routes.json')).extra.find(p=>p.includes('Discount__fq'));
const seen=new Set();
let lastPrice=0;
for(const page of [1,2]){
 const query=new URL(promo,local);
 query.searchParams.set('orderby','price');
 query.searchParams.set('page',String(page));
 query.searchParams.set('path',query.pathname);
 const response=await fetch(local+'/api/catalog/list?'+query.searchParams);
 const data=await response.json();
 console.log('page',page,response.status,data.local,data.total,data.items?.length,data.items?.[0]?.id,data.items?.[0]?.price);
 assert.ok(response.ok&&!data.local);
 assert.equal(data.items.length,32);
 for(const p of data.items){
  assert.ok(['Bras','Briefs','Camisoles','Boxers'].includes(p.category)&&p.discount>30&&p.discount<=40,p.id);
  assert.ok(!seen.has(p.id));
  seen.add(p.id);
  assert.ok(p.price>=lastPrice,p.price+' vs '+lastPrice);
  lastPrice=p.price;
 }
}
