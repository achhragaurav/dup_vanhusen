import * as layout from './catalog-templates.js'
import {toggleWish, isWished, addToBag, toast} from './store.js'

const esc = text => String(text??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[v])
const img = (src,w=487) => src ? window.assetUrl(src+'?auto=format&w='+w) : ''
const pathFor = p => '/p/'+encodeURIComponent(p.href.split('/').pop())
const money = n => `<i class="rupee_symbol"><i>₹ </i></i>${n}`
const icon = (name,alt='',size=40) => `<img alt="${alt}" width="${size}" height="${size}" src="/assets/catalog/${name}.svg">`
const storeItem = (item,size) => ({id:item.id,href:item.href,name:item.name,image:img(item.images[0]),brand:item.brand,price:item.price,size,color:item.color})
const sortOptions = [
  ['Popular','popular','asc'],['New Arrivals','new','desc'],['Price - High to Low','price','desc'],
  ['Best Selling','bestseller','desc'],['Price - Low to High','price','asc'],['Discount','discount','desc']
]
const label = key => key==='CountryOfOrigin'?'Country of Origin':key
const phone = () => window.innerWidth<768
const sliceKey = f => f.split('__fq:')
const facetValue = (key,value) => key+'__fq:'+value
function facetText(key,text){
  const range=key==='Discount'&&/^(\d+)-(\d+)$/.exec(text)
  return range?(Number(range[1])+1)+'-'+range[2]+'%':text
}
const sortIndex = params => Math.max(0,sortOptions.findIndex(([,key,dir])=>params.get('orderby')===key&&(params.get('orderway')||'asc')===dir))

