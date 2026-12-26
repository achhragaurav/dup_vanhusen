import {isWished, toggleWish, toast} from './store.js'

const source = 'https://vanheusenindia.abfrl.in'
const folder = '/data/pages/'
const one = (node,selector) => node.querySelector(selector)
const all = (node,selector) => [...node.querySelectorAll(selector)]
const file = async name => (await fetch(folder+name+'.json')).json()
const go = href => location.assign(href)
const looks = {19023:'grey',19025:'business',19024:'executive',19217:'structured'}
const lookOrder = [19023,19025,19024,19217]
const paths = {
  '/privacy-policy':'privacy-policy','/privacypolicy':'privacy-policy',
  '/contactus':'contact', '/faq':'faq', '/faqdetail':'faqdetail',
  '/shipping-policy':'shipping', '/returns-cancel-policy':'returns',
  '/terms-and-conditions-for-membership-program':'membership',
  '/terms-and-conditions/refer-earn':'refer', '/lookbook':'lookbook',
  '/sale/suit-store':'suits', '/sale/suit-style-guide':'suitguide',
  '/sale/handbags':'handbags', '/storelocator':'stores', '/storelocator/details':'store'
}
const names = ['Order and Payment','Order Tracking','Refunds, Returns & Exchange','Miscellaneous']
const iconNames = ['orderdelivered','outfordelivery','orderreturn','loyality_vh']
const query = key => new URLSearchParams(location.search).get(key)
const viewLook = index => '/lookbook/view?uid='+lookOrder[index]

function panelState(item,open,animate=true) {
  const trigger=one(item,':scope > h3 button')
  const body=one(item,':scope > .MuiCollapse-root')
  if(!trigger||!body)return
  const before=body.getBoundingClientRect().height
  trigger.setAttribute('aria-expanded',String(open))
  for(const node of [item,trigger,...all(trigger,'span')])node.classList.toggle('Mui-expanded',open)
  body.classList.toggle('MuiCollapse-entered',open)
  body.classList.toggle('MuiCollapse-hidden',!open)
  body.inert=!open
  body.style.transition='none'
  body.style.overflow='hidden'
  body.style.visibility='visible'
  body.style.height=before+'px'
  const height=body.scrollHeight
  const finish=()=>{
    body.style.height=open?'auto':'0px'
    body.style.visibility=open?'visible':'hidden'
    body.style.overflow=open?'visible':'hidden'
  }
  clearTimeout(item.collapseTimer)
  if(!animate)return finish()
  const factor=height/36
  const duration=Math.round((4+15*Math.pow(factor,.25)+factor/5)*10)
  body.getBoundingClientRect()
  body.style.transition='height '+duration+'ms cubic-bezier(.4,0,.2,1)'
  body.style.height=(open?height:0)+'px'
  item.collapseTimer=setTimeout(finish,duration+20)
}

async function help(main,detail) {
  const icons=await file('icons')
  const tabs=all(main,'[data-category]')
  const panels=all(main,'[data-answers]')
  const mobile=tabs[0]?.classList.contains('MuiAccordion-root')
  const activate=(index,animate=true)=>{
    tabs.forEach((tab,i)=>{
      const selected=i===index
      const target=one(tab,mobile?'[class*=QuestionAnswer_btnsummary]':'[class*=QuestionAnswer_helpCategory]')
      target?.classList.toggle('QuestionAnswer_selectedtabcss__y7LbM',selected)
      const icon=one(tab,'img')
      const src=icons[iconNames[i]+(selected?'_white':'')+'.svg']
      if(icon&&src) icon.src=src
      tab.setAttribute('aria-selected',String(selected))
      if(mobile){
        const arrow=one(tab,'.MuiAccordionSummary-expandIconWrapper img')
        if(arrow)arrow.src=icons[selected?'arrowdown_white.svg':'arrowdown.svg']
        panelState(tab,selected,animate)
      }else if(panels[i])panels[i].hidden=!selected
    })
  }
  tabs.forEach((tab,i)=>{
    const target=mobile?one(tab,':scope > h3 button'):tab
    target.addEventListener('click',()=>activate(mobile&&tab.classList.contains('Mui-expanded')?-1:i))
  })
  for(const panel of panels){
    const items=all(panel,':scope > .MuiAccordion-root')
    for(const item of items){
      one(item,'button').addEventListener('click',()=>{
        const expand=!item.classList.contains('Mui-expanded')
        for(const el of items)if(el===item||el.classList.contains('Mui-expanded'))panelState(el,el===item&&expand)
      })
    }
  }
  one(main,'[class*=QuestionAnswer_buttonback]')?.addEventListener('click',()=>go('/faq'))
  const dropdown=one(main,'[class*=CustomDropdown_selectedText]')
  if(dropdown){
    const menu=document.createElement('div')
    menu.className='vh-help-options'
    menu.hidden=true
    dropdown.parentElement.append(menu)
    names.forEach((name,index)=>{
      const option=document.createElement('button')
      option.type='button'
      option.textContent=name
      option.onclick=()=>{
        dropdown.textContent=name
        menu.hidden=true
        activate(index)
        tabs[index].scrollIntoView({behavior:'smooth',block:'center'})
      }
      menu.append(option)
    })
    dropdown.onclick=()=>menu.hidden=!menu.hidden
    main.addEventListener('click',e=>{if(!dropdown.parentElement.contains(e.target))menu.hidden=true})
    dropdown.onkeydown=e=>{if(e.key==='Escape')menu.hidden=true}
  }
  const uid=query('uid')
  if(!detail)return
  if(!uid){
    activate(0,false)
    const items=all(panels[0],':scope > .MuiAccordion-root')
    items.forEach((item,i)=>panelState(item,i===0,false))
    return
  }
  const normalize=s=>s.toLowerCase().replace(/and|[^a-z0-9]/g,'')
  const matches=all(main,'[class*=QuestionAnswer_summary]').find(b=>normalize(b.textContent)===normalize(uid))
  const group=matches?.closest('[data-answers]')?.dataset.answers
  const index=group===undefined?names.findIndex(n=>normalize(n)===normalize(uid)):Number(group)
  if(index>=0)activate(index,false)
  if(matches){
    const target=matches.closest('.MuiAccordion-root')
    for(const item of all(panels[index],':scope > .MuiAccordion-root'))panelState(item,item===target,false)
    requestAnimationFrame(()=>target.scrollIntoView({block:'center'}))
  }
}

