import fs from 'node:fs';
import {load} from 'cheerio';
import {compactList} from '../src/catalog-model.mjs';
const json=p=>JSON.parse(fs.readFileSync('inspection/'+p));
const resources=new Map(), styles=new Set(), templates={};
const doc=id=>load(fs.readFileSync('inspection/catalog-'+id+'.html'));
const $=doc('formal-1440'), phone=doc('mformal-375'), pdp=doc('product-1440'), mobile=doc('mproduct-375');
const seen=new Set(json('styles-1440.json').map(s=>s.url).filter(Boolean));
for(const name of ['formal-1440','mformal-375','product-1440','mproduct-375']){
  const sheets=json('catalog-'+name+'-styles.json');
  for(const {url,css} of sheets){
    if(!css||(!url&&!/^\.mui-/.test(css))||url&&(seen.has(url)&&!/^\.(?:ProductCard_|Size_|Swiper_|SizeTray_|MultiImageBanner_)/.test(css)||/^\.(?:MobileMenu_|DeliveryNudge_)/.test(css)))continue;
    styles.add(css);
  }
}
function clean(html){
  return html.replace(/https:\/\/imagescdn\.(?:vanheusenindia\.com|abfrl\.in)\/img\/app\/brands\/superapp\/Icons\/([\w.-]+)(?:\?auto=format)?/g,(url,name)=>{
    resources.set(name,url);
    return '/assets/catalog/'+name;
  }).replaceAll(' undefined','').replaceAll(' null','');
}
for(const file of fs.readdirSync('inspection').filter(n=>n.startsWith('catalog-data-')&&n.endsWith('.html'))){
  const data=file.replace('.html','.json');
  if(!fs.existsSync('inspection/'+data))continue;
  const list=compactList(json(data),fs.readFileSync('inspection/'+file));
  fs.writeFileSync('public/data/catalog/'+data.slice(13),JSON.stringify(list));
}
function plp(d,phone){
  const root=d('[class*=PLP_plpMain__]').first();
  root.find('ol').empty();
  root.find('h1').empty();
  root.find('[class*=SelectSize_customCheckbox],[class*=SubCategory_productGrid],[class*=Desktop_Filter_applied_filters_wrapper]').empty();
  root.find('[class*=Desktop_Filter_filter__]').first().parent().attr('data-facets','').empty();
  root.find('[class*=Desktop_Filter_products_count],[class*=Mobile_Filter_productCount__]').attr('data-count','').empty();
  root.find('[class*=Mobile_Filter_count__]').empty();
  root.find('[class*=ExpressDelivery_addDelivery__]').attr('data-location','');
  root.find('#bottomText,#loader').remove();
  root.find('[class*=PLP_plp_products_container]').nextAll().remove();
  if(phone)root.find('[class*=SubCategory_productGrid]').after('<div class="SubCategory_ctaButton__LYwE4"><button class="mui-i5cnbh">LOAD MORE</button></div>');
  return clean(root.toString());
}
function product(d,phone){
  const root=d('[class*=PDPMedia_mobilePdp__]').first();
  root.children().slice(1).remove();
  root.find('ol,[class*=PDPMedia_pdpMediaContainer],[class*=PDPDetails_productTitle_name],[class*=PDPDetails_prodPrice_content_priceWrap],[class*=Size_pdpSize_content__],[class*=Color_pdpColor_text_value]').empty();
  root.find('[class*=PDPDetails_prodDescDetails],[class*=StickyFooter_imgcontainer],section').remove();
  root.find('[class*=Color_pdpColor_link]').removeAttr('title').find('img').removeAttr('src title alt');
  root.find('[class*=PDPDetails_productTitle_details],[class*=PDPDetails_colorContainer]').remove();
  root.find('[class*=Size_sizeChart]').attr('data-chart','');
  root.find('[class*=PDPDetails_wishlistIcon],[class*=PDPWishlist_Wishlist_container]').attr('data-wish','');
  root.find('[class*=Share_shareIcon__]').attr('data-share','');
  root.find('[class*=AddToCart_pdpAddCartBtn]').attr('data-cart','');
  root.find('[class*=StickyFooter_buynowBtn],[class*=PDPDetails_buynowBtn]').attr('data-buy','');
  root.find('[class*=StickyFooter_sizedropdown]').attr('data-pick','');
  root.find('[class*=Coupon_couponCode]').attr('data-copy','');
  root.find('[class*=Coupon_moreOffers],[class*=Coupon_tcLink]').attr('data-offer','');
  root.find('[class*=skeletonWrapper]').parent().remove();
  return clean(root.toString());
}
templates.facet=clean($('[class*=Desktop_Filter_filter__]').first().removeClass('All_Discount').find('h6').empty().end().toString());
templates.separator=clean($('.MuiBreadcrumbs-separator').first().toString());
templates.desktop=plp($,false);
templates.phone=plp(phone,true);
templates.pdp=product(pdp,false);
templates.mPdp=product(mobile,true);
for(const d of [$,phone,pdp,mobile])clean(d('body').html());
for(const name of ['wishlist_icon_black.svg','v-hicon-similar.svg','v-hicon-share.svg','pdp_view_similar_icon_vh.svg','sizeEmailIcon_VH.svg','vh-rating-start.svg'])resources.set(name,'https://imagescdn.vanheusenindia.com/img/app/brands/superapp/Icons/'+name);
fs.writeFileSync('public/catalog-templates.js',Object.entries(templates).map(([k,v])=>'export const '+k+' = '+JSON.stringify(v)).join(';\n')+';\n');
fs.writeFileSync('public/assets/catalog/components.css',clean([...styles].join('\n')));
if(process.argv.includes('--assets')){
  for(const [name,url] of resources){
    if(fs.existsSync('public/assets/catalog/'+name))continue;
    try{
      const res=await fetch(url,{signal:AbortSignal.timeout(5500)});
      if(!res.ok)throw Error(res.status);
      fs.writeFileSync('public/assets/catalog/'+name,Buffer.from(await res.arrayBuffer()));
    }catch(e){console.warn(name,e.message)}
  }
}
