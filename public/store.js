const read = key => {
  try {
    const data=JSON.parse(localStorage.getItem('vh.'+key)||'[]')
    return Array.isArray(data)?data:[]
  }catch{return []}
}
const write = (key,items) => {
  try {localStorage.setItem('vh.'+key,JSON.stringify(items))}
  catch {toast('Enable browser storage to save items.');return}
  window.dispatchEvent(new Event('storechange'))
}
export const getBag=()=>read('bag')
export const getWishes=()=>read('wishes')
export const isWished=id=>getWishes().some(item=>String(item.id)===String(id))

export function toggleWish(product) {
  const saved=isWished(product.id)
  const rest=getWishes().filter(item=>String(item.id)!==String(product.id))
  write('wishes',saved?rest:[product,...rest])
  toast(saved?'Removed from wishlist':'Added to wishlist')
  return !saved
}

export function addToBag(product) {
  const items=getBag()
  const match=items.find(item=>String(item.id)===String(product.id)&&item.size===product.size)
  if(match)match.quantity=Math.min(10,match.quantity+1)
  else items.push({...product,quantity:1})
  write('bag',items)
  toast('Added to bag')
  return true
}

export function changeQuantity(index,quantity) {
  const items=getBag()
  if(!items[index])return
  if(quantity>0)items[index].quantity=Math.min(10,quantity)
  else items.splice(index,1)
  write('bag',items)
}

let timer
export function toast(message) {
  let el=document.getElementById('store-status')
  if(!el){
    el=document.createElement('div')
    el.id='store-status'
    el.setAttribute('role','status')
    document.body.append(el)
  }
  el.textContent=message
  el.classList.add('shown')
  clearTimeout(timer)
  timer=setTimeout(()=>el.classList.remove('shown'),2800)
}
