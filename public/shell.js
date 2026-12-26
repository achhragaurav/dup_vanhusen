import { getBag, getWishes, toast } from './store.js'

const one = (selector, parent = document) => parent.querySelector(selector)
const all = (selector, parent = document) => [...parent.querySelectorAll(selector)]
const element = html => {
  const template = document.createElement('template')
  template.innerHTML = html
  return template.content.firstElementChild
}
const go = path => {
  if (!path) return
  const url = new URL(path, location.origin)
  if (url.hostname === 'vanheusenindia.abfrl.in') path = url.pathname + url.search + url.hash
  if (['https:', 'http:'].includes(url.protocol)) location.assign(path)
}
const searchUrl = query => '/c/search?search_query=' + encodeURIComponent(query.trim())
const brands = [
  ['Allen Solly', 'https://allensolly.abfrl.in/'],
  ['American Eagle', 'https://aeo.abfrl.in/'],
  ['Louis Philippe', 'https://louisphilippe.abfrl.in/'],
  ['Peter England', 'https://peterengland.abfrl.in/'],
  ['Reebok', 'https://reebok.abfrl.in/'],
  ['Simon Carter', 'https://simoncarter.abfrl.in/'],
  ['Van Heusen', '/']
]
const css = {
  menu: '.MobileMenu_hamburger__5vHtg',
  brands: '.Header_moreBtnContainer__pB31y',
  more: 'Header_active__vkLlY',
  pin: '.ExpressDelivery_addDeliveryLocation__lxq1_',
  pill: '.Header_DeliveryContainer___XgLJ',
  strip: '.DeliveryStrip_deliveryStripContainer__Ay_cG',
  search: '.Header_headerSearch__g2swo',
  searchIcon: '.Header_search_icon_VH__cm6dK',
  clear: '.Header_clearbtn__D8Az4',
  close: '.Header_closebtn__Oqvap',
  trend: '.Header_headerSearch_animateTrending__lAk65',
  searchList: '.Header_searchbar__VuaKI',
  loginClose: '.Login_closeBtn__x0ntr',
  loginAction: '.Login_otpBtn__XHDq0',
  modalClose: '.CustomModal_customModal_head_closeIcon__Xv_Fu',
  menuClose: '.MobileMenu_closeIcon__nuSfg',
  heart: '.HeaderRightOptions_heart_icon_white__n1Npt',
  cart: '.HeaderRightOptions_cart_icon_VH__uXIVP',
  navButton: '.HeaderRightOptions_headerOptions_btn__MS7yL'
}

function showNote(parent, message) {
  let note = one('.shell-message', parent)
  if (!note) {
    note = document.createElement('p')
    note.className = 'shell-message'
    note.setAttribute('role', 'status')
    parent.append(note)
  }
  note.textContent = message
}

function loginDialog(dialog) {
  all('.Login_logo_link__nt1ko', dialog).forEach((link, i) => {
    if (brands[i]) link.addEventListener('click', () => go(brands[i][1]))
  })
  const input = one('input[name=mobile]', dialog)
  if (!input) return
  input.inputMode = 'numeric'
  input.maxLength = 10
  input.setAttribute('aria-label', 'Mobile number')
  input.removeAttribute('name')
  const submit = one(css.loginAction, dialog)
  submit.type = 'button'
  const google = one('#google_btn', dialog)
  if (google) {
    google.replaceChildren(element('<span class="shell-google"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.07 5.07 0 0 1-2.2 3.32v2.76h3.55c2.08-1.92 3.29-4.74 3.29-8.09z"/><path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.27-2.66l-3.55-2.76c-.98.66-2.22 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.98 10.98 0 0 0 12 23z"/><path fill="#fbbc05" d="M5.84 14.11A6.59 6.59 0 0 1 5.5 12c0-.73.12-1.44.34-2.11V7.05H2.18A11 11 0 0 0 1 12c0 1.79.43 3.47 1.18 4.95z"/><path fill="#ea4335" d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.56 10.56 0 0 0 12 1a10.98 10.98 0 0 0-9.82 6.05l3.66 2.84A6.58 6.58 0 0 1 12 5.36z"/></svg>Continue with Google</span>'))
    google.addEventListener('click', () => showNote(google.parentElement, 'Google sign-in is unavailable in this local preview.'))
  }
  input.addEventListener('input', () => {
    input.value = input.value.replace(/\D/g, '').slice(0, 10)
    input.removeAttribute('aria-invalid')
    one('.shell-message', dialog)?.remove()
  })
  submit.addEventListener('click', () => {
    const valid = /^[6-9]\d{9}$/.test(input.value)
    input.setAttribute('aria-invalid', String(!valid))
    if (valid) input.value = ''
    else input.focus()
    showNote(one('.Login_firstContent__7h1SQ', dialog), valid
      ? 'This local preview cannot send an OTP. No number was saved.'
      : 'Enter a valid 10 digit mobile number.')
  })
  input.addEventListener('keydown', e => { if (e.key === 'Enter') submit.click() })
}

