import {mkdirSync} from 'node:fs'
import {load} from 'cheerio'
import {read, json, output} from './assets.mjs'

const root = 'inspection/support/'
const out = 'data/pages/'
const origin = 'https://vanheusenindia.abfrl.in'
const assets = json('public/data/assets.json')
const baseSheets = new Set([1440,375].flatMap(width => json('inspection/styles-'+width+'.json').map(s => s.css)))
const rules = new Set()
const pages = ['contact','faq','faqdetail','shipping','membership','refer','returns','suits','suitguide','handbags','lookbook','grey','business','executive','structured','stores','store','blog']
const views = ['grey','business','executive','structured']
const lookIds = [19023,19025,19024,19217]
mkdirSync('public/'+out,{recursive:true})

function localCSS(css,url=origin) {
  return css.replace(/url\((["']?)([^)"']+)\1\)/g,(raw,quote,ref)=>{
    if(ref.startsWith('data:')||ref.startsWith('#')) return raw
    try{
      const href = new URL(ref,url||origin).href
      const path = assets[href]||assets[href.split('#')[0]]
      return path?'url("'+path+'")':raw
    }catch{return raw}
  })
}
function sanitize($,blog=false){
  $('script,noscript,iframe,style,object,embed,link,base,meta,template,input[type=hidden],.MuiTouchRipple-root').remove()
  $('*').each((i,el)=>{
    const n=$(el)
    for(const attr of Object.keys(el.attribs)) {
      if(/^on|^data-(?:nimg|srcset|lazy|sizes)|^srcset|^srcdoc|^action|^formaction|^nonce|^integrity/i.test(attr)) n.removeAttr(attr)
    }
    if(n.attr('style')) n.attr('style',localCSS(n.attr('style')))
    if(n.attr('href')){
      const href=n.attr('href')
      if(/^javascript:/i.test(href))n.removeAttr('href')
      else if(!blog && href.startsWith(origin+'/'))n.attr('href',href.slice(origin.length))
    }
    if(n.is('img')){
      const src=n.attr('src')||'', lazy=n.attr('data-src')
      const path=assets[lazy]||assets[src]
      if(path)n.attr('src',path)
      n.removeAttr('data-src')
    }
    if(n.is('p')&&n.children('p,div,ul,ol,section').length)el.name='div'
  })
  $('a[target="_blank"]').attr('rel','noopener noreferrer')
}
function source(name,width) {
  return load(read(root+name+'-'+width+'.html'),{_useHtmlParser2:true,lowerCaseAttributeNames:false,lowerCaseTags:false},false)
}
function compileBlog($,width,css) {
  $('[autofocus]').removeAttr('autofocus')
  sanitize($,true)
  $('a[href="'+origin+'/blog/"]').attr('href','/blog/')
  $('.lazyload[data-bg]').each((_,el)=>{
    const ref=$(el).attr('data-bg')
    if(assets[ref])$(el).css('background-image','url('+assets[ref]+')')
  })
  $('img[src^="/assets/"]').removeClass('lazyload lazy').addClass('lazyloaded')
  const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_top"><script defer src="/data/pages/blog-controls.js"></script><link href="/data/pages/blog-'+width+'.css" rel="stylesheet"></head>'+$.html()+'</html>'
  output(out+'blog-'+width+'.html',html)
  output(out+'blog-'+width+'.css',css.map(row=>localCSS(row.css,row.url)).join('\n'))
}
function compileStores($) {
  const slot=$('[class*=StoreLocator_rightContainer]').children().eq(1)
  slot.empty().append('<div class="store-map"></div>')
  $('[class*=StoreLocator_storeLocatorContainer] img[src*="google"]').remove()
  $('[class*=NoStores_contactUsBtn] a').attr('href','/contactus')
}
function compileCampaign($,name,width,data) {
  const banners=['/c/men-suits','','/c/groom-wedding-suits','/c/three-piece-suit','/c/three-piece-suit','/c/single-breasted-suits-for-men','/c/double-breasted-suits-for-men','/c/men-blazers','/c/tuxedo','/c/light-shade-suits-for-men','/c/bandhgalas-for-men','/c/nehru-jacket','/c/men-footwear']
  if(name==='suits')$('img').each((i,img)=>{
    if(banners[i]) $(img).attr('data-link',banners[i])
  })
  if(name==='handbags')$('[class*=Carousel_link] img').each((i,img)=>$(img).attr('data-link',i?'/c/season-to-carry':'/c/bags-that-carry-your-world'))
  if(name==='lookbook')$('[class*=LookbookGallery_imgcontent]').each((i,el)=>$(el).attr('data-link','/lookbook/view?uid='+lookIds[i]))
  $('.swiper').each((i,el)=>{
    const widget=$(el)
    const wrap=widget.children('.swiper-wrapper')
    const slides=wrap.children('.swiper-slide')
    const config=data.widgets[i]?.config
    if(views.includes(name)){
      const current=views.indexOf(name)
      slides.each((idx,slide)=>{if(idx!==current)$(slide).remove()})
      widget.attr('data-look',current)
      widget.children('.swiper-button-prev,.swiper-button-next').removeAttr('aria-disabled').removeClass('swiper-button-disabled')
      widget.children('.swiper-button-prev').toggleClass('swiper-button-disabled',current===0)
      widget.children('.swiper-button-next').toggleClass('swiper-button-disabled',current===3)
    }else if(slides.length>1 && config){
      widget.attr('data-slider',JSON.stringify({speed:config.speed,slidesPerView:config.slidesPerView,breakpoints:config.breakpoints,spaceBetween:config.spaceBetween,loop:config.loop}))
      widget.children('.swiper-pagination').empty()
      widget.removeClass('swiper-initialized')
    }
    wrap.removeAttr('style')
    slides.removeAttr('style')
    if(views.includes(name))wrap.children().addClass('swiper-slide-active')
  })
}
function compileQuestions($,name,width){
  const categories=$('[class*=QuestionAnswer_tabBtn]')
  categories.each((i,el)=>$(el).attr('data-category',i))
  if(width===1440){
    const mobile=source(name,375)
    sanitize(mobile)
    const answers=mobile('[class*=QuestionAnswer_questioncontainer]')
    const panels=$('[class*=QuestionAnswer_questioncontainer]').first()
    answers.each((i,el)=>{
      if(!i)return
      panels.parent().append('<div class="'+panels.attr('class')+'" hidden>'+mobile(el).html()+'</div>')
    })
  }
  $('[class*=QuestionAnswer_questioncontainer]').each((i,el)=>$(el).attr('data-answers',i))
  $('.MuiAccordion-root').each((i,el)=>{
    const id=name+'-panel-'+i
    $(el).children('h3').find('button').attr({id:id+'-trigger','aria-controls':id})
    $(el).children('.MuiCollapse-root').find('[role=region]').first().attr({id,'aria-labelledby':id+'-trigger'})
  })
}
for(const width of [1440,375]){
  const styles=json(root+'styles-'+width+'.json')
  for(const name of pages){
    const data=json(root+name+'-'+width+'.json')
    const sheets=data.styleKeys.map(k=>styles[k]).filter(Boolean)
    const $=source(name,width)
    if(name==='blog'){compileBlog($,width,sheets);continue}
    if(name==='stores')compileStores($)
    if(name==='faqdetail'||name==='contact')compileQuestions($,name,width)
    compileCampaign($,name,width,data)
    sanitize($)
    const markup=$('main').html()
    output(out+name+'-'+width+'.html',markup)
    for(const sheet of sheets){
      if(!sheet.css || baseSheets.has(sheet.css) || /^\.(?:gm-|ssQIHO|LGLeeN)|^@media print/.test(sheet.css))continue
      if(!sheet.url&&!/\.mui-|@keyframes/.test(sheet.css))continue
      rules.add(localCSS(sheet.css,sheet.url))
    }
  }
}
output(out+'common.css',[...rules].join('\n'))
const cities=['Mumbai','Bengaluru','Delhi','Hyderabad','Pune','Chennai','Kolkata']
const stores=[]
for(const [index,city] of cities.entries()){
  const records=json(root+'directory-'+(index+1)+'.json').results
  for(const s of records)stores.push({
    city,id:s.storeId,pin:String(s.pincode),name:s.store_name,address:s.address,
    phone:s.phone_number,latitude:s.latitude,longitude:s.longitude,gender:s.gender,
    express:Boolean(s.is_express_delivery_flag),alteration:Boolean(s.alteration)
  })
}
const featuredStore=stores.find(s=>String(s.id)==='21591')
if(featuredStore)featuredStore.express=source('store',1440)('[class*=StoreDetails_services__]').text().includes('Express')
output(out+'stores.json',stores)
const $=source('faqdetail',375)
output(out+'questions.json',$('[class*=QuestionAnswer_question__]').toArray().map(el=>$(el).text().trim()))
const icons={}
for(const [url,path] of Object.entries(assets)){
  const file=url.split('/').pop().split('?')[0]
  if(/^(orderdelivered|outfordelivery|orderreturn|loyality_vh|arrowdown|icon-(?:remove|add)|whatsapp-green|commonicon-outfordelivery|chevron_arrow_right)/.test(file))icons[file]=path
}
output(out+'icons.json',icons)
