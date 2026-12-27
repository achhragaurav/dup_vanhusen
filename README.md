# Van Heusen India storefront

This workspace contains a local Next.js App Router replica of [Van Heusen India](https://vanheusenindia.abfrl.in/) based on anonymous Chrome captures from 25 December 2026. The homepage uses the campaign sequence that appeared after the reference hydrated. The source can change its inventory, pricing, order of banners and recommendations between visits.

## Running the project

Node.js 22.11 or later and npm are required. The project uses Next.js, React, Swiper, Cheerio and Playwright Core. Chrome must be installed for visual checks and on-demand browser rendering.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [the local storefront](http://127.0.0.1:3000). For an optimized build, run `npm.cmd run build` and then `npm.cmd start` with port 3000 free. The app binds to loopback. No Next.js build output or browser profile needs to be transferred to another machine.

## Implementation

| Stage | Work and evidence |
| --- | --- |
| Inspection | The [design notes](inspection/design.md), [navigation notes](inspection/shell.md), [catalog notes](inspection/catalog.md), [other pages](inspection/pages.md) and [route inventory](inspection/routes.md) record the public reference. |
| App Router | `app/layout.jsx` supplies the global font and stylesheet loading. `app/page.jsx` and `app/[...path]/page.jsx` route into the React storefront. `src/routes.mjs` classifies URLs. |
| Components | `src/Storefront.jsx` chooses the initial device layout. `src/ClientStore.jsx`, `src/Home.jsx` and `src/Basket.jsx` integrate responsive markup, sliders, tab selection and locally persisted shopping state. The captured sections use sanitized generated fragments to retain class names, SVG paths, and the source nesting. The browser modules in `public/` implement behavior for menus, products and support pages. |
| Data | `app/api/catalog/[action]` and `app/api/store` supply public product, category and store details. Category and search requests use Chrome to retrieve live listings and cache successful results for 15 minutes. Fallbacks include first pages for 18 categories, a sitemap of 16,671 product galleries and a local search index of captured products. Uncached store details use Chrome on demand. Product details use the public storefront's HTML when available. |
| Motion | Swiper controls the looping hero and collection rails, with measured speeds and breakpoints. CSS handles the promotional ticker, animated search labels, menus and hover styles. |
| Verification | [Compare the homepage](inspection/comparison.html) with the reference at each viewport. See the [browser interaction results](inspection/verification/flows.json) and [sampled routes](inspection/verification/routes.json). |

## Checks

```powershell
npm.cmd test
npm.cmd run verify
npm.cmd run test:flows
```

The unit tests validate routing for all 18,734 distinct same-origin URLs, including query strings, along with asset files, home campaign links and catalog input validation. This does not make 18,734 live requests. The browser checks require the server at the local URL above. Set `BASE_URL` to test a different local port. `node scripts/verify.mjs /c/men-formal-shirts /faq` captures specific routes at 1440 and 375 px. By default the homepage run covers 1440, 1024, 768 and 375 px at 1× pixel density.

The verification directory includes full document images, difference maps, layout measurements and console logs. The comparison uses Pixelmatch with a 0.1 threshold and excludes antialiasing. It freezes continuous animation timelines and compares a common initial hero slide after the login dialog is dismissed. It measures aggregate differences, not a guarantee that every individual boundary aligns.

## Data and limitations

- Filtered campaign links use literal `fp[]` when opening the retailer's site. A live lookup checks the first page. If the count, first-page IDs and prices match, subsequent pages can reuse the local capture. The data in `public/data/filtered-catalog.json` also provides offline fallback for 13 campaign links. Stock and prices can change between checks.
- Run `node inspection/capture-filters.mjs --verify` followed by `node inspection/test-filter-flow.mjs` to compare the local campaign against a fresh live capture. Run `node inspection/check-allproducts.mjs compare` and `node inspection/compare-filtered.mjs compare` to compare the visible grid at four screen widths. Running the capture script without `--verify` refreshes the saved fallback.
- The app renders locally. The homepage does not load the retailer's runtime scripts. Product media, uncached listings, store maps, and some links require internet access. Set `CATALOG_OFFLINE=1` to disable live catalog requests. Unavailable product details fall back to local data. Four products without sitemap photos use their color swatch as the gallery image.
- Search, stock, discounts, filtered result counts, suggested products, store coverage and size guides can differ from the live site. The cached store directory has 165 entries. Maps use an embedded Google map. Uncached blog posts and the scanner open the official site.
- The account dialog validates input locally. No sign-in, OTP, real order, payment, subscription, or callback is submitted. Wishlist and bag data are in browser local storage. Delivery location is session-local. The order summary does not transfer the bag to the retailer.
- The homepage and sampled internal pages have separate verification records. Some secondary pages shift as their content, fonts or images load. The desktop browser returned desktop markup inside a tall portrait reserve at tablet widths. The replica retains this behavior.
- Use `npm.cmd run extract` to rebuild the home, header, footer and local asset map from the inspection folder. `node scripts/build-pages.mjs` and `node scripts/catalog-assets.mjs` rebuild the supplementary page and product templates. The inspection folder also includes the measurements, asset manifests, and capture scripts. Re-running live inspection can change the reference.