function updateLocation(pin) {
  if (!pin) return
  all(css.pin).forEach(node => { node.textContent = pin })
  all('.Header_pincode__jSNhr, .DeliveryStrip_pincode__ly7oy').forEach(node => { node.textContent = pin })
}

function locationDialog(dialog, close, isDelivery) {
  const input = one('#addressInput', dialog)
  if (isDelivery) one('.modalHead h5', dialog).textContent = 'Check delivery location'
  input.inputMode = 'numeric'
  input.autocomplete = 'postal-code'
  input.maxLength = 6
  input.setAttribute('aria-label', 'Pincode')
  input.value = sessionStorage.getItem('vh.pincode') || ''
  input.addEventListener('focus', () => input.parentElement.classList.add('Mui-focused'))
  input.addEventListener('blur', () => input.parentElement.classList.remove('Mui-focused'))
  input.addEventListener('input', () => {
    input.value = input.value.replace(/\D/g, '').slice(0, 6)
    input.parentElement.classList.remove('Mui-error')
    one('.shell-message', dialog)?.remove()
  })
  function save() {
    if (!/^[1-9]\d{5}$/.test(input.value)) {
      input.parentElement.classList.add('Mui-error')
      showNote(input.parentElement.parentElement, 'Enter a valid 6 digit pincode.')
      input.focus()
      return
    }
    sessionStorage.setItem('vh.pincode', input.value)
    updateLocation(input.value)
    window.dispatchEvent(new CustomEvent('locationchange', { detail: input.value }))
    close()
    toast('Pincode saved for this session. Live delivery estimates are unavailable.')
  }
  one('.FindLocation_apply_button__4m98X', dialog).addEventListener('click', save)
  input.addEventListener('keydown', e => { if (e.key === 'Enter') save() })
}

