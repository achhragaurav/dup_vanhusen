import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolveRoute} from '../src/routes.mjs';
import {load} from 'cheerio';

const json=name=>JSON.parse(fs.readFileSync(name,'utf8'));
const directory=json('public/data/routes.json');
const gallery=json('public/data/products.json');
const inventory=new Set([...directory.categories,...directory.stores,...directory.otherpages,...directory.extra,...Object.keys(gallery)]);

test('all 18,734 discovered URLs resolve to a storefront route family',()=>{
  assert.equal(inventory.size,18734);
  assert.deepEqual([...inventory].filter(path=>resolveRoute(path)==='missing'),[]);
  assert.equal(new Set([...inventory].map(p=>p.split('?')[0])).size,18105);
  for(const path of Object.keys(gallery))assert.equal(resolveRoute(path),'product');
  for (const path of directory.stores.slice(1)){
    const url=new URL(path,'http://localhost');
    assert.ok(url.searchParams.get('id'));
    assert.ok(url.searchParams.get('pin'));
  }
  assert.equal(resolveRoute('/this-does-not-exist'),'missing');
});

test('captured media have local nonempty files',()=>{
  for(const url of Object.values(json('public/data/assets.json'))){
    assert.match(url,/^\/assets\/[0-9a-f]{16}\.\w+$/);
    assert.ok(fs.statSync('public'+url).size>0);
  }
});

for(const device of ['desktop','mobile']){
  test(device+' home has all merchandising blocks, valid links and imagery',()=>{
    const home=json('src/generated/home-'+device+'.json');
    const shell=json('src/generated/shell-'+device+'.json');
    assert.equal(home.slides.length,6);
    assert.equal(home.sections.length,device==='desktop'?19:18);
    for(const slide of home.slides){
      assert.equal(resolveRoute(slide.href),'listing');
      assert.ok(fs.existsSync('public'+slide.src));
    }
    const fragments=[shell.header.markup,shell.footer.markup,shell.login,home.women,...home.sections.map(s=>s.markup)];
    for(const html of fragments){
      const $=load(html,{},false);
      assert.equal($('script,object,iframe').length,0);
      for(const el of $('img').toArray()){
        const src=el.attribs.src;
        assert.ok(src?.startsWith('/assets/')&&fs.existsSync('public'+src),src);
      }
      for(const a of $('[href],[data-route],[data-look]').toArray()){
        const href=a.attribs.href||a.attribs['data-route']||a.attribs['data-look'];
        if(href?.startsWith('/'))assert.notEqual(resolveRoute(href),'missing',href);
      }
    }
  });
}

test('catalog endpoint rejects unknown category and product identifiers',async()=>{
  process.env.CATALOG_OFFLINE='1';
  const {catalogApi}=await import('../src/catalog.mjs');
  assert.equal(await catalogApi(new URL('http://localhost/api/catalog/product?path=/p/unknown-1.html')),null);
  assert.equal(await catalogApi(new URL('http://localhost/api/catalog/list?path=/c/unknown-test')),null);
  const data=await catalogApi(new URL('http://localhost/api/catalog/list?path=/c/men-formal-shirts'));
  assert.ok(data.items.length>=24);
  assert.ok(data.items[0].price>0);
  assert.ok(data.facets.Sizes.length);
});