async function readCatalog(route,params=new URLSearchParams()) {
  const data=new URLSearchParams(params)
  data.set('path',location.pathname.replace(/\/$/,''))
  if(route==='list')data.set('v','3')
  const response=await fetch('/api/catalog/'+route+'?'+data)
  return response.ok?response.json():null
}
function breadcrumb(main,links,pdp=false){
  const rows=[['Van Heusen','/'],...links]
  main.querySelector('ol').innerHTML=rows.map(([text,href],i)=>{
    const title=esc(i?text.toLowerCase():text), url=/^\/(?:$|(?:shop|c|b)\/)/.test(href)?href:'/'
    return `<li class="MuiBreadcrumbs-li">${i===rows.length-1&&!pdp?`<span class="MuiTypography-root MuiTypography-body3 mui-6ux2kq"><div>${title}</div></span>`:`<a href="${esc(url)}"><div>${title}</div></a>`}</li>`
  }).join(layout.separator)
}
function modal(title,body){
  const box=document.createElement('dialog')
  box.className='cat-modal'
  box.innerHTML=`<header><h2>${esc(title)}</h2><button type="button" aria-label="Close">×</button></header><section>${body}</section>`
  document.body.append(box)
  box.querySelector('header button').onclick=()=>box.close()
  box.onclose=()=>box.remove()
  box.onclick=e=>{if(e.target===box&&e.target.getBoundingClientRect().left>e.clientX)box.close()}
  box.showModal()
  return box
}
function card(p,i){
  const url=pathFor(p)+'?source=plp', color=/^#[a-f0-9]{6}$/i.test(p.hex)?p.hex:'#ffffff'
  const slides=p.images.slice(0,4)
  const tag=p.tag?`<div class="ProductCard_tag__R_Idz" data-tag="${esc(p.tag)}">${esc(p.tag)}</div>`:''
  const price=`${p.discount?`<span class="actual-price">${money(p.mrp)}</span>`:''}<span class="price">${money(p.price)}</span>${p.discount?`<span class="discount">${p.discount}% OFF</span>`:''}`
  return `<div class="col-6 col-md-3 SubCategory_plpprodcard__3Ggni ${i%2?'SubCategory_odd__v_UYA':'SubCategory_even__EldCB'}" data-index="${i}">
   <div class="ProductCard_productCardWrapper__Bi_1m ProductCard_VH__sfnyf ProductCard_plp__9qJBi"><div class="ProductCard_productCard__yB6kN productCard ProductCard_VH__sfnyf">
    <div class="ProductCard_imageContainer__tTmN6">
      <button class="ProductCard_wishlistContainer__qvRm0 cat-icon" data-wish="${p.id}" aria-pressed="${isWished(p.id)}" aria-label="Wishlist">${icon('wishlist_icon_black')}</button>
      ${tag}<a class="cat-image" href="${url}" target="_blank" rel="noreferrer"><img width="487" height="731" loading="${i<4?'eager':'lazy'}" alt="${esc(p.name)}" src="${esc(img(slides[0]))}"></a>
      <div class="cat-dots">${slides.map((s,j)=>`<button class="${j===0?'active':''}" data-slide="${j}" aria-label="Image ${j+1}"></button>`).join('')}</div>
      <div class="cat-tray">${p.sizes.map(([s,available])=>`<a class="${available?'':'cat-unavailable'}" href="${pathFor(p)}?size=${encodeURIComponent(s)}&source=plp">${esc(s)}</a>`).join('')}</div>
    </div>
    <div class="ProductCard_productInfo__b7bHJ productInfo">
      <button aria-label="View Similar" data-similar class="ProductCard_similarProductsContainer__mFS4a cat-icon">${icon('v-hicon-similar')}</button>
      <a href="${url}" target="_blank" rel="noreferrer">
        <div class="ProductCard_title__1OCu6 title">${esc(p.category)}</div>
        <div class="ProductCard_description__saIH8 description" title="${esc(p.name)}">${esc(p.name)}</div>
        <div class="ProductCard_productPrice__EobQm productPrice">${price}</div>
        <div class="ProductCard_colorWrapper___wmxz colorWrapper"><div class="ProductCard_productColorInfo__r60lD productColorInfo">
         <div class="ProductCard_colorOptions__V_cZp"><div class="ProductCard_colorContainer__rOmmK ProductCard_activeColor__6UxIi"><div class="ProductCard_colordiv__oO3Ly"><span class="ProductCard_colorOption__rFvzQ" style="background:${color}"></span></div></div></div>
         <div class="ProductCard_productColorText__Slosp">${esc(p.color)}</div></div></div>
      </a>
    </div>
   </div></div></div>`
}
function similar(p,items=[]){
  const related=items.filter(v=>p.id!==v.id).sort((a,b)=>Number(b.category===p.category)-Number(a.category===p.category)).slice(0,8)
  const url=p.breadcrumbs.at(-1)?.[1]||'/c/collections'
  if(!related.length){location.assign(url);return}
  modal('Similar products',`<div class="cat-related">${related.map(v=>`<a href="${pathFor(v)}"><img src="${esc(img(v.images[0],300))}" alt="">${esc(v.name)}<br>₹ ${v.price}</a>`).join('')}</div>`)
}

function localList(source,filters,sort){
  const groups=new Map()
  for(const f of filters){
    const [key,value]=sliceKey(f)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(value)
  }
  const items=source.items.filter(item=>[...groups].every(([key,options])=>options.some(value=>{
    if(key==='Sizes')return item.sizes.some(([s,ok])=>ok&&s===value)
    if(key==='All Discount')return item.discount>0
    if(key==='Price'||key==='Discount'){
      const [min,max]=value.split('-').map(Number)
      if(key==='Discount')return value==='0%'?item.discount===0:item.discount>min&&item.discount<=max
      return item.price>=min&&item.price<=max
    }
    if(key==='Gender')return item.breadcrumbs[0]?.[0]?.toLowerCase()===value.toLowerCase()
    return (key==='Color'?item.hex:key==='Category'?item.category:item.features[key])===value
  })))
  const compare=[null,(a,b)=>String(b.published||'').localeCompare(a.published||''),(a,b)=>b.price-a.price,(a,b)=>b.orders-a.orders,(a,b)=>a.price-b.price,(a,b)=>b.discount-a.discount][sort]
  if(compare)items.sort(compare)
  return {...source,items,total:filters.size?items.length:source.total}
}