function menuDrawer(dialog, data, open) {
  const list = one('.MobileMenu_list-wrapper__1ypAk', dialog)
  const bottom = one('.MobileMenu_bottom_menu__cFw_m', dialog)
  const icon = one(css.menuClose + ' img', dialog)
  const arrow = icon.src
  const chevron = one('.MobileMenu_flex__sCab4 img', list)
  const scrollTop = () => {
    for (const n of [list.parentElement, one('.MuiDrawer-paper', dialog)]) n.scrollTop = 0
  }
  updateLocation(sessionStorage.getItem('vh.pincode'))
  function openCategory(category) {
    const panel = element(data.categories)
    const heading = one('h6 a', panel)
    heading.textContent = category.name
    heading.href = category.link
    const rows = one('ul', panel)
    for (const group of category.children) {
      const row = element('<li><div class="MuiTypography-root MuiTypography-body2 MobileMenu_L2title__YLhju mui-1uj3bfm"><div class="MobileMenu_flex__sCab4" role="button" tabindex="0"><div class="MobileMenu_haschildren__JSTNr"></div></div></div></li>')
      const action = one('[role=button]', row)
      action.firstChild.textContent = group.name
      if (group.children.length) action.append(chevron.cloneNode(true))
      action.addEventListener('click', () => {
        if (!group.children.length) return go(group.link)
        const deeper = element(data.productTypes)
        const back = one('.MobileMenu_go-backL3__Dwgy7', deeper)
        back.textContent = group.name
        const title = one('h6 a', deeper)
        title.textContent = group.name
        if (group.link) title.href = group.link
        else title.removeAttribute('href')
        for (const item of group.children) {
          const child = element('<li><p class="MuiTypography-root MuiTypography-body2 MobileMenu_L3title__riM6p mui-1uj3bfm"><a target="_blank" rel="noreferrer noopener"></a></p></li>')
          const link = one('a', child)
          link.href = item.link
          link.textContent = item.name
          one('ul', deeper).append(child)
        }
        back.addEventListener('click', () => {
          deeper.remove()
          panel.classList.remove('MobileMenu_activeL2__8VqNY')
          action.focus()
        })
        panel.classList.add('MobileMenu_activeL2__8VqNY')
        bottom.before(deeper)
        back.focus()
        scrollTop()
      })
      rows.append(row)
    }
    const back = one('.MobileMenu_go-backL2__Kf4xH', panel)
    back.addEventListener('click', () => {
      panel.remove()
      list.classList.remove('MobileMenu_activeL1__jnfwB')
      icon.src = arrow
      scrollTop()
    })
    list.classList.add('MobileMenu_activeL1__jnfwB')
    icon.src = data.closeIcon
    bottom.before(panel)
    back.focus()
    scrollTop()
  }
  all('.MobileMenu_menus__WRrzR .MobileMenu_flex__sCab4', dialog).forEach(action => {
    const item = data.menu.find(entry => entry.name === action.textContent.trim())
    if (item) action.addEventListener('click', () => item.children.length ? openCategory(item) : go(item.link))
  })
  one(css.pin, dialog)?.addEventListener('click', () => open('location'))
  one('.MobileMenu_mLoginOptions_btn__lq_hV', dialog).addEventListener('click', () => open('login'))
  all('a:not([href])', bottom).forEach(link => link.addEventListener('click', () => open('login')))
}

function dialogs(data, mobile, listen, dismissDropdowns) {
  let current, previous, overflow, timer
  const showDeliveryTip=()=>{
    if(!mobile||location.pathname!=='/'||localStorage.getItem('vh.home.nudge'))return
    const anchor=one(css.menu)
    if(!anchor)return
    const tip=element('<div class="DeliveryNudge_nudge__RqGLt"><p class="DeliveryNudge_message___HAa7">We now have <strong class="DeliveryNudge_messageBold__6DTM8">4 hr delivery available.</strong> Check your pincode!</p></div>')
    anchor.append(tip)
    localStorage.setItem('vh.home.nudge','1')
    setTimeout(()=>tip.remove(),5000)
  }
  const clear = () => clearTimeout(timer)
  const close = () => {
    if (!current) return
    const el = current
    if (el.matches('.MuiDialog-root')){
      sessionStorage.setItem('vh.login.closed', '1')
      showDeliveryTip()
    }
    current = null
    document.body.style.overflow = overflow
    el.classList.add('shell-dialog-exit')
    el.inert = true
    setTimeout(() => el.remove(), 195)
    if (previous?.isConnected) previous.focus({ preventScroll: true })
  }
  function open(type) {
    clear()
    dismissDropdowns()
    if (current) close()
    const dialog = type === 'login'
      ? one('#login')?.content.querySelector('.MuiDialog-root')?.cloneNode(true)
      : element(type === 'menu' ? data.drawer : mobile ? data.mobileLocation : data.location)
    if (!dialog) return
    previous = document.activeElement
    overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.classList.add('shell-dialog')
    current = dialog
    const closeControl = one([css.loginClose, css.modalClose, css.menuClose].join(','), dialog)
    if (closeControl) {
      closeControl.setAttribute('role', 'button')
      closeControl.setAttribute('aria-label', 'Close')
      closeControl.tabIndex = 0
    }
    dialog.addEventListener('click', event => {
      if (event.target.matches('.MuiBackdrop-root,.MuiDialog-container') ||
          event.target.closest(css.menuClose + ', ' + css.modalClose + ', ' + css.loginClose)) close()
    })
    dialog.addEventListener('submit', event => event.preventDefault())
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return
      const options = all('button,a[href],input,[tabindex="0"]:not([data-testid])', dialog).filter(n => n.getClientRects().length)
      if (!options.length) return
      const first = options[0]
      const last = options[options.length - 1]
      if (event.shiftKey && document.activeElement === first || !event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        const next = event.shiftKey ? last : first
        next.focus()
      }
    })
    document.body.append(dialog)
    if (type === 'login') loginDialog(dialog)
    else if (type === 'menu') menuDrawer(dialog, data, open)
    else locationDialog(dialog, close, type === 'delivery')
    one('[tabindex="-1"]', dialog)?.focus({ preventScroll: true })
  }
  listen(window, 'showlogin', () => open('login'))
  listen(window, 'showlocation', () => open('delivery'))
  listen(window, 'keydown', e => { if (e.key === 'Escape') close() })
  if(sessionStorage.getItem('vh.login.closed'))showDeliveryTip()
  if (location.pathname === '/' && !sessionStorage.getItem('vh.login.closed')) {
    timer = setTimeout(() => open('login'), 2000)
    listen(document, 'pointerdown', clear, { once: true })
    listen(document, 'keydown', clear, { once: true })
  }
  return { open, close, clear }
}

