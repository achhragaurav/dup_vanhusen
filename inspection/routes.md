# Public route inventory

I inspected the [Van Heusen India homepage](https://vanheusenindia.abfrl.in/), its embedded navigation and merchandising data, [robots.txt](https://vanheusenindia.abfrl.in/robots.txt) and the [sitemap index](https://vanheusenindia.abfrl.in/sitemap.xml) on 25 December 2026. The resulting inventory contains **18,734 distinct same-origin URLs**, including query strings, across **18,105 pathnames**. These counts measure discovery. They do not establish that each URL returned HTTP 200 or that each screen was reproduced.

## Sources and coverage

| Source | Unique same-origin URLs | Notes |
|---|---:|---|
| [Categories](https://vanheusenindia.abfrl.in/sitemap-categories.xml) | 1,412 | Home, 1,393 categories, 15 shop pages, 2 brand paths and the suit store. A separate Innerwear hostname also appears. |
| [Products](https://vanheusenindia.abfrl.in/sitemap-products.xml) | 16,671 | A distinct numeric product identifier appears at the end of each slug. |
| [Stores](https://vanheusenindia.abfrl.in/sitemap-stores.xml) | 581 | One directory and 580 store detail URLs. The feed repeats store 29697 with PIN 452010 and adds a trailing space to the directory URL. |
| [Other pages](https://vanheusenindia.abfrl.in/sitemap-otherpages.xml) | 3 | Contact, membership terms and bulk orders. |
| [Blog sitemap](https://vanheusenindia.abfrl.in/sitemap-blogs.xml) | Unknown | The advertised XML URL returned HTTP 404. A homepage link still points to `/blog`. |
| Homepage additions | 67 | URLs absent from the downloaded sitemaps, including 53 query-bearing links. |

The homepage contains 257 server-rendered anchor elements. Those normalize to 207 distinct internal links and nine external links. Combining anchors, navigation data and section links gives 275 internal URLs and 12 external URLs. Mobile-only actions and arbitrary user-entered search or filter combinations may add further addresses.

## Paths to handle

| Family | Distinct URLs | Observed behavior or format |
|---|---:|---|
| `/` | 1 | Home. |
| `/c/{slug}` | 1,451 | 1,401 pathnames. Some receive `page`, `source`, `orderby`, `orderway` and `fp[]` parameters. Slugs can contain underscores and uppercase letters, including `/c/women-dresses-XL-and-above`. |
| `/p/{slug}-{id}.html` | 16,671 | Product detail. Preserve the extension. |
| `/shop/{slug}` | 16 | Includes `/shop/men-shirts`, `/shop/iq-jeans` and collection pages. Some have similarly named `/c/` destinations. |
| `/sale/{slug}` | 3 | `/sale/suit-store`, `/sale/handbags`, `/sale/suit-style-guide`. |
| `/b/{slug}` | 2 | `/b/van-heusen` and a literal `/b/null` entry in the feed. The latter may be stale. |
| `/storelocator` and `/storelocator/details?id={id}&pin={pin}` | 581 | Both query values distinguish a store. |
| Other pages | 9 | `/blog`, `/bulkorder`, `/contactus`, `/faq`, `/lookbook`, `/returns-cancel-policy`, `/shipping-policy`, `/terms-and-conditions-for-membership-program`, `/terms-and-conditions/refer-earn`. |

The homepage structured search action declares `/c/search?search_query={search_term_string}`. This variable template is excluded from the finite totals. A menu link can also specify multiple facets, for example `/c/new-arrivals?page=1&orderby=popular&orderway=asc&fp[]=Gender__fq%3AWomen`. The site excludes automated crawling of cart, account, login and checkout addresses in its robots file. No requests to those pages were needed for the inventory.

## Files

- [routes.json](./routes.json) contains same-origin sitemap arrays `categories`, `stores` and `otherpages`, plus `extra` for the 67 homepage additions. The `homepage` array preserves anchor order, labels and duplicates. The `menuData` and `homeSections` arrays contain distinct internal links from embedded data. The `external` list contains cross-origin destinations.
- [products.json](./products.json) maps each relative product URL to its gallery in sitemap order. Prepend `imageBase` from [routes.json](./routes.json) to each relative filename. The 108,082 image references include case-sensitive `.jpg`, `.JPG`, `.jpeg` and `.png` extensions. The feed provides no images for products 39689455, 39689457, 39689458 and 39689459. Prices, stock and variant availability are absent from the feed.
- Combining the product keys with the four disjoint arrays `categories`, `stores`, `otherpages` and `extra` reproduces the full same-origin inventory. URLs retain queries and case, with surrounding whitespace trimmed and literal spaces encoded.
