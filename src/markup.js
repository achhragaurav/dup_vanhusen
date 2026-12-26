// Restore only trusted, build-time fragments after the browser has parsed them.
export function restoreElements(root){
  for(const node of root.querySelectorAll('vh-p,vh-a')){
    const replacement=document.createElement(node.localName.slice(3));
    for(const {name,value} of node.attributes)replacement.setAttribute(name,value);
    replacement.append(...node.childNodes);
    node.replaceWith(replacement);
  }
}
