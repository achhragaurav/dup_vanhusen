import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { catalogApi,listingUrl } from '../src/catalog.mjs';

process.env.CATALOG_OFFLINE='1';
const paths=JSON.parse(readFileSync('public/data/routes.json')).extra.filter(p=>p.includes('fp[]'));
const promo=paths.find(p=>p.startsWith('/c/allproducts?'));

function request(path){
  const url=new URL(path,'http://localhost');
  url.searchParams.set('path',url.pathname);
  url.pathname='/api/catalog/list';
  return catalogApi(url);
}

test('search preserves the query through filtering and falls back to matching saved items offline',async()=>{
  const params=new URLSearchParams({search_query:'  black & blue  ',page:'2','fp[]':'Category__fq:Jeans'});
  const url=listingUrl('/c/search',params);
  assert.equal(url.searchParams.get('search_query'),'black & blue');
  assert.equal(url.searchParams.get('page'),'2');
  assert.ok(url.search.includes('&fp[]=Category__fq%3AJeans'));
  const result=await request('/c/search?search_query=black+heels');
  assert.ok(result.local);
  assert.ok(result.items.some(item=>item.id==='39689459'));
  assert.ok(result.items.every(item=>/black/i.test(item.name+' '+item.href)));
});

test('catalog upstream receives literal brackets and encoded filter values',()=>{
  assert.equal(paths.length,13);
  for(const path of paths){
    const {pathname,searchParams}=new URL(path,'http://localhost');
    assert.equal(listingUrl(pathname,searchParams).href,'https://vanheusenindia.abfrl.in'+path);
  }
});

test('all filtered campaign links have distinct captured results, including a real empty result',async()=>{
  for(const path of paths){
    const data=await request(path);
    assert.ok(data&&!data.local,path);
    assert.equal(data.items.length,Math.min(32,data.total));
    if(path.includes('Academy%20by'))assert.equal(data.total,0);
    else assert.ok(data.total>0,path);
    for(const item of data.items){
      assert.ok(item.href&&item.images.length&&item.price>0);
    }
  }
});

test('encoded, repeated, reordered and combined category filters select the same products',async()=>{
  const expected=await request(promo);
  const values=new URL(promo,'http://localhost').searchParams.get('fp[]').split('|');
  const repeat='/c/allproducts?'+values.reverse().map(f=>'fp%5B%5D='+encodeURIComponent(f)).join('&');
  for(const path of [promo.replace('fp[]','fp%5B%5D'),repeat,repeat+'&fp[]=Category__fq%3ABras']){
    assert.deepEqual(await request(path),expected);
  }
  assert.equal(expected.items[0].id,'745440');
  assert.equal(expected.items[0].price,413);
  const broader=await request(promo.split('%7CDiscount')[0]);
  const entire=await request('/c/allproducts?page=1&orderby=popular&orderway=asc');
  assert.ok(expected.total>32&&expected.total<broader.total&&broader.total<entire.total);
});

test('all pages cover the promotion exactly once and exclude the 30% boundary',async()=>{
  const ids=new Set(),groups=new Set();
  const {total}=await request(promo);
  for(let i=1;i<=Math.ceil(total/32);i++){
    const list=await request(promo.replace('page=1','page='+i));
    assert.equal(list.items.length,Math.min(32,total-ids.size));
    for(const p of list.items){
      assert.ok(!ids.has(p.id),p.id);
      assert.ok(p.discount>30&&p.discount<=40);
      ids.add(p.id);
      groups.add(p.category);
    }
  }
  assert.equal(ids.size,total);
  assert.deepEqual(groups,new Set(['Bras','Briefs','Camisoles','Boxers']));
});

