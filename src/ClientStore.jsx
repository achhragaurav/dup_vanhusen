'use client';

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import {mountShell} from '../public/shell';
import {toast} from '../public/store';
import Home from './Home';
import Basket from './Basket';
import {restoreElements} from './markup';
import Swiper from 'swiper/bundle';

const small='(max-width: 640px)';
function listen(listener) {
  const query=window.matchMedia(small);
  query.addEventListener('change',listener);
  return ()=>query.removeEventListener('change',listener);
}
const matches=()=>window.matchMedia(small).matches;

function Header({data}) {
  const ref=useRef(null);
  useLayoutEffect(()=>{restoreElements(ref.current)},[data]);
  return <header ref={ref} className={data.className} dangerouslySetInnerHTML={{__html:data.markup}}/>;
}
function Footer({data}) {
  const ref=useRef(null);
  useLayoutEffect(()=>{restoreElements(ref.current)},[data]);
  return <footer ref={ref} className={data.className} dangerouslySetInnerHTML={{__html:data.markup}}/>;
}

function RoutedContent({kind}) {
  const root=useRef(null);
  useEffect(()=>{
    const node=root.current;
    let active=true,cleanup;
    async function mount(){
      if(kind==='account'){
        window.dispatchEvent(new Event('showlogin'));
        return;
      }
      const start=kind==='pages'
        ? (await import('../public/pages.js')).mountPages
        : (await import('../public/catalog.js')).mountCatalog;
      await document.fonts.ready;
      if(!active)return;
      cleanup=await start(node);
    }
    mount().catch(()=>{
      if(!active)return;
      node.setAttribute('aria-busy','false');
      node.classList.add('empty-list');
      node.textContent='We could not load this page. ';
      const link=document.createElement('a');
      link.href=location.href;
      link.textContent='Try again';
      node.append(link);
    });
    return ()=>{active=false;if(typeof cleanup==='function')cleanup()};
  },[kind]);
  return <main ref={root} className="application-wrapper vanhuesen">
    {kind==='account'&&<div className="empty-list">
      <button type="button" className="store-button" onClick={()=>window.dispatchEvent(new Event('showlogin'))}>Log in / Sign up</button>
    </div>}
  </main>;
}

export default function ClientStore({kind,initialMobile,shells,home,assets}){
  const isMobile=useSyncExternalStore(listen,matches,()=>initialMobile);
  const variant=isMobile?'mobile':'desktop';
  const data=shells[variant];
  useLayoutEffect(()=>{
    window.Swiper=Swiper;
    window.assetUrl=url=>assets[url]||url;
    return mountShell();
  },[data,assets]);
  useEffect(()=>{
    const offline=()=>toast('You are offline. Please check your internet connection.');
    window.addEventListener('offline',offline);
    return ()=>window.removeEventListener('offline',offline);
  },[]);
  return <>
    <Header key={'header'+variant} data={data.header}/>
    {kind==='home'?<Home key={variant} data={home[variant]}/>:
      kind==='basket'?<Basket mobile={isMobile}/>:<RoutedContent key={kind+variant} kind={kind}/>}
    <div><div id="consent-banner"/><div id="teconsent"/></div>
    <Footer key={'footer'+variant} data={data.footer}/>
    <template id="login" dangerouslySetInnerHTML={{__html:data.login}}/>
  </>;
}