async function faq(main){
  const questions=await file('questions')
  const navigate=text=>go('/faqdetail?uid='+encodeURIComponent(text))
  const rows=all(main,'[class*=FAQ_questioncontainer]')
  all(main,'a[role=button]').forEach(a=>a.onclick=()=>{
    const value=a.textContent.trim()
    navigate(value.toLowerCase()==='see more'?names[rows.indexOf(a.parentElement)]:value)
  })
  const input=one(main,'input')
  const menu=document.createElement('div')
  menu.className='vh-help-options'
  menu.hidden=true
  input.parentElement.append(menu)
  input.setAttribute('autocomplete','off')
  const choose=()=>{
    const item=menu.querySelector('button')
    if(item)item.click()
    else if(input.value.trim())toast('No questions found')
    else input.focus()
  }
  input.oninput=()=>{
    const text=input.value.trim().toLowerCase()
    menu.replaceChildren()
    menu.hidden=!text
    if(!text)return
    const found=questions.filter(q=>q.toLowerCase().includes(text))
    for(const q of found){
      const button=document.createElement('button')
      button.textContent=q
      button.onclick=()=>navigate(q)
      menu.append(button)
    }
    if(!found.length)menu.textContent='No questions found'
  }
  input.onkeydown=e=>{
    if(e.key==='Enter')choose()
    if(e.key==='Escape')menu.hidden=true
    if(e.key==='ArrowDown')menu.querySelector('button')?.focus()
  }
  one(input.parentElement,'img').onclick=choose
  main.addEventListener('click',e=>{if(!input.parentElement.contains(e.target))menu.hidden=true})
}

