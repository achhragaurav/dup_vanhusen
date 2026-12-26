import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import {load} from 'cheerio';
import {importAssets, output, read, json} from './assets.mjs';

const assets=importAssets();
const products=json('inspection/products.json');
const {imageBase}=json('inspection/routes.json');
const cms=json('inspection/home-data.json').sort((a,b)=>a.position-b.position);
const media=id=>cms.find(s=>s.position===id).MediaDetails;
const base='https://vanheusenindia.abfrl.in';
const localURL=s=>s.replace(/^https:\/\/vanheusenindia\.abfrl\.in(?=\/)/,'');
const localize=text=>text.replace(/https:\/\/[^"'\s)\\]+/g,url=>assets[url]||url);
const generated=(file,data)=>writeFileSync('src/generated/'+file+'.json',JSON.stringify(data));
mkdirSync('src/generated',{recursive:true});
const icon=Object.keys(assets).find(url=>url.endsWith('favicon_vh.ico'));
if(icon)copyFileSync('public'+assets[icon],'public/favicon.ico');

// The live DOM contains nested anchors and block children within paragraphs.
// Preserve these nodes during serialization so HTML parser repair cannot split them.
function fragment(html) {
  const source=html.replace(/<(\/?)(p|a)(?=[ >])/g,'<$1vh-$2');
  const $=load(source,{xml:{xmlMode:false,lowerCaseAttributeNames:false}},false);
  $('script,link,iframe,style,meta,object,embed,noscript,.MuiTouchRipple-root').remove();
  $('*').each((_,node)=>{
    for(const [name,val] of Object.entries(node.attribs)){
      if(/^on/i.test(name)||/^\s*javascript:/i.test(val))$(node).removeAttr(name);
    }
  });
  $('vh-p').each((_,node)=>{
    if(!$(node).find('div,ul,vh-p,section').length)node.name='p';
  });
  $('vh-a').each((_,node)=>{
    if(!$(node).find('vh-a').length)node.name='a';
  });
  $('[href]').each((_,el)=>$(el).attr('href',localURL(el.attribs.href)));
  $('[style]').each((_,el)=>$(el).attr('style',localize(el.attribs.style)));
  return $;
}

function enrichProducts($) {
  $('[class*=ProductCard_productCardWrapper]').each((_,card)=>{
    const root=$(card),href=root.find('[href]').first().attr('href');
    if(!href)return;
    const path=new URL(href,base).pathname;
    const gallery=products[path]||[];
    const photo=i=>imageBase+gallery[i]+'?auto=format&w=487';
    const aspect=root.find('[class*=Swiper_imageAspectConatiner] > div').first();
    if(!aspect.find('img').length && gallery.length){
      const title=root.find('.description').text();
      aspect.append($('<img>').attr({width:'487',height:'731',alt:title,title,src:photo(0),style:'color:transparent;max-width:100%;width:auto;height:auto'}));
    }
    if(gallery.length>1)root.attr('data-alternate',assets[photo(1)]||photo(1));
    root.attr('data-product',path.match(/(\d+)\.html/)?.[1]||path);
    root.find('[class*=Swiper_productSlide]').css({'min-width':'100%','max-width':'100%'});
    root.find('[class*=ProductCard_wishlistContainer]').attr({role:'button',tabindex:'0','aria-label':'Add to wishlist'});
  });
}
function home($,mobile){
  enrichProducts($);
  $('.swiper').each((_,node)=>{
    const swiper=$(node),hero=swiper.is('[class*=Carousel_homePageHero]');
    swiper.children('.swiper-notification').remove();
    const wrapper=swiper.children('.swiper-wrapper').removeAttr('style');
    if(hero){
      const slides=wrapper.children().toArray().sort((a,b)=>a.attribs['data-swiper-slide-index']-b.attribs['data-swiper-slide-index']);
      wrapper.append(slides);
      for(const el of slides){
        const slide=$(el),img=slide.find('img');
        const dest=media(1).find(m=>m.altText.toLowerCase()===img.attr('alt')?.toLowerCase());
        if(!dest)throw Error('Unmapped campaign '+img.attr('alt'));
        slide.find('[role=button]').attr({'data-route':dest.a_link,'aria-label':img.attr('alt')});
      }
    }
    wrapper.children().each((i,el)=>{
      const slide=$(el).removeClass('swiper-slide-prev swiper-slide-active swiper-slide-next');
      if(i===0)slide.addClass('swiper-slide-active');
      if(i===1)slide.addClass('swiper-slide-next');
      if(hero)slide.css('width','100%');
      if(!hero)slide.css('width','');
    });
    swiper.find('.swiper-pagination-bullet').removeClass('swiper-pagination-bullet-active').first().addClass('swiper-pagination-bullet-active');
  });
  $('[class*=FullWidthMediaText_link]').attr('href',media(15)[0].a_link);
  const section=$('.homepage-container').children();
  for(const [index,id] of [[14,31],[15,32],[16,33]]){
    section.eq(index).find('img').each((i,el)=>$(el).attr({'data-route':media(id)[i].a_link,role:'link',tabindex:'0'}));
  }
  const looks=[...media(22)].sort((a,b)=>+a.a_sequence- +b.a_sequence);
  $('[class*=ShopLook_shopLook_content_item_link__]').each((i,el)=>{
    const look=looks[i%looks.length];
    const container=$(el).parent();
    container.attr('data-look','/lookbook/view?uid='+look.a_others);
    $(el).find('img').attr('alt',look.a_title);
  });
  $('.shopLook_link_text').attr('data-route','/lookbook');
  for(const m of media(39)){
    if(m.a_link)$(m.a_link.includes('google')?'.google-store':'.apple-store, .app-store').attr('href',m.a_link);
  }
  $('img').each((_,img)=>{
    const src=img.attribs.src;
    if(!src)return;
    const above=$(img).closest('header,.swiper-slide-active[class*=Carousel_bannerWrapper_item],.MuiDialog-root').length>0;
    $(img).attr({src:assets[src]||src,loading:above?'eager':'lazy',fetchpriority:above?'high':'auto'});
  });
}

for(const width of [1440,375]){
  const mobile=width===375,variant=mobile?'mobile':'desktop';
  const $=fragment(read('inspection/clean-'+width+'.html'));
  const popup=fragment(read('inspection/rendered-'+width+'.html'));
  const women=fragment(read('inspection/state-'+width+'-women.html'));
  for(const view of [$,popup,women])home(view,mobile);
  const innerwear=$('header .Menu_L1title__fU7Im a[href*="innerwear.vanheusenindia"]').closest('li');
  const suitStore=$('header .Menu_L1title__fU7Im a[href="/sale/suit-store"]').closest('li');
  if(!mobile&&innerwear.length&&suitStore.length)innerwear.before(suitStore);
  const block=tag=>({className:$(tag).attr('class'),markup:load($(tag).html(),{},false).html()});
  generated('shell-'+variant,{
    header:block('header'),footer:block('footer'),
    login:popup.html(popup('.MuiDialog-root').first())
  });
  const sections=$('.homepage-container').children().map((i,el)=>({
    id:cms[i].position,kind:cms[i].a_section_name,markup:$(el).html()
  })).get();
  if(!women('[class*=ProductCategories_active]').text().includes('Women'))throw Error('Missing women collection');
  const hero=$('.homepage-container .swiper').first();
  const slides=hero.find('.swiper-slide').map((_,el)=>{
    const img=$(el).find('img');
    return {src:img.attr('src'),label:img.attr('alt'),width:+img.attr('width'),height:+img.attr('height'),href:$(el).find('[data-route]').attr('data-route')};
  }).get();
  generated('home-'+variant,{slides,arrow:hero.find('.swiper-button-next path').attr('d'),sections:sections.slice(1),women:women.html()});
  const styles=json('inspection/styles-'+width+'.json');
  const css=[...new Set(styles.map(s=>s.css).filter(Boolean))].join('\n');
  output(variant+'.css',localize(css));
  console.log(variant,sections.length,'sections',css.length,'style bytes');
}
console.log(Object.keys(assets).length,'assets');
await import('./build-shell.mjs');