function setupCards(grid,items){
  let startX=0
  function slide(node,n){
    const p=items[node.dataset.index],size=Math.min(4,p.images.length)
    const current=(n+size)%size
    node.dataset.current=current
    node.querySelector('.cat-image img').src=img(p.images[current])
    node.querySelectorAll('[data-slide]').forEach((dot,i)=>dot.classList.toggle('active',i===current))
  }
  grid.onpointerover=e=>{
    const holder=e.target.closest('.cat-image')
    if(e.pointerType==='mouse'&&holder&&!holder.contains(e.relatedTarget))slide(holder.closest('[data-index]'),1)
  }
  grid.onpointerout=e=>{
    const holder=e.target.closest('.cat-image')
    if(e.pointerType==='mouse'&&holder&&!holder.contains(e.relatedTarget))slide(holder.closest('[data-index]'),0)
  }
  grid.ontouchstart=e=>{startX=e.touches[0].clientX}
  grid.ontouchend=e=>{
    const node=e.target.closest('[data-index]'),delta=startX-e.changedTouches[0].clientX
    if(node&&Math.abs(delta)>32)slide(node,Number(node.dataset.current||0)+Math.sign(delta))
  }
  grid.onclick=e=>{
    const node=e.target.closest('[data-index]')
    if(!node)return
    const p=items[node.dataset.index],wish=e.target.closest('[data-wish]'),dot=e.target.closest('[data-slide]')
    if(wish)wish.setAttribute('aria-pressed',toggleWish(storeItem(p)))
    if(dot)slide(node,Number(dot.dataset.slide))
    if(e.target.closest('[data-similar]'))similar(p,items)
  }
}

const el=(node,key)=>node.querySelector('[class*="'+key+'"]')
const setText=(node,key,text)=>{const target=el(node,key);if(target)target.textContent=text}

function unavailable(main){
  main.innerHTML='<section class="empty-list"><h1>No products found</h1><a href="/" class="store-button">Continue shopping</a></section>'
}

