'use client';

import {useLayoutEffect, useRef, useState} from 'react';
import Swiper from 'swiper';
import {A11y,Autoplay,Navigation,Pagination,Scrollbar} from 'swiper/modules';
import {isWished,toggleWish,toast} from '../public/store';
import {restoreElements} from './markup';

function mountRail(node) {
  const hero=node.classList.contains('Carousel_homePageHeroCarousel__Zi5iE');
  const discover=node.classList.contains('exploreCollectionSlide');
  const looks=node.classList.contains('ShopLook_mobileSwiperLook__9JupQ');
  const select=selector=>node.querySelector(':scope > '+selector);
  const params=hero?{
    loop:true,speed:2000,slidesPerView:1,autoplay:{delay:7000,disableOnInteraction:true}
  }:discover?{
    speed:500,slidesPerView:1.15,watchSlidesProgress:true,
    breakpoints:{320:{slidesPerView:1.15},640:{slidesPerView:2.5},1024:{slidesPerView:3.2}}
  }:looks?{
    speed:300,slidesPerView:1.5,spaceBetween:10
  }:{
    speed:300,slidesPerView:1.5,
    breakpoints:{360:{slidesPerView:1.5},550:{slidesPerView:2},740:{slidesPerView:3.5},1200:{slidesPerView:3.5}}
  };
  const pagination=select('.swiper-pagination');
  const scrollbar=select('.swiper-scrollbar');
  return new Swiper(node,{
    modules:[A11y,Navigation,Autoplay,Pagination,Scrollbar],...params,
    navigation:{prevEl:select('.swiper-button-prev'),nextEl:select('.swiper-button-next')},
    pagination:pagination?{el:pagination,clickable:true}:false,
    scrollbar:scrollbar?{el:scrollbar,draggable:true}:false,
    a11y:{enabled:true}
  });
}

function Hero({slides,arrow}){
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const swiper=mountRail(ref.current);
    return ()=>swiper.destroy(true,true);
  },[]);
  return <div><div ref={ref} className="swiper Carousel_bannerWrapper__8LvCb Carousel_hero-banner__yw7zj Carousel_VH__bAmiR Carousel_homePageHeroCarousel__Zi5iE">
    <div className="swiper-wrapper">
      {slides.map(({label,src,width,height,href},index)=>
        <div key={href} className="swiper-slide Carousel_bannerWrapper_item__K1YSD">
          <div className="Carousel_bannerWrapper_item_link__HXqA_">
            <div className="Carousel_link__QvRbZ" role="button" tabIndex={0} data-route={href} aria-label={label}>
              <div className="loadingAnimation Carousel_VH__bAmiR Carousel_imgAspectContainer__ZNkVy Carousel_hero-banner__yw7zj">
                <img alt={label} title={label} width={width} height={height} fetchPriority={index===0?'high':'low'}
                  decoding="async" src={src} className="Carousel_bannerWrapper_image__m3Eij"
                  style={{color:'transparent',maxWidth:'100%',width:'auto',height:'auto'}}/>
              </div>
            </div>
          </div>
        </div>)}
    </div>
    {['prev','next'].map(direction=><div key={direction} className={'swiper-button-'+direction}>
      <svg className="swiper-navigation-icon" width="11" height="20" viewBox="0 0 11 20" fill="none" aria-hidden="true">
        <path d={arrow} fill="currentColor"/>
      </svg>
    </div>)}
    <div className="swiper-pagination"/>
  </div></div>;
}

function cardProduct(card) {
  const text=selector=>card.querySelector(selector)?.textContent.trim()||'';
  return {
    id:card.dataset.product,href:card.querySelector('a[href]').getAttribute('href'),
    name:text('.description'),brand:'Van Heusen',color:text('[class*=productColorText]'),
    image:card.querySelector('[class*=Swiper_productSlide] img')?.src,
    price:Number(text('.price').replace(/[^\d.]/g,''))||0
  };
}

function bindCards(root) {
  const cards=[...root.querySelectorAll('[data-product]')];
  if(!cards.length)return ()=>{};
  const controller=new AbortController();
  const options={signal:controller.signal};
  function refresh(){
    for(const card of cards){
      const selected=isWished(card.dataset.product);
      const heart=card.querySelector('[class*=wishlistContainer]');
      heart?.setAttribute('aria-pressed',String(selected));
      heart?.setAttribute('aria-label',selected?'Remove from wishlist':'Add to wishlist');
    }
  }
  for(const card of cards){
    const heart=card.querySelector('[class*=wishlistContainer]');
    heart?.addEventListener('click',e=>{
      e.preventDefault();
      e.stopPropagation();
      toggleWish(cardProduct(card));
    },options);
    const image=card.querySelector('[class*=Swiper_productSlide] img');
    if(!image||!card.dataset.alternate)continue;
    const original=image.getAttribute('src');
    let timer;
    card.addEventListener('pointerenter',e=>{
      if(e.pointerType==='mouse')timer=setTimeout(()=>{image.src=card.dataset.alternate},350);
    },options);
    card.addEventListener('pointerleave',()=>{clearTimeout(timer);image.src=original},options);
    controller.signal.addEventListener('abort',()=>clearTimeout(timer));
  }
  window.addEventListener('storechange',refresh,options);
  refresh();
  return ()=>controller.abort();
}

function MerchandisingSection({markup,choose}){
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const root=ref.current;
    restoreElements(root);
    const sliders=Array.from(root.querySelectorAll('.swiper'),mountRail);
    const cleanup=bindCards(root);
    return ()=>{cleanup();sliders.forEach(slider=>slider.destroy(true,true))};
  },[markup]);
  function onClick(event){
    const button=event.target.closest('[class*=ProductCategories_buttonContainer] button');
    if(button&&choose)choose(button.textContent.trim()==='Women');
  }
  return <div ref={ref} onClick={onClick} dangerouslySetInnerHTML={{__html:markup}}/>;
}

function NewArrivals({men,women}){
  const [showWomen,setShowWomen]=useState(false);
  return <MerchandisingSection key={String(showWomen)} markup={showWomen?women:men} choose={setShowWomen}/>;
}

async function handleClick(event) {
  const target=event.target;
  const route=target.closest('[data-route]')?.dataset.route;
  if(route){location.assign(route);return}
  if(target.closest('[class*=ReferAndEarnUI_signUpButton]')){
    window.dispatchEvent(new Event('showlogin'));
    return;
  }
  const look=target.closest('[data-look]')?.dataset.look;
  if(!look)return;
  if(target.closest('[class*=Share_shareIcon]')){
    const url=new URL(look,location.origin).href;
    try {
      if(navigator.share)await navigator.share({url});
      else {await navigator.clipboard.writeText(url);toast('Link copied')}
    } catch(error){if(error.name!=='AbortError')toast('Unable to share this look.')}
  }else location.assign(look);
}

export default function Home({data}) {
  return <main className="application-wrapper vanhuesen" onClick={handleClick} onKeyDown={event=>{
    if((event.key==='Enter'||event.key===' ')&&event.target.matches('[role=button],[data-route]')){
      event.preventDefault();
      event.target.click();
    }
  }}>
    <h1 style={{display:'none'}}>Van Heusen</h1>
    <div className="homepage-container VH">
      <Hero slides={data.slides} arrow={data.arrow}/>
      {data.sections.map(section=>section.id===12?
        <NewArrivals key={section.id} men={section.markup} women={data.women}/>:
        <MerchandisingSection key={section.id} markup={section.markup}/>)}
    </div>
  </main>;
}
