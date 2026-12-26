import {headers} from 'next/headers';
import ClientStore from './ClientStore';
import desktop from './generated/shell-desktop.json';
import mobile from './generated/shell-mobile.json';
import desktopHome from './generated/home-desktop.json';
import mobileHome from './generated/home-mobile.json';
import assets from '../public/data/assets.json';

export default async function Storefront({kind}) {
  const agent=(await headers()).get('user-agent')||'';
  const initialMobile=/iPhone|iPod|Android.*Mobile|Windows Phone/i.test(agent);
  const stylesheet=kind==='pages'?'/pages.css':['listing','product'].includes(kind)?'/catalog.css':null;
  return <>
    {stylesheet && <link rel="stylesheet" href={stylesheet} />}
    <ClientStore kind={kind} initialMobile={initialMobile} assets={assets}
      shells={{desktop,mobile}}
      home={kind==='home'?{desktop:desktopHome,mobile:mobileHome}:null}/>
  </>;
}
