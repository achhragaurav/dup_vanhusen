const supplemental = new Set([
  '/faq','/faqdetail','/contactus','/returns-cancel-policy','/shipping-policy',
  '/terms-and-conditions-for-membership-program','/terms-and-conditions/refer-earn',
  '/terms-and-conditions','/privacy-policy','/privacypolicy','/termsandconditions',
  '/bulkorder','/storelocator','/storelocator/details','/blog',
  '/sale/suit-store','/sale/suit-style-guide','/sale/handbags','/lookbook','/lookbook/view'
]);

export function resolveRoute(location) {
  const path = location.split('?')[0].replace(/\/+$/, '') || '/';
  if (path === '/') return 'home';
  if (/^\/(?:c|b|shop)\/[^/]+$/.test(path)) return 'listing';
  if (/^\/p\/[^/]+-\d+\.html$/.test(path)) return 'product';
  if (['/wishlist', '/cart','/checkout'].includes(path)) return 'basket';
  if (['/login','/myaccount'].includes(path)) return 'account';
  if (path==='/scan-products') return 'scan';
  if (supplemental.has(path) || /^\/(?:blog|lookbook|faqdetail)\//.test(path)) return 'pages';
  return 'missing';
}