function searchPanel(header, data, listen) {
  const desktopField = one(css.search, header)
  const field = desktopField || element(data.mobileInput)
  const input = one('input', field)
  const rollingHint = one(css.trend, field)
  const mobileIcon = one(css.searchIcon, header)
  const catalogue = data.desktop.flatMap(category => category.children.flatMap(group => {
    const suffix = ['MEN', 'WOMEN'].includes(category.name) ? ' for ' + category.name[0] + category.name.slice(1).toLowerCase() : ''
    return [group, ...group.children].filter(entry => entry.link).map(entry => ({ label: entry.name + suffix, url: entry.link }))
  }))
  let currentIndex = -1
  let results = []
  let active = false

  function options(query) {
    if (/^shirts?$/i.test(query)) return data.recommendations.map(label => ({ label, url: searchUrl(label) }))
    const terms = query.toLowerCase().split(/\s+/).filter(word => word !== 'for')
    return catalogue.filter(entry => terms.every(term => entry.label.toLowerCase().includes(term)))
      .sort((a, b) => Number(b.label.toLowerCase().startsWith(terms[0])) - Number(a.label.toLowerCase().startsWith(terms[0])))
      .slice(0, 10)
  }

  function render() {
    const query = input.value.trim()
    currentIndex = -1
    one(css.clear, field)?.remove()
    one(css.searchList, field)?.remove()
    if (rollingHint) rollingHint.style.display = query || desktopField ? 'none' : ''
    const list = element(query ? data.suggestions : data.search)
    if (query) {
      const clear = element(data.clear)
      clear.addEventListener('click', () => {
        input.value = ''
        input.focus()
        render()
      })
      input.after(clear)
      const title = one('.Header_searchresult__PYm2M', list)
      title.textContent = query
      title.parentElement.addEventListener('click', () => go(searchUrl(query)))
      const sample = one('.Header_typeofsearch__2oDzB', list).parentElement
      const items = sample.parentElement
      sample.remove()
      for (const { label, url } of options(query)) {
        const suggestion = sample.cloneNode(true)
        suggestion.firstChild.textContent = label
        suggestion.addEventListener('click', () => go(url))
        items.append(suggestion)
      }
      if (!items.childElementCount) items.remove()
    }
    for (const node of all('.Header_Occasionsitems__glHEZ, .Header_trendsearch_link__vwocV', list)) {
      const name = node.textContent.trim().replace(/\s+/g, ' ').toLowerCase()
      node.addEventListener('click', () => go(data.links[name] || searchUrl(name)))
    }
    results = all('a[role=button],.Header_Occasionsitems__glHEZ', list)
    if (rollingHint) rollingHint.before(list)
    else field.append(list)
  }

  function open() {
    if (active) return
    active = true
    if (!desktopField) mobileIcon.after(field)
    render()
    input.setAttribute('aria-expanded', 'true')
  }
  function close() {
    if (!active) return
    active = false
    results = []
    input.blur()
    input.setAttribute('aria-expanded', 'false')
    input.value = ''
    one(css.clear, field)?.remove()
    one(css.searchList, field)?.remove()
    if (!desktopField) field.remove()
    if (rollingHint) rollingHint.style.display = ''
  }
  function submit() {
    const query = input.value.trim()
    if (query) go(searchUrl(query))
    else { open(); input.focus() }
  }
  input.setAttribute('aria-label', 'Search')
  input.setAttribute('aria-expanded', 'false')
  input.setAttribute('role', 'combobox')
  input.autocomplete = 'off'
  listen(input, 'focus', open)
  listen(input, 'input', render)
  listen(input, 'keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (results[currentIndex]) results[currentIndex].click()
      else submit()
      return
    }
    if (!['ArrowDown', 'ArrowUp'].includes(e.key) || !results.length) return
    e.preventDefault()
    results[currentIndex]?.classList.remove('shell-highlight')
    currentIndex = currentIndex === -1 && e.key === 'ArrowUp' ? results.length - 1 :
      (currentIndex + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length
    results[currentIndex].classList.add('shell-highlight')
    results[currentIndex].scrollIntoView({ block: 'nearest' })
  })
  listen(one(css.searchIcon, field), 'click', submit)
  if (!desktopField) {
    listen(mobileIcon, 'click', () => { open(); input.focus() })
    listen(one(css.close, field), 'click', close)
  }
  listen(document, 'pointerdown', event => {
    if (!field.contains(event.target) && event.target !== mobileIcon) close()
  })
  listen(document, 'focusin', event => {
    if (!field.contains(event.target) && event.target !== mobileIcon) close()
  })
  return close
}

