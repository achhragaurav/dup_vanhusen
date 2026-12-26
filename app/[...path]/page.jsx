import {notFound,redirect} from 'next/navigation';
import {headers} from 'next/headers';
import Storefront from '../../src/Storefront';
import {resolveRoute} from '../../src/routes.mjs';

export default async function Page({params}) {
  const {path}=await params;
  const pathname='/'+path.join('/');
  if(pathname==='/bulkorder') redirect('/');
  if(pathname==='/blog'){
    const mobile=/Mobile|iPhone|iPod/i.test((await headers()).get('user-agent')||'');
    return <main data-section="blog">
      <iframe title="Van Heusen Blog" src={mobile?'/data/pages/blog-375.html':'/data/pages/blog-1440.html'}
        style={{display:'block',width:'100%',height:'100dvh',border:0}}/>
    </main>;
  }
  const kind=resolveRoute(pathname);
  if(kind==='scan') redirect('https://vanheusenindia.abfrl.in/scan-products');
  if(kind==='missing') notFound();
  return <Storefront kind={kind} key={pathname} />;
}
