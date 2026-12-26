# Product catalog inspection

Inspected the public listing [/c/men-formal-shirts](https://vanheusenindia.abfrl.in/c/men-formal-shirts), [/c/men](https://vanheusenindia.abfrl.in/c/men), [/shop/men-shirts](https://vanheusenindia.abfrl.in/shop/men-shirts) and [product 40586334](https://vanheusenindia.abfrl.in/p/men-charcoal-slim-fit-solid-full-sleeves-formal-shirt-40586334.html). The three list pages share a PLP component. Desktop Chrome was measured at 1440, 1024, 768 and 375 CSS pixels. The phone screenshot and reference measurements use Pixel 7 emulation at 375 × 812 and 1× device scale because the phone renders a different DOM.

## Components and dimensions

The listing order inside main is breadcrumb, title, suggested sizes, facets and sort, express delivery and count, product grid, load more and bottom text. The item page groups a media gallery and product details in a 7/5-column split. Its summary includes breadcrumbs, title, share, pricing, promotions, size selection, colors, actions, gifting, coupons, product description, product details, declarations, delivery and returns. Phone actions use a bottom dock.

|Viewport|Listing title|First listing image x,y,w,h|Grid|Product title|Buy button height|
|---|---|---|---|---|---|
|1440|35px|100,656,295,442.5|4 columns with 20px gaps|21px|48px|
|1024|21px|2,689,252,378|4 columns with 4px gaps|18px|35px|
|768|21px|2,730,188,282|4 columns with 4px gaps|18px|35px|
|375 phone|21px|0,472,185.5,278.25|2 columns with 4px gap|18px|35px|

At 1440 the catalog uses a centered 1240px content width. The image grid on the item page starts at x=100, y=174 with two 346.66px-wide columns and 10px gutters. The right column starts at x=823.33. Phone gallery slides are 296×444 with a 15px gap and preview of the adjacent image. Image CDN paths use the product directory on imagescdn.vanheusenindia.com, with auto=format, quality and width parameters. Gallery and product card aspect ratio is 2:3. Hearts and rotating labels layer over the image at z-index 2.

## Fonts and styles

Oswald regular is used for headings, facets (14px), product names (16px), prices (16px listing, 21px details), stock choices (16px), badges (11px) and primary actions. Breadcrumbs and descriptive content use Inter 12px and 14px. Full metrics including letter spacing, line-height and responsive computed styles are in the adjacent per-width JSON files. The primary text is #000 on #fff, secondary product labels #888, details #333, inactive tabs #999, active and buy accents #c59a37, coupon code #b0725d and discount red. The filter strip shadow is 0 8px 6px -6px rgba(0,0,0,.2).

## Motion and controls

Catalog events include delegated click, keyboard, touch, pointer, scroll and resize handlers. Buttons animate background, border and shadow over 250ms with cubic-bezier(.4,0,.2,1). Accordion icons and margins use 150ms with the same easing. Expanded panels use 300ms height. Similar product control transitions last 200ms. Mobile slider pagination opacity transitions last 300ms. Product cards have alternate images, a wishlist control, a similar-products action and color choices. Facets and popularity sorting switch to a fixed filter and sort bar on the mobile layout. Item controls include size chart, selection, availability notifications, wishlist, add to bag and buy now. The offers and product information panels are independently expandable.

## Data and references

Listing HTML includes navigation and sorting but fills items and filters after load. The public catalog response contains results.products and results.aggregations. The product HTML includes JSON-LD Product and BreadcrumbList, images, description, current and list prices, style code, material and attribution. The public product sitemap provides 16,671 item routes with galleries. Personalized inventory and site recommendations can change independently.

Evidence is stored in catalog-formal-* and catalog-product-* with the viewport width in the filename. A leading m (catalog-mformal-* and catalog-mproduct-*) identifies the dedicated phone template. Each includes DOM fragments, rendered screenshots and computed style records. The events, requests and styles files capture listener types, resource paths with HTTP status, and active stylesheet rules. Failed requests and errors belonging to the source itself are excluded from the target behavior.
