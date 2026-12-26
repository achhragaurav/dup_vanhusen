import {load} from 'cheerio';

const imageBase='https://imagescdn.vanheusenindia.com/img/app/product/';
const keyOrder=['Length','Gender','Discount','Category','Subbrand','Occasion','Sizes','Price','Color','Fit','Sleeves','Pattern','Neck','Cuffs','FrontOpening','SuitFront','Wash','Hood','BagType','UpperMaterial','ShoeType','CountryOfOrigin'];
const clean=value=>String(value??'').replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'').trim();

// Extract just public page props. The serialized stream may contain length-prefixed
// text records or references before the JSON object, so scan string boundaries.
export function pageProps(html){
  const $=load(html);
  const data=$('script').toArray().map(el=>$(el).text()).filter(v=>v.startsWith('self.__next_f.push(')).map(v=>{
    try{return JSON.parse(v.slice(19,-1))[1]}catch{return ''}
  }).join('');
  const prop=k=>{
    const key='"'+k+'":{', at=data.lastIndexOf(key);
    if(at<0)return {};
    const start=at+key.length-1;
    let quoted=false, depth=0;
    for(let i=start;i<data.length;i++){
      if(quoted&&data[i]==='\\'){i++;continue}
      if(data[i]==='"')quoted=!quoted;
      if(quoted)continue;
      if(data[i]==='{')depth++;
      if(data[i]==='}'&&!--depth)return JSON.parse(data.slice(start,i+1));
    }
    return {};
  };
  const info=prop('categoryInfo');
  const breadcrumbs=(info.hierarchy||[]).map(v=>[v.name,'/'+v.fulLink]);
  const title=clean($('main h1').first().text())||info.displayName||info.name;
  const chips=$('main [class*=CircularCardList_cardContainer] a[href]').toArray()
    .map(e=>[$(e).attr('title'),$(e).attr('href').replace('https://vanheusenindia.abfrl.in',''),$(e).find('img').attr('src')])
    .filter(([name,url,img])=>name&&/^\/(c|shop)\//.test(url)&&img?.startsWith('https://imagescdn.vanheusenindia.com/'));
  return {title,breadcrumbs,chips,colors:prop('productColors'),product:prop('productDetailData'),pageTitle:$('title').text()};
}

export function compactProduct(p){
  if(!p?.ProductID||!p.LinkRewrite)return null;
  const id=String(p.ProductID), features=p.Features||{};
  const images=(p.Media?.Images||[]).filter(i=>i.SFO!==0&&i.Name).map(i=>imageBase+id[0]+'/'+i.Name+'.'+i.Extension);
  const noGallery=!images.length;
  if(noGallery){
    const {Swatch,SwatchExtension}=p.Media||{};
    if(!/^\d+-\d+$/.test(Swatch)||!/^(jpe?g|png|webp)$/i.test(SwatchExtension))return null;
    images.push(imageBase+id[0]+'/'+Swatch+'.'+SwatchExtension);
  }
  const sizes=(p.Sizes||[]).filter(v=>v.Name).sort((a,b)=>a.Sequence-b.Sequence).map(s=>[s.Name,Number(s.Quantity)>0]);
  const detail=p.productDeclaration?Object.entries(p.productDeclaration).map(([k,v])=>[k,clean(v)]):[];
  return {
    id,href:'/p/'+p.LinkRewrite+'-'+id+'.html',name:clean(p.Name),brand:features.Brand||'Van Heusen',
    category:clean(p.DefaultCategoryName),images,noGallery,price:Number(p.SellingPrice),mrp:Number(p.Price),
    discount:Number(p.Discount?.Amount)||0,style:p.StyleCode,features,sizes,color:features.Color||p.Color,
    hex:features.ColorHex||p.ColorHex,description:clean(p.Description||p.ShortDescription),declaration:detail,
    rating:p.CustomerRatings?.averageRating,orders:p.OrdersCount,published:p.PublishedDate,tag:p.ProductLabel||(p.OrdersCount>=300?'BEST SELLER':p.Quantity>0&&p.Quantity<10?'LAST FEW LEFT':Date.now()-Date.parse(p.PublishedDate)<14*86400000?'JUST IN':''),
    breadcrumbs:(p.ProductHierarchy||[]).map(v=>[v.Name,'/'+v.FullLink]),
  };
}

export function compactList(results,html){
  const {title,breadcrumbs,chips,colors,pageTitle}=pageProps(html);
  const {products,aggregations}=results;
  const facets={};
  if(aggregations.Discount?.Discount?.allDiscountFlag)facets['All Discount']=[['Discounted products','1']];
  for(const key of keyOrder){
    const buckets=aggregations[key]?.[key]?.buckets;
    if(!buckets?.length||key==='Gender'&&buckets.length===1)continue;
    const rows=key==='Price'
      ? [[0,999],[1000,1999],[2000,2999],[3000,4999],[5000,99999]].filter(([l,h])=>l<=buckets[0].max/100&&h>=buckets[0].min/100).map(([l,h])=>[h===99999?'₹ '+l+' and above':'₹ '+l+' - '+h,l+'-'+h])
      : buckets.filter(b=>b.key!=null).map(({key:value,doc_count:n})=>[colors[value]?.name||String(value),String(value),n]);
    if(key==='Sizes')rows.sort(([a],[b])=>a.localeCompare(b,'en',{numeric:true}));
    if(rows.length)facets[key]=rows;
  }
  return {title,breadcrumbs,chips,pageTitle,facets,total:products.total,items:products.hits.map(v=>compactProduct(v._source)).filter(Boolean)};
}

