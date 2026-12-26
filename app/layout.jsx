import assets from '../public/data/assets.json';

export const metadata = {
  title: "Men & Women's Online Shopping Store - Clothing, Accessories & Footwear Online | Van Heusen",
  description: 'Shop Van Heusen clothing, accessories and footwear for men and women.',
  robots: { index: false, follow: false },
  icons: { icon: '/favicon.ico' }
};
export const viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: true };

export default function Layout({children}) {
  return <html lang="en">
    <head>
      {Object.entries(assets).filter(([url])=>/\/(Inter|Oswald|Heebo)[_-](Regular|Medium)\.woff2/.test(url)).map(([url,path])=>
        <link key={url} rel="preload" href={path} as="font" type="font/woff2" crossOrigin="anonymous" />)}
      <link rel="stylesheet" href="/desktop.css" media="(min-width: 641px)" />
      <link rel="stylesheet" href="/mobile.css" media="(max-width: 640px)" />
      <link rel="stylesheet" href="/shell.css" />
      <link rel="stylesheet" href="/store.css" />
    </head>
    <body>{children}</body>
  </html>;
}