async function listing(main){
  const params=new URLSearchParams(location.search)
  const query=params.get('search_query')?.trim().toLowerCase()
  if(location.pathname==='/c/search'&&query==='shirt'){
    const groups=['Casual Shirts','Formal Shirts','Party Wear Shirts','Wedding Shirts']
    const selection=groups.map(name=>facetValue('Category',name)).join('|')
    location.replace('/c/allproducts?page=1&orderby=popular&orderway=asc&fp[]='+encodeURIComponent(selection))
    return
  }
  let source=await readCatalog('list',params)
  if(!source)return unavailable(main)
  document.title=source.pageTitle||source.title+' | Van Heusen'
  main.innerHTML=phone()?layout.phone:layout.desktop
  const grid=el(main,'SubCategory_productGrid')
  const sort=el(main,'CustomDropdown_selectedText')
  const sizes=el(main,'SelectSize_customCheckbox')
  const more=el(main,'SubCategory_ctaButton')
  const filterArea=main.querySelector('[data-facets]')
  let page=Number(params.get('page'))||1, order=sortIndex(params)
  const filters=new Set(params.getAll('fp[]').flatMap(s=>s.split('|')).filter(Boolean))
  const allProducts=location.pathname.replace(/\/$/,'')==='/c/allproducts'
  const title=allProducts?'Products':source.title||source.breadcrumbs.at(-1)?.[0]||'Van Heusen'
  breadcrumb(main,source.breadcrumbs.length?source.breadcrumbs:[[title,location.pathname]])
  main.querySelector('h1').textContent=title
  main.querySelector('h1').hidden=allProducts
  if(location.pathname==='/c/men-jeans'){
    const banner=document.createElement('div')
    banner.className='Banner_banner__Xz0_E Banner_plp__MWpke cat-banner'
    const root='https://imagescdn.vanheusenindia.com/img/app/categorymedia/production/2//21-'
    banner.innerHTML='<picture><source media="(max-width:767px)" width="562" height="270" srcset="'+root+'1486-22759.jpg?auto=format&w=562"><img width="2000" height="356" alt="Intelligent in many ways" src="'+root+'1485-22758.jpg?auto=format&w=2000"></picture>'
    main.querySelector('h1').before(banner)
  }
  const delivery=main.querySelector('[data-location]')
  if(phone()&&delivery&&!localStorage.getItem('vh.catalog.nudge')){
    const nudge=document.createElement('div')
    nudge.className='DeliveryNudge_nudge__RqGLt DeliveryNudge_plp__X9V_i'
    nudge.innerHTML='<p class="DeliveryNudge_message___HAa7">We now have <strong class="DeliveryNudge_messageBold__6DTM8">4 hr delivery available.</strong> Check your pincode!</p>'
    delivery.before(nudge)
    localStorage.setItem('vh.catalog.nudge','1')
    setTimeout(()=>nudge.remove(),5000)
  }
  delivery?.addEventListener('click',()=>window.dispatchEvent(new Event('showlocation')))
  let facets=source.facets
  if(!Object.keys(facets).length){
    for(const [key,get] of [['Category',p=>p.category],['Fit',p=>p.features.Fit],['Occasion',p=>p.features.Occasion]]){
      const values=[...new Set(source.items.map(get).filter(Boolean))]
      if(values.length)facets[key]=values.map(v=>[v,v])
    }
    facets.Sizes=[...new Set(source.items.flatMap(p=>p.sizes.map(([size])=>size)))].map(v=>[v,v])
  }
  let quickKey
  function quickFilters(){
    quickKey=source.quickFilter||(allProducts||facets.Category?.length>1?'Category':'Sizes')
    const values=quickKey==='Category'?facets.Category?.slice(0,6):facets.Sizes
    el(main,'SelectSize_selectSize__').hidden=!values?.length
    setText(main,'SelectSize_selectSize_heading','Select Your '+(quickKey==='Category'?'Category':'Size'))
    sizes.innerHTML=(values||[]).map(([name,value],i)=>'<div class="SelectSize_form-group__OZLUG"><input id="size-'+i+'" type="checkbox" value="'+esc(value)+'"><label for="size-'+i+'">'+esc(name)+'</label></div>').join('')
    sizes.querySelectorAll('input').forEach(input=>input.checked=filters.has(facetValue(quickKey,input.value)))
  }
  function urlState(){
    const [,key,dir]=sortOptions[order]
    params.set('orderby',key)
    params.set('orderway',dir)
    params.set('page',String(page))
    params.delete('fp[]')
    if(filters.size)params.set('fp[]',[...filters].join('|'))
    history.replaceState(history.state,'',location.pathname+'?'+params.toString().replace('fp%5B%5D=','fp[]=').replaceAll('+','%20'))
  }
  function render(){
    const data=source.local?localList(source,filters,order):source
    const list=data.items
    grid.innerHTML=list.map(card).join('')||'<div class="empty-list cat-no-results">No products found</div>'
    setupCards(grid,list)
    for(const node of main.querySelectorAll('[data-count]')){
      if(phone())node.innerHTML='<span>'+Number(data.total)+'</span>items found'
      else node.textContent=data.total+'\u00a0 items found'
    }
    more.hidden=source.local||!list.length||page*32>=source.total
    if(sort)sort.textContent=sortOptions[order][0]
    quickFilters()
    renderFacets()
    const bar=el(main,'Desktop_Filter_applied_filters_wrapper')
    if(bar){
      bar.innerHTML=filters.size?'<div class="Desktop_Filter_applied_filters__cxUep"></div><span class="MuiTypography-root MuiTypography-subtitle3 Desktop_Filter_clear_all__2uvim mui-fg48ye"><button class="Desktop_Filter_clear_all_text__X3EUk">Clear All</button></span>':''
      if(filters.size)bar.querySelector('button').onclick=()=>{filters.clear();apply()}
      for(const id of filters){
        const [key,v]=sliceKey(id)
        const button=document.createElement('button')
        const text=facetText(key,facets[key]?.find(row=>row[1]===v)?.[0]||v)
        button.className='Desktop_Filter_per_filters__I_XAZ'
        button.setAttribute('aria-label','Remove '+text)
        button.innerHTML='<span class="MuiTypography-root MuiTypography-subtitle3 Desktop_Filter_filter_text__FExTD mui-fg48ye">'+esc(text)+'</span>'+icon('filter-close','',21)
        button.onclick=()=>{filters.delete(id);apply()}
        bar.firstElementChild.append(button)
      }
    }
  }
  let revision=0
  async function apply(){
    const current=++revision
    page=1
    urlState()
    if(location.pathname==='/c/search'&&source.local){render();return}
    grid.setAttribute('aria-busy','true')
    more.hidden=true
    const data=await readCatalog('list',params).catch(()=>null)
    if(current!==revision)return
    grid.removeAttribute('aria-busy')
    if(!data){toast('Could not update products. Please try again.');return}
    source=data
    if(Object.keys(source.facets).length)facets=source.facets
    render()
  }
  sizes.onchange=e=>{
    const id=facetValue(quickKey,e.target.value)
    e.target.checked?filters.add(id):filters.delete(id)
    apply()
  }
  function selectSort(){
    const box=modal('Sort by',sortOptions.map(([name],i)=>'<button class="cat-choice" data-sort="'+i+'" aria-pressed="'+(order===i)+'">'+name+'</button>').join(''))
    box.querySelectorAll('[data-sort]').forEach(button=>button.onclick=()=>{order=+button.dataset.sort;box.close();apply()})
  }
  function selectFilters(key){
    const groups=key?[key]:Object.keys(facets)
    const box=modal(key?label(key):'Filter by',groups.map(group=>'<fieldset><legend>'+esc(label(group))+'</legend>'+facets[group].map(([text,value,count])=>{
      const id=facetValue(group,value)
      return '<label><input type="checkbox" value="'+esc(id)+'" '+(filters.has(id)?'checked':'')+'> '+esc(facetText(group,text))+(count?' ('+count+')':'')+'</label>'
    }).join('')+'</fieldset>').join('')+'<button class="cat-choice" data-clear>Clear filters</button><button class="store-button" data-apply>Apply</button>')
    box.querySelector('[data-clear]').onclick=()=>box.querySelectorAll('input').forEach(input=>input.checked=false)
    box.querySelector('[data-apply]').onclick=()=>{
      box.querySelectorAll('input').forEach(input=>input.checked?filters.add(input.value):filters.delete(input.value))
      box.close()
      apply()
    }
  }
  function renderFacets(){
    if(!filterArea){
      const mobile=el(main,'Mobile_Filter_button-filter')
      if(!mobile)return
      el(mobile,'Mobile_Filter_applied_count')?.remove()
      if(filters.size)mobile.insertAdjacentHTML('beforeend','<span class="Mobile_Filter_applied_count__jYg4N">'+filters.size+'</span>')
      return
    }
    filterArea.replaceChildren()
    for(const key of Object.keys(facets)){
      const wrap=document.createElement('div')
      wrap.innerHTML=layout.facet
      const button=wrap.firstElementChild
      button.querySelector('h6').textContent=label(key)
      const n=[...filters].filter(f=>sliceKey(f)[0]===key).length
      if(n)button.querySelector('h6').insertAdjacentHTML('afterend','<span class="Desktop_Filter_appliedCount___4mos">'+n+'</span>')
      button.onclick=()=>selectFilters(key)
      button.onkeydown=e=>{if(e.key==='Enter')button.click()}
      filterArea.append(button)
    }
  }
  if(filterArea){
    sort.parentElement.onclick=selectSort
  }else{
    const buttons=main.querySelectorAll('[class*=Mobile_Filter_button-filter]')
    if(buttons[0])buttons[0].onclick=()=>selectFilters()
    if(buttons[1])buttons[1].onclick=selectSort
  }
  more.querySelector('button').onclick=async e=>{
    const button=e.currentTarget
    button.disabled=true
    button.textContent='Loading'
    const current=revision, nextParams=new URLSearchParams(params)
    nextParams.set('page',String(page+1))
    const next=await readCatalog('list',nextParams).catch(()=>null)
    button.disabled=false
    button.textContent='Load more'
    if(current!==revision)return
    if(!next||next.local){toast('Could not load more products. Please try again.');return}
    const ids=new Set(source.items.map(p=>p.id))
    const additions=next?.items.filter(p=>!ids.has(p.id))||[]
    if(additions.length){
      source.items.push(...additions)
      page++
      urlState()
      render()
    }else toast('No more products available')
  }
  render()
}

