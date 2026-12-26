import fs from 'node:fs';
import {resolveRoute} from '../src/routes.mjs';
import {catalogApi} from '../src/catalog.mjs';
process.env.CATALOG_OFFLINE='1';
const read=file=>JSON.parse(fs.readFileSync('public/data/'+file+'.json'));
const directory=read('routes'),gallery=read('products');
const stores=new Set(read('pages/stores').map(s=>String(s.id)));
const inventory=new Set([...directory.categories,...directory.stores,...directory.otherpages,...directory.extra,...Object.keys(gallery)]);
const totals={},rows=[];
for(const href of inventory){
 const kind=resolveRoute(href),url=new URL(href,'http://localhost');
 let status=kind==='missing'?'unresolved':'route only';
 if(kind==='listing'||kind==='product'){
  const api=new URL('/api/catalog/'+(kind==='listing'?'list':'product'),url);
  api.search=url.search;
  api.searchParams.set('path',url.pathname);
  const result=await catalogApi(api);
  if(!result)status='unresolved';
  else if(kind==='listing')status=result.local?(result.items.length?'partial offline results':'needs live listing'):'saved listing';
  else status=result.noGallery?'product details with swatch only':result.unavailable?(result.images.length?'gallery only':'needs live media'):'local product details';
 }else if(url.pathname==='/storelocator/details'){
   status=stores.has(url.searchParams.get('id'))?'saved store':'needs live store';
 }
 totals[status]=(totals[status]||0)+1;
 rows.push([href,kind,status]);
}
fs.mkdirSync('inspection/verification',{recursive:true});
fs.writeFileSync('inspection/verification/local-coverage.json',JSON.stringify({count:rows.length,totals,columns:['url','family','offline coverage'],rows},null,2));
console.log(rows.length,totals);
if(totals.unresolved)process.exitCode=1;
