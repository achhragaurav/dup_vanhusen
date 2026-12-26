import fs from 'node:fs'
import { load } from 'cheerio'

const read = path => fs.readFileSync(path, 'utf8')
const assets = JSON.parse(read('public/data/assets.json'))
const drawerStyles = new Set()
const usedClasses = new Set()
const styles = new Set()

function capture(state) {
  const html = read('inspection/shell-' + state + '.html')
  const $ = load(html)
  $('script,iframe,style,noscript,.permissionDeny').remove()
  $('img[src]').each((_, node) => {
    const url = $(node).attr('src')
    if (assets[url]) $(node).attr('src', assets[url])
  })
  $('[style]').each((_, node) => {
    const style = $(node).attr('style')
    if (style.includes('https:')) $(node).attr('style', style.replace(/https:[^"')\s]+/g, url => assets[url] || url))
  })
  for (const rule of read('inspection/shell-' + state + '.css').split('\n')) {
    if (/^\.mui-[a-z0-9]+.*\}$/.test(rule)) drawerStyles.add(rule)
  }
  return $
}

function menuTree(width) {
  const doc = read('inspection/source-' + width + '.html')
  const chunks = [...doc.matchAll(/<script>self\.__next_f\.push\((.*?)\)<\/script>/g)]
  const json = chunks.map(match => JSON.parse(match[1])[1]).join('')
  const { results } = JSON.parse(json.split('"menuData":')[1].split(',"promoData"')[0])
  return results.map(({ name, link, groupData }) => ({
    name, link, children: groupData.map(({ groupName, link, itemsData }) => ({
      name: groupName.trim(), link, children: itemsData.map(({ name, link }) => ({ name: name.trim(), link }))
    }))
  }))
}

const drawer = capture('375-menu')
const categories = capture('375-menu-men')
const productTypes = capture('375-menu-shirts')
const desktop = capture('1440-search')
const mobile = capture('375-search')
const query = capture('1440-suggestions')
const desktopLocation = capture('1440-location')
const mobileLocation = capture('375-location')
const recommendations = query('.Header_typeofsearch__2oDzB').map((_, node) => query(node).text()).get()
query('.Header_Search_result___iaMT').last().children('a').slice(1).remove()
categories('.MobileMenu_sub-menus2__Zkbx1').empty()
productTypes('.MobileMenu_sub-menus3__bApM3').empty()
mobile('.Header_searchbar__VuaKI').remove()
const data = {
  links: Object.fromEntries(Object.entries(JSON.parse(read('inspection/shell-links.json')))
    .map(([label, path]) => [label.toLowerCase().replace(/\s+/g, ' '), path.replace('https://vanheusenindia.abfrl.in', '')])),
  menu: menuTree(375),
  desktop: menuTree(1440),
  drawer: drawer('.MuiDrawer-root').prop('outerHTML'),
  categories: categories('.MobileMenu_submenu-wrapperL2__4LApX').prop('outerHTML'),
  closeIcon: categories('.MobileMenu_closeIcon__nuSfg img').attr('src'),
  productTypes: productTypes('.MobileMenu_activeL3__rZdUb').prop('outerHTML'),
  search: desktop('.Header_searchbar__VuaKI').prop('outerHTML'),
  mobileInput: mobile('.Header_headerSearch__g2swo').prop('outerHTML'),
  recommendations,
  clear: query('.Header_clearbtn__D8Az4').prop('outerHTML'),
  suggestions: query('.Header_searchbar__VuaKI').prop('outerHTML'),
  location: desktopLocation('.findLocationModal').prop('outerHTML'),
  mobileLocation: mobileLocation('.findLocationModal').prop('outerHTML'),
}
for (const value of Object.values(data)) {
  if (typeof value !== 'string') continue
  for (const name of value.match(/mui-[a-z0-9]+/g) || []) usedClasses.add(name)
  if (/<img [^>]*src="https:/i.test(value)) throw new Error('Unmapped shell image in ' + value.slice(0, 72))
}
const sheets = [375, 1440].map(w => JSON.parse(read('inspection/styles-' + w + '.json')))
const existing = sheets.map(sheet => sheet.map(s => s.css).join('\n'))
const expressStyles = sheets[1].find(sheet => sheet.css?.includes('ExpressDelivery_mobileMenuExpressDeliveryContainer__'))
if (expressStyles) styles.add(expressStyles.css)
for (const rule of drawerStyles) {
  const name = rule.match(/^\.(mui-[a-z0-9]+)/)[1]
  if (usedClasses.has(name) && existing.some(css => !css.includes('.' + name + ' {'))) styles.add(rule)
}
fs.mkdirSync('public/data', { recursive: true })
fs.writeFileSync('public/data/shell.json', JSON.stringify(data))
fs.writeFileSync('public/data/shell-mui.css', [...styles].join('\n') + '\n')