function footerInteractions(listen) {
  for (const group of all('footer .MuiAccordion-root')) {
    const button = one('.MuiAccordionSummary-root', group)
    const content = one('.MuiCollapse-root', group)
    const wrapper = one('.MuiCollapse-wrapper', content)
    if (!button || !content || !wrapper) continue
    listen(button, 'click', () => {
      const expand = button.getAttribute('aria-expanded') !== 'true'
      button.setAttribute('aria-expanded', String(expand))
      for (const target of [button, group, one('.MuiAccordionSummary-content', group)]) {
        target?.classList.toggle('Mui-expanded', expand)
      }
      const height = wrapper.offsetHeight
      const factor = height / 36
      const duration = Math.min(3000, Math.round((4 + 15 * factor ** .25 + factor / 5) * 10))
      content.classList.remove('MuiCollapse-hidden')
      content.style.visibility = 'visible'
      content.style.height = expand ? '0px' : height + 'px'
      content.style.transition = 'height ' + duration + 'ms cubic-bezier(0.4, 0, 0.2, 1)'
      content.offsetHeight
      content.style.height = expand ? height + 'px' : '0px'
      setTimeout(() => {
        if ((button.getAttribute('aria-expanded') === 'true') !== expand) return
        content.classList.toggle('MuiCollapse-hidden', !expand)
        content.style.visibility = expand ? 'visible' : 'hidden'
        content.style.height = expand ? 'auto' : '0px'
      }, duration)
    })
  }
  const form = one('footer form')
  if (!form) return
  const field = one('input', form)
  field.autocomplete = 'off'
  field.setAttribute('aria-label', field.placeholder)
  listen(field, 'focus', () => field.parentElement.classList.add('Mui-focused'))
  listen(field, 'blur', () => field.parentElement.classList.remove('Mui-focused'))
  listen(field, 'input', () => one('.shell-message', form.parentElement)?.remove())
  listen(form, 'submit', event => {
    event.preventDefault()
    const valid = /^(?:[^\s@]+@[^\s@]+\.[^\s@]+|[6-9]\d{9})$/.test(field.value.trim())
    field.setAttribute('aria-invalid', String(!valid))
    if (valid) field.value = ''
    else field.focus()
    showNote(form.parentElement, valid
      ? 'Subscriptions are unavailable in this local preview. Your details were not saved.'
      : 'Please enter a valid email address or mobile number.')
  })
}

