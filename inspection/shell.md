# Header, menus and footer inspection

The reference is the [live homepage](https://vanheusenindia.abfrl.in/) on 25 December 2026. The captured states use a new, anonymous Chrome context per device at 1× DPR. No account, newsletter, payment or location information was submitted.

## Structure and geometry

| Region | 1440 px | 1024 and 768 px, desktop browser | 375 px, mobile browser |
| --- | --- | --- | --- |
| Complete header | 144 px | 145 px | 185 px |
| Promotion | 35 px | 35 px | 35 px |
| Utilities | 36 px | 60 px | 60 px |
| Sticky navigation | 73 px | 50 px | 50 px |
| Delivery | 200 × 46 px pill in nav | hidden | 40 px separate row |
| Footer service strip | 100 px | 92.906 px | 107.859 px |
| Footer help and membership | 264.25 px | 396.25 px | 369.25 px |
| Legal strip | 62.031 px | 117.031 px | 117.031 px |

- Header starts with #headerWrap containing the linked promotional strip and #topHeaderContainer, followed by the sticky menu and optional delivery strip. The utility section is #252525. Black navigation sticks at top −2 px with z-index 100. There is no backdrop blur. Mobile layout depends on the device as well as CSS breakpoints. Inspect the rendered-*.json records for the mixed tablet layout.
- Gray promotion strip uses #ddd and #111 with Inter 400 at 14 px on desktop, 11 px on small screens. The sentence is in an inline block with 100% left padding. Its horizontal transform loops every 20 s, linear, and pauses on hover.
- Desktop wordmark has 162 × 29 intrinsic size. The company mark uses a 68 × 73 SVG. Mobile wordmark measures 136.156 × 24.375 at 375 px. Utility icons and mobile controls use 50 × 50 CSS sprite windows. The 45 × 49 mobile brand mark is also a sprite.
- Desktop primary links are white uppercase Oswald 400 at 14 px. Header search input uses 14 px Cabin. The animated suggestion list runs for 10 s linear, infinite. The delivery pill uses a 90° #333333 to #0a0a0a gradient, 50 px corner radius, 6 × 10 px padding and 4 px gap.
- Footer runs from shipping benefits through the #222 help section, long-form shopping information, then a black policy strip. Footer labels are white 12 px Oswald 500 with 0.5 px tracking, 21 px line-height on desktop and 18 px on mobile. Legal text uses 12 px Inter with 21 px line-height.

## Interactions

- Hovering the first four desktop navigation headings reveals the matching absolute submenu with z-index 500. Hidden positions use 25 px top margin and opacity 0. Hover uses zero margin, no padding and opacity 1. The men menu spans the viewport and is 658 px high at 1440 px. Its inner width is 1240 px, centered, alternating white and #f8f6f4 every 16.66%. Shadow is 0 2px 7px rgba(0,0,0,0.1). Each column has 5px 0 5px 20px padding. At this width, category and child links use 12 px Inter 500, #b0725d and black respectively. The parent link receives a gold underline.
- More brands toggles Header_active__vkLlY on #topHeaderContainer. The white panel has a 0 3px 10px rgba(0,0,0,0.2) shadow and seven brand sprite links.
- On mobile, a left drawer occupies 85% of the viewport, 318.75 px at 375 px. Backdrop opacity transitions over 225 ms with cubic-bezier(0.4,0,0.2,1). Its 50 px black header has a white dismissal control. Sublevels use MobileMenu_activeL1__jnfwB and MobileMenu_activeL2__8VqNY with a 48 px secondary back row and separate top-level close control.
- Focus opens the desktop search dropdown. Mobile uses a search icon and explicit dismiss button. Empty search shows ten trending links and a scrollable section with image-backed occasions. Entering a product query shows Clear, a recommendation heading, ten suggested queries, and trending links. Search query path is /c/search?search_query=.
- Anonymous initial load showed an account prompt in both probes. Desktop uses a centered dialog and mobile uses a bottom sheet. The X dismisses it. In a separate location dialog mobile uses a 500 px bottom sheet with a six-digit pincode field, delivery banner, and a sticky save button. These are inspected controls only.
- Footer links preserve their local and external destinations. Compact layouts switch help and about groups into accordion controls. The subscription field accepts an email address or mobile number.

## Evidence

Re-run shell-inspect.mjs from the project root with Node. Files starting with shell-1440- and shell-375- use a state suffix. The captures include the base page, dismissed dialog, scroll, footer, navigation, search, suggestions and location. Each includes a screenshot, shell HTML, inline styles and computed metrics in the order class, text, xywh, position, z-index, font, foreground, background, transition, display, padding, margin. The stylesheets.json and assets.json records per width contain loaded styles and asset references. Active states were observed through browser interaction. Server-side availability and authentication were not tested.
