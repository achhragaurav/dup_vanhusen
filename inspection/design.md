# Van Heusen India storefront inspection

Reference captured 25 December 2026 from [Van Heusen India](https://vanheusenindia.abfrl.in/). Chrome viewport widths were 1440, 1024, 768 and 375 CSS pixels at device scale 1. The narrowest run used the Pixel 7 profile. The other three used Desktop Chrome. The first visit opens a dismissible login dialog. The storefront serves different mobile markup and personalized campaign ordering. The first server-supplied wedding banner changes to the men's sale banner on hydration in these captures.

## Evidence files

Each width has an initial screenshot, a clean screenshot, a full-page screenshot and the corresponding rendered HTML. The files named clean-WIDTH.json contain measured element bounds, computed typography, display, position, margins, padding, flex and grid properties, shadows, borders, transitions and Swiper configuration. The styles-WIDTH.json files hold the CSSOM in cascade order, including pseudo-classes, keyframes, responsive conditions and font-face rules. The events-WIDTH.json files list listener type, capture and passive flags from Chrome. The requests, assets and additional JSON files describe the resource inventory. The resources directory uses the first 16 hex characters of the URL's SHA-256 as filenames. The original inline SVG paths and view boxes are in the HTML. See [route inventory](routes.md) and [shell interactions](shell.md).

## Color and text

The utility bar uses #252525. The promotion uses #ddd with #111 type. Navigation is black with white labels. The delivery pill has a 90° #333 to #0a0a0a gradient, 200 × 46 px, a 50 px radius and 6 px 10 px padding. Menu surfaces are white and #f6f6f6. Menu links include #b0725d and #000. Descriptions use #424242 and metadata uses #888. Other measured surfaces include #eaeaea, #bcbcbc, #ccc and #222. The dialog backdrop uses rgba(0,0,0,.5). The captured paper declares shadows 0 11px 15px -7px rgba(0,0,0,.2), 0 24px 38px 3px rgba(0,0,0,.14) and 0 9px 46px 8px rgba(0,0,0,.12).

Oswald, Inter and Heebo use local WOFF2 assets at weights 400 and 500. Utility links use Oswald 12 px, navigation 14 px and collection headings 28 px with 35 px line height and a 10 px bottom margin at 1440. Category metadata uses Oswald 12 px with .5 px tracking. Product collection CTAs use Oswald 500 at 16 px with a 21.12 px line height and .57 px tracking. Body copy uses Inter, including 14 px with a 26.04 px line height. The marquee uses Inter 14 px on desktop and 11 px on mobile. The CSSOM exposed media queries for size changes and no clamp() declarations.

## Geometry and order

| Width | Promotion | Utility | Navigation | Extra delivery | Hero top | Reserved hero height |
|---:|---:|---:|---:|---:|---:|---:|
| 1440 | 35 | 36 | 73 | 0 | 144 | 573.469 |
| 1024 | 35 | 60 | 50 | 0 | 145 | 1766.391 |
| 768 | 35 | 60 | 50 | 0 | 145 | 1324.797 |
| 375 | 35 | 60 | 50 | 40 | 185 | 646.875 |

Container side margins are 150 px, decreasing to 100 at 1600, 50 at 1300 and 20 at 1100. At 1440 the first heading starts at y=767.469, and the first collection image at y=812.469. Full-width image containers reserve 39.825% of width on desktop and 172.5% under the site's smaller layout. Desktop Chrome at 768 and 1024 returned desktop hero imagery within the taller reserve. Image width is 100% with auto height. The nav has sticky positioning and z-index 100, header 2 and the hero wrapper 1.

The home main contains a hidden h1 and ordered merchandising sections. The sequence is hero, After Hours collection, gift split, holiday gift guide, wedding guide, new arrivals, fall and winter split, bags, underwear, men's classics, women's edit, product recommendations, tweed, shop the look, three split campaigns, a conditional recommendation row, referral and app download. Mobile omits the app download. Then come service benefits, help and company links, community subscription and social, long-form brand content and legal footer.

## Motion

The promotion translates continuously over 20 s with linear timing. The hero is a six-slide horizontal Swiper with looping, 2000 ms transitions and a 7000 ms delay. The configured autoplay flag starts false and the observed active index changes after load. The discovery rails use 500 ms and 1.15, 2.5 and 3.2 visible slides at 320, 640 and 1024. Product rails use 300 ms and 1.5, 2 and 3.5 visible slides at 360, 550 and 740. Some are right-to-left. Mobile looks show 1.5 slides with a 10 px gap. Dialog opacity uses 225 ms cubic-bezier(.4,0,.2,1). The original initial page uses skeletons before the sections enter view. The final DOM and media dimensions provide the settled layout for comparison.