function product(card) {
  const link=one(card,'a[href*="/p/"]')
  if(!link)return
  const href=link.pathname
  const id=href.match(/-(\d+)\.html/)?.[1]
  const name=one(card,'[class*=ProductCard_description]')?.textContent.trim()
  const type=one(card,'[class*=ProductCard_title]')?.textContent.trim()
  const image=one(card,'[class*=ProductCard_imageCarousel] img')?.src
  const amounts=[...card.textContent.matchAll(/₹\s*([\d,]+)/g)].map(m=>Number(m[1].replaceAll(',','')))
  const [mrp,price=mrp]=amounts
  return {id,name,type,href,image,mrp,price,images:[image]}
}
function campaigns(main) {
  all(main,'[data-link]').forEach(node=>{
    const button=node.closest('[role=button]')||node
    button.addEventListener('click',()=>go(node.dataset.link))
  })
  const cards=all(main,'[class*=ProductCard_productCardWrapper]')
  for(const card of cards){
    const item=product(card)
    if(!item?.id)continue
    const heart=one(card,'[class*=ProductCard_wishlistContainer]')
    if(heart){
      heart.classList.toggle('vh-wished',isWished(item.id))
      heart.onclick=e=>{
        e.stopPropagation()
        e.preventDefault()
        heart.classList.toggle('vh-wished',toggleWish(item))
      }
    }
    card.addEventListener('click',e=>{if(!e.target.closest('a'))go(item.href)})
  }
  for(const share of all(main,'[class*=Share_shareIcon__]')){
    share.onclick=async e=>{
      e.stopPropagation()
      const url=new URL(share.closest('[data-link]')?.dataset.link||location.href,location.origin).href
      try{
        if(navigator.share)await navigator.share({url})
        else{await navigator.clipboard.writeText(url);toast('Link copied')}
      }catch(error){if(error.name!=='AbortError')toast('Copy the link from your address bar')}
    }
  }
  for(const slider of all(main,'[data-slider]')){
    if(!window.Swiper)continue
    new window.Swiper(slider,{
      ...JSON.parse(slider.dataset.slider),
      navigation:{nextEl:one(slider,':scope > .swiper-button-next'),prevEl:one(slider,':scope > .swiper-button-prev')},
      pagination:{el:one(slider,':scope > .swiper-pagination'),clickable:true}
    })
  }
  const look=one(main,'[data-look]')
  if(!look)return
  const idx=Number(look.dataset.look)
  const change=n=>{if(lookOrder[n])go(viewLook(n))}
  one(look,'.swiper-button-prev')?.addEventListener('click',()=>change(idx-1))
  one(look,'.swiper-button-next')?.addEventListener('click',()=>change(idx+1))
  let x
  look.addEventListener('touchstart',e=>x=e.touches[0].clientX,{passive:true})
  look.addEventListener('touchend',e=>{
    const delta=x-e.changedTouches[0].clientX
    if(Math.abs(delta)>65)change(idx+Math.sign(delta))
  },{passive:true})
  const wishlist=one(look,'[class*=LookBookPage_wishlist_btn]')
  wishlist?.addEventListener('click',()=>{
    const items=all(look,'[class*=ProductCard_productCardWrapper]').slice(0,idx===3?1:2).map(product).filter(p=>p?.id)
    const allSaved=items.every(p=>isWished(p.id))
    for(const item of items)if(allSaved||!isWished(item.id))toggleWish(item)
    for(const card of cards)one(card,'[class*=ProductCard_wishlistContainer]')?.classList.toggle('vh-wished',isWished(product(card)?.id))
  })
}

export async function mountPages(main){
  const path=location.pathname.replace(/\/+$/,'')
  const width=matchMedia('(max-width: 767px)').matches?375:1440
  if(path==='/blog'||path.startsWith('/blog/'))return blog(main,width,path)
  if(['/terms-and-conditions','/termsandconditions'].includes(path))return go('https://www.content.abfrl.in/terms-and-conditions-of-use')
  const name=path.startsWith('/lookbook/view')?looks[query('uid')]||'lookbook':paths[path]
  if(!name)return go('/')
  const response=await fetch(folder+name+'-'+width+'.html')
  if(!response.ok)throw new Error('Page content unavailable')
  const template=document.createElement('template')
  template.innerHTML=await response.text()
  if(name==='contact'||name==='faq'){
    await Promise.allSettled(['16px "Bebas Neue"','400 16px Heebo','500 16px Heebo'].map(spec=>document.fonts.load(spec)))
  }
  // Resolve intrinsic dimensions before inserting banners with auto height.
  const firstImages=all(template.content,'img[src^="/assets/"]').slice(0,10)
  await Promise.allSettled(firstImages.map(node=>{
    const photo=new Image()
    photo.src=node.getAttribute('src')
    return photo.decode().then(()=>{
      node.loading='eager'
      if(photo.naturalWidth&&photo.naturalHeight){
        node.style.aspectRatio=photo.naturalWidth+' / '+photo.naturalHeight
        if(node.style.width==='auto')node.style.width=photo.naturalWidth+'px'
      }
    })
  }))
  main.dataset.section=name
  // HTML parsing closes a paragraph before a nested list or block. Restore
  // the typography wrapper present in the hydrated policy pages.
  for(const paragraph of template.content.querySelectorAll('[class*=TermsConditions_] p:empty,p[class*=QuestionAnswer_answer__]:empty')){
    const block=paragraph.nextElementSibling
    if(block?.matches('div,ol,ul')&&paragraph.className){
      const wrap=document.createElement('div')
      wrap.className=paragraph.className
      paragraph.replaceWith(wrap)
      wrap.append(block)
    }
  }
  main.replaceChildren(template.content)
  main.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role=button]:not(button):not(a[href])')){
      e.preventDefault()
      e.target.click()
    }
  })
  if(name==='contact'||name==='faqdetail')return help(main,name==='faqdetail')
  if(name==='faq')return faq(main)
  if(name==='stores')return storeLocator(main)
  if(name==='store')return storeDetail(main)
  campaigns(main)
}

function blog(main,width,path){
  if(path!=='/blog')return go(source+path+'/')
  main.dataset.section='blog'
  const frame=document.createElement('iframe')
  frame.title='Van Heusen Blog'
  frame.src=folder+'blog-'+width+'.html'
  main.replaceChildren(frame)
}