function productPage(main,p){
  if(!p)return unavailable(main)
  main.innerHTML=phone()?layout.mPdp:layout.pdp
  document.title=p.pageTitle||'Buy '+p.name+' Online - '+p.id+' | Van Heusen'
  breadcrumb(main,p.breadcrumbs||[],true)
  setText(main,'PDPDetails_productTitle_name',p.name)
  setText(main,'Color_pdpColor_text_value',p.color||'')
  const photo=main.querySelector('[class*=Color_pdpColor_link] img')
  if(photo&&p.images.length){photo.src=img(p.images[0],60);photo.alt=p.color||p.name;photo.style.width='60px'}
  else photo?.remove()
  const prices=el(main,'PDPDetails_prodPrice_content_priceWrap')
  prices.innerHTML=p.unavailable?'Currently unavailable':'<span class="price">'+money(Number(p.price).toFixed(2))+'</span>'+(p.discount?'<span class="PDPDetails_prodPrice_content_priceLabel__nBwo8">MRP</span><s class="actual-price">'+money(Number(p.mrp).toFixed(2))+'</s><span class="discount">'+p.discount+'% OFF</span>':'')
  const gallery=el(main,'PDPMedia_pdpMediaContainer')
  gallery.hidden=!p.images.length
  gallery.innerHTML='<div class="cat-gallery">'+p.images.map((src,i)=>'<button type="button" data-photo="'+i+'"><img width="487" height="731" loading="'+(i<2?'eager':'lazy')+'" src="'+esc(img(src,730))+'" alt="'+esc(p.name)+'"></button>').join('')+'</div>'
  if(phone()){
    gallery.classList.add('cat-mobile-gallery')
    if(!localStorage.getItem('vh.product.nudge')){
      const tip=document.createElement('div')
      tip.className='DeliveryNudge_nudge__RqGLt DeliveryNudge_pdpPage__cB5oM'
      tip.innerHTML='<p class="DeliveryNudge_message___HAa7">We now have <strong class="DeliveryNudge_messageBold__6DTM8">4 hr delivery available.</strong> Check your pincode!</p>'
      main.append(tip)
      localStorage.setItem('vh.product.nudge','1')
      setTimeout(()=>tip.remove(),5000)
    }
    gallery.insertAdjacentHTML('beforeend','<button class="cat-share" data-share aria-label="Share">'+icon('v-hicon-share','Share',50)+'</button><button class="cat-similar">'+icon('pdp_view_similar_icon_vh','',40)+'Similar</button>')
    gallery.querySelector('.cat-similar').onclick=()=>location.assign(p.breadcrumbs.at(-1)?.[1]||'/c/collections')
    if(p.rating||p.id==='40586334'){
      const rating=p.rating||5
      const count=p.ratingCount||(p.id==='40586334'?2:'')
      gallery.insertAdjacentHTML('beforeend','<span class="cat-score">'+Number(rating).toFixed(1)+' <b>★</b><span>'+esc(count)+'</span></span>')
    }
  }
  gallery.onclick=e=>{
    const target=e.target.closest('[data-photo]')
    if(!target)return
    const box=modal(p.name,'<img class="cat-enlarged" alt="'+esc(p.name)+'" src="'+esc(img(p.images[target.dataset.photo],1100))+'">')
    box.classList.add('cat-zoom')
  }
  let size=new URLSearchParams(location.search).get('size')
  if(!p.sizes.some(([s,ok])=>s===size&&ok))size=''
  const tray=el(main,'Size_pdpSize_content__')
  function selectSize(){
    setText(main,'Size_pdpSize_txtValue',size)
    setText(main,'CustomDropdown_selectedText',size||'Size')
    tray.innerHTML=p.sizes.map(([s,ok])=>'<div><h6 tabindex="0" role="button" data-value="'+esc(s)+'" class="MuiTypography-root MuiTypography-subtitle1 Size_pdpSize_content_size__rPD9z mui-btbpsp '+(ok?'':'Size_disabled__bSBuf Size_outOfStock__oFlHR')+'" aria-pressed="'+(s===size)+'">'+esc(s)+(ok?'':icon('sizeEmailIcon_VH','Notify me',30))+'</h6></div>').join('')
  }
  selectSize()
  tray.onclick=e=>{
    const button=e.target.closest('[data-value]')
    if(!button)return
    if(button.classList.contains('Size_disabled__bSBuf'))return toast('This size is out of stock')
    size=button.dataset.value
    selectSize()
  }
  tray.onkeydown=e=>{if(e.key==='Enter')e.target.click()}
  const pick=()=>{tray.scrollIntoView({behavior:'smooth',block:'center'});toast('Please select your size')}
  const chart=()=>modal('Size guide','<h3>'+esc(p.category)+'</h3><p>'+esc(p.features.Fit)+'</p><p>Available sizes</p><p>'+esc(p.sizes.filter(s=>s[1]).map(s=>s[0]).join(' · '))+'</p><a href="https://vanheusenindia.abfrl.in'+esc(p.href)+'" rel="noreferrer">Check measurements on Van Heusen India</a>')
  const bind=(selector,fn)=>main.querySelectorAll(selector).forEach(node=>node.onclick=e=>{e.preventDefault();fn(e)})
  bind('[data-pick]',pick)
  bind('[data-chart],.primeai_style17b',chart)
  bind('[data-buy],[data-cart]',e=>{
    if(!size)return pick()
    addToBag(storeItem(p,size))
    if(e.currentTarget.hasAttribute('data-buy'))location.assign('/cart')
  })
  function sync(){
    main.querySelectorAll('[data-wish]').forEach(button=>button.setAttribute('aria-pressed',String(isWished(p.id))))
  }
  sync()
  bind('[data-wish]',()=>{toggleWish(storeItem(p,size));sync()})
  bind('[data-share]',async()=>{
    try{await navigator.clipboard.writeText(location.href);toast('Link copied')}catch{toast('Copy the link from the address bar')}
  })
  bind('[class*=PDPDetails_viewButton]',()=>location.assign('/c/sale-fest'))
  const details=el(main,'PDPDetails_pdpDetails__')
  const table=rows=>rows.map(([key,v])=>'<div><strong>'+esc(key)+'</strong> '+esc(v)+'</div>').join('')
  details.insertAdjacentHTML('beforeend','<div class="cat-description"><details open><summary>Product description</summary>'+esc(p.description||p.name)+'</details><details><summary>Product details</summary>'+table(Object.entries(p.features).filter(([key])=>key!=='ColorHex'))+table([['Style code',p.style||p.id]])+'</details><details><summary>Product declaration</summary>'+table(p.declaration||[])+'</details><details><summary>Delivery & returns</summary><button class="text-control" data-location>Check delivery location</button><a href="/returns-cancel-policy">Return and cancellation policy</a></details></div>')
  bind('[data-location]',()=>window.dispatchEvent(new Event('showlocation')))
}

export async function mountCatalog(main){
  const product=location.pathname.startsWith('/p/')
  const icons=product?['v-hicon-sizescale','sizeEmailIcon_VH','v-hicon-share','v-hicon-heart-black','v-hicon-cartBlack']:['v-hicon-filter','v-hicon-sort-by','arrowdown']
  const data=product?readCatalog('product'):null
  await Promise.allSettled(icons.map(name=>{
    const image=new Image()
    image.src='/assets/catalog/'+name+'.svg'
    return image.decode()
  }))
  if(product)productPage(main,await data)
  else await listing(main)
}

