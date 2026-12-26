'use client';

import {useLayoutEffect,useRef,useState} from 'react';
import {getBag,getWishes,changeQuantity,toggleWish,toast} from '../public/store';
import checkoutMobile from './generated/checkout-375.json';
import checkoutDesktop from './generated/checkout-1440.json';
import mobilePicks from '../public/data/cart-375.json';
import desktopPicks from '../public/data/cart-1440.json';
import accountMenu from './generated/account-menu.json';

const money=n=>'₹ '+Number(n).toLocaleString('en-IN');

function EmptyCheckout({mobile}){
  const go=event=>{
    const button=event.target.closest('[data-checkout]');
    if(!button)return;
    const action=button.dataset.checkout;
    if(!action||action==='shopping bag')location.assign('/cart');
    else if(action==='view details')toast('Your bag is empty. Total ₹ 0');
    else toast('Add items to your shopping bag before checkout.');
  };
  return <main className="empty-checkout">
    <link rel="stylesheet" href={'/data/pages/checkout-'+(mobile?375:1440)+'.css'}/>
    <div onClick={go} onKeyDown={event=>{
      if(event.target.matches('[role=button]')&&['Enter',' '].includes(event.key)){
        event.preventDefault();
        go(event);
      }
    }} dangerouslySetInnerHTML={{__html:(mobile?checkoutMobile:checkoutDesktop).markup}}/>
  </main>;
}

function EmptyBag({mobile}){
  const picks=mobile?mobilePicks:desktopPicks;
  const saved=getWishes();
  const rail=useRef(null);
  const [edges,setEdges]=useState({start:true,end:false});
  const move=dir=>rail.current.scrollBy({left:dir*rail.current.firstElementChild.getBoundingClientRect().width,behavior:'smooth'});
  return <main className="empty-bag">
    <section>
      <img width="140" height="140" alt="Shopping bag" src="https://imagescdn.vanheusenindia.com/img/app/brands/superapp/Icons/shopping_bag_icon.svg"/>
      <h2>Your shopping bag is empty</h2>
      <p>Start filling up your bag!</p>
      <a href="/">Continue Shopping</a>
    </section>
    <h3>{mobile?'Top Picks For You':'Best-Selling New Arrivals'}</h3>
    <div className="bag-carousel">
    <div ref={rail} className="bag-picks" onScroll={({currentTarget:n})=>setEdges({start:n.scrollLeft<1,end:n.scrollLeft+n.clientWidth>=n.scrollWidth-1})}>
      {picks.map(item=><article key={item.id}>
        <a href={item.href}>
          <img alt={item.name} src={item.image} width="487" height="731" loading="lazy"/>
          {item.tag&&<strong>{item.tag}</strong>}
          <small>{item.category}</small>
          <h4>{item.name}</h4>
          <s>{item.mrp}</s> ₹ {item.price} <span>{item.offer}</span>
          {item.color&&<small>{item.color}</small>}
        </a>
        <button type="button" aria-label={'Wishlist '+item.name} aria-pressed={saved.some(entry=>entry.id===item.id)} onClick={()=>toggleWish(item)}>
          <img alt="" width="40" height="40" src="/assets/catalog/wishlist_icon_black.svg"/>
        </button>
      </article>)}
    </div>
    {!mobile&&<>
      <button disabled={edges.start} aria-label="Previous recommendations" onClick={()=>move(-1)}>‹</button>
      <button disabled={edges.end} aria-label="Next recommendations" onClick={()=>move(1)}>›</button>
    </>}
    </div>
  </main>;
}

export default function Basket({mobile}){
  const [state,setState]=useState(null);
  useLayoutEffect(()=>{
    const saved=location.pathname==='/wishlist';
    const update=()=>setState({saved,checkout:location.pathname==='/checkout',items:saved?getWishes():getBag()});
    update();
    window.addEventListener('storechange',update);
    window.addEventListener('storage',update);
    return ()=>{
      window.removeEventListener('storechange',update);
      window.removeEventListener('storage',update);
    };
  },[]);
  if(!state)return <main className="shopping-page"/>;
  const {saved,items,checkout}=state;
  if(checkout&&!items.length)return <EmptyCheckout mobile={mobile}/>;
  if(!saved&&!items.length)return <EmptyBag mobile={mobile}/>;
  if(saved&&!items.length)return <main className="account-guest">
    {!mobile&&<aside>
      <img alt="Profile" width="80" height="80" src="https://imagescdn.abfrl.in/img/app/brands/superapp/categories/empty-profile.svg?w=70"/>
      {accountMenu.map(([text,icon])=><button key={text} type="button" aria-current={text==='wishlist'?'page':undefined} onClick={()=>window.dispatchEvent(new Event('showlogin'))}>
        <img src={icon} width="40" height="40" alt=""/>{text}
      </button>)}
    </aside>}
    <div className="Account_nonLoggedIn__n8IcH">
      {mobile&&<p className="Account_heading__LGLic">My Account</p>}
      <p className="Account_title__gHISV">Please login to access the page</p>
      <button type="button" onClick={()=>window.dispatchEvent(new Event('showlogin'))}>LOG IN / SIGN UP</button>
    </div>
  </main>;
  const title=saved?'Wishlist':checkout?'Order summary':'Shopping bag';
  const total=items.reduce((sum,item)=>sum+item.price*item.quantity,0);
  return <main className="shopping-page">
    <h1>{title} ({items.length})</h1>
    {!items.length?<div className="empty-list">
      <h2>Your {saved?'wishlist':'bag'} is empty</h2>
      <a className="store-button" href="/">Continue shopping</a>
    </div>:<div className="basket-layout">
      <div>{items.map((item,index)=><article className="bag-item" key={item.id+'-'+item.size}>
        <a href={item.href}><img src={item.image} alt={item.name} width="126" height="189"/></a>
        <div><h2><a href={item.href}>{item.name}</a></h2>
          <p>{item.color}{item.size?' · Size '+item.size:''}</p>
          <h3>{money(item.price)}</h3>
          {!saved&&<label>Quantity <select value={item.quantity} onChange={e=>changeQuantity(index,+e.target.value)}>
            {Array.from({length:10},(_,i)=><option key={i}>{i+1}</option>)}
          </select></label>}
          {saved&&<a className="text-control" href={item.href}>Select size</a>}
          <button className="text-control" onClick={()=>saved?toggleWish(item):changeQuantity(index,0)}>Remove</button>
          {!saved&&<button className="text-control" onClick={()=>{toggleWish(item);changeQuantity(index,0)}}>Move to wishlist</button>}
        </div>
      </article>)}</div>
      {!saved&&<aside>
        <h2>Price details</h2>
        <p>Subtotal <b>{money(total)}</b></p>
        <p>Delivery <b>Free</b></p>
        <p>Total <b>{money(total)}</b></p>
        {checkout?<><p>This local preview cannot submit orders or process payments. Your bag stays in this browser.</p>
          <a className="store-button" href="https://vanheusenindia.abfrl.in/" rel="noreferrer">Visit Van Heusen India</a></>:
          <a className="store-button" href="/checkout">Checkout</a>}
      </aside>}
    </div>}
  </main>;
}