async function storeLocator(main){
  const [stores,directory]=await Promise.all([file('stores'),fetch('/data/routes.json').then(r=>r.json())])
  const input=one(main,'input:not([type=checkbox])')
  const list=one(main,'[class*=StoreLocator_locationContainer]')
  const count=one(main,'[class*=StoreLocator_storesCount]')
  const map=one(main,'.store-map')
  const checks=all(main,'input[type=checkbox]')
  const filters=one(main,'[class*=StoreLocator_filters]')
  const options=one(main,'[class*=StoreLocator_Container__]')
  const route=s=>'/storelocator/details?id='+s.id+'&pin='+s.pin
  function showMap(term){
    if(!map)return
    const frame=document.createElement('iframe')
    frame.loading='lazy'
    frame.title='Van Heusen stores'
    frame.referrerPolicy='no-referrer'
    frame.src='https://maps.google.com/maps?q='+encodeURIComponent('Van Heusen '+term)+'&output=embed'
    map.replaceChildren(frame)
  }
  let timer
  function update(){
    const term=input.value.trim().toLowerCase().replace('bangalore','bengaluru')
    const chosen=checks.filter(n=>n.checked).map(n=>n.id)
    const selected=stores.filter(s=>{
      if(!term||!([s.city,s.pin,s.address,s.name].join(' ').toLowerCase().includes(term)))return false
      if(chosen.includes('Express Delivery')&&!s.express||chosen.includes('Alteration')&&!s.alteration)return false
      return !s.gender||!checks.slice(0,4).some(n=>n.checked)||chosen.includes(s.gender)
    })
    list.replaceChildren()
    const matches=selected.map(s=>[route(s),s.name,s.address])
    if(/^\d{6}$/.test(term)&&!matches.length){
      for(const href of directory.stores.filter(h=>h.endsWith('pin='+term)))matches.push([href,'Van Heusen · '+term,'View store details'])
    }
    count.textContent=matches.length+' stores found'
    for(const [href,name,address] of matches){
      const link=document.createElement('a')
      link.href=href
      link.className='store-choice'
      const heading=document.createElement('strong')
      heading.textContent=name
      link.append(heading,document.createTextNode(address))
      list.append(link)
    }
    if(term&&!matches.length){
      const note=document.createElement('p')
      note.className='store-note'
      note.textContent='No local results. Try a six-digit PIN code or another city.'
      list.append(note)
    }
    clearTimeout(timer)
    if(matches.length)timer=setTimeout(()=>showMap(selected[0]?.city||term),600)
  }
  input.disabled=false
  input.readOnly=false
  input.oninput=update
  input.onkeydown=e=>{if(e.key==='Enter')list.querySelector('a')?.click()}
  for(const node of checks)node.onchange=update
  one(main,'[class*=StoreLocator_clearFilters]').onclick=()=>{checks.forEach(n=>n.checked=false);update()}
  if(options&&filters){
    filters.onclick=()=>{
      options.hidden=!options.hidden
      filters.setAttribute('aria-expanded',String(!options.hidden))
    }
  }
  input.value=query('pin')||query('city')||''
  update()
  showMap('India')
}

async function storeDetail(main){
  const id=query('id'),pin=query('pin')
  const stores=await file('stores')
  let store=stores.find(s=>String(s.id)===id)
  if(!store){
    main.style.visibility='hidden'
    const response=await fetch('/api/store?'+new URLSearchParams({id,pin}))
    if(response.ok)store=await response.json()
    main.style.visibility=''
  }
  if(!store){
    main.innerHTML='<div class="empty-list"><h1>Store details unavailable</h1><a class="store-button" href="/storelocator">Find a store</a></div>'
    return
  }
  const part=name=>one(main,'[class*=StoreDetails_'+name+']')
  part('storeName').textContent=store.name
  part('address__').textContent=store.address
  const dest=one(main,'[class*=StoreDetails_addressText] span')
  if(dest)dest.textContent=store.address
  for(const link of all(main,'[class*=StoreDetails_tel]')){
    link.textContent=store.phone||''
    link.href='tel:'+(store.phone||'').replaceAll(' ','')
  }
  if(!store.express)part('services__')?.remove()
  const inputs=all(main,'input')
  const call=part('callBtn')
  if(call)call.onclick=()=>toast(/^[6-9]\d{9}$/.test(inputs[0].value)?'Callbacks are unavailable in this local preview. Please call the store directly.':'Enter a valid mobile number')
  const directions=part('directionBtn')
  if(directions)directions.onclick=()=>go('https://www.google.com/maps/dir/?api=1&'+new URLSearchParams({origin:inputs.at(-1).value,destination:store.address}))
}