function bindShell(header, data, signal) {
  const listen = (node, name, fn, options) => node?.addEventListener(name, fn, { ...options, signal })
  const top = one('#topHeaderContainer', header)
  const brandControl = one(css.brands, header)
  const more = active => {
    top?.classList.toggle(css.more, active)
    brandControl?.setAttribute('aria-expanded', String(active))
  }
  const closeSearch = searchPanel(header, data, listen)
  const dismiss = () => { more(false); closeSearch() }
  const dialog = dialogs(data, Boolean(one(css.menu, header)), listen, dismiss)
  const show = type => () => dialog.open(type)
  function wire(selector, label, action) {
    for (const node of all(selector, header)) {
      node.setAttribute('aria-label', label)
      listen(node, 'click', action)
    }
  }
  wire(css.menu, 'Menu', show('menu'))
  wire(css.pin, 'Add delivery location', show('location'))
  wire(css.pill + ',' + css.strip, 'Check Pincode', show('delivery'))
  wire('#nonloggedInMain ' + css.navButton, 'Log in', show('login'))
  wire(css.brands, 'More brands', () => more(!top.classList.contains(css.more)))
  listen(document, 'pointerdown', event => { if (!top?.contains(event.target)) more(false) })
  const direct = [
    ['.HeaderRightOptions_location_icon_white__HiK9A', 'Stores', '/storelocator'],
    ['.HeaderRightOptions_help_icon_white__KHePK', 'Contact us', '/contactus'],
    [css.heart, 'Wishlist', '/wishlist'],
    [css.cart, 'Shopping bag', '/cart']
  ]
  for (const [selector, label, path] of direct) {
    for (const icon of all(selector, header)) {
      const control = icon.closest(css.navButton) || icon
      control.setAttribute('aria-label', label)
      listen(control, 'click', () => go(path))
    }
  }
  all('.Header_logoDropdown___UkhO [role=button]', header).forEach((control, i) => {
    if (!brands[i]) return
    control.setAttribute('aria-label', brands[i][0])
    listen(control, 'click', () => go(brands[i][1]))
  })
  const refresh = () => {
    for (const [selector, quantity] of [[css.heart, getWishes().length], [css.cart, getBag().reduce((n, item) => n + Number(item.quantity || 1), 0)]]) {
      for (const icon of all(selector, header)) {
        const button = icon.parentElement
        one('.shell-count', button)?.remove()
        if (quantity) {
          const badge = element('<span class="shell-count"></span>')
          badge.textContent = quantity
          button.append(badge)
        }
      }
    }
  }
  refresh()
  listen(window, 'storechange', refresh)
  listen(window, 'storage', refresh)
  listen(document, 'keydown', event => {
    if (event.key === 'Escape') dismiss()
    if (!['Enter', ' '].includes(event.key)) return
    const target = event.target
    if (!target.matches('header [role=button], .shell-dialog [role=button]') || target.matches('a[href],button,input')) return
    event.preventDefault()
    target.click()
  })
  updateLocation(sessionStorage.getItem('vh.pincode'))
  footerInteractions(listen)
  signal.addEventListener('abort', () => { dialog.clear(); dialog.close(); dismiss() }, { once: true })
}

let shellData
export function mountShell() {
  const controller = new AbortController()
  const header = one('header')
  if (!header) return () => {}
  shellData ??= fetch('/data/shell.json').then(response => {
    if (!response.ok) throw new Error('Unable to load header data')
    return response.json()
  })
  shellData.then(data => {
    if (!controller.signal.aborted && header.isConnected) bindShell(header, data, controller.signal)
  }).catch(error => { shellData = null; console.error(error) })
  return () => controller.abort()
}
