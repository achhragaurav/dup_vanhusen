  {
    const doc=document

    const close=()=>{
      doc.querySelectorAll('.mfp-bg,.mfp-wrap').forEach(n=>n.remove())
      doc.documentElement.style.overflow=''
      doc.body.style.overflow=''
    }
    doc.querySelector('.mfp-close')?.addEventListener('click',close)
    doc.querySelector('.mfp-wrap')?.addEventListener('click',e=>{
      if(!e.target.closest('.mfp-content'))close()
    })
    doc.addEventListener('keydown',e=>{if(e.key==='Escape')close()})
    doc.addEventListener('submit',e=>{
      e.preventDefault()
      const note=doc.createElement('p');note.textContent='Subscriptions are unavailable in this local preview.';e.target.replaceChildren(note)
    })
    const style=doc.createElement('style')
    style.textContent='@media(max-width:640px){body .mfp-wrap h5.buzzblogpro-mc-subtitle{font-size:20px!important;line-height:20px!important}body h4.subtitle{font-size:20px!important}body .post-title.entry-title a{font-size:34px!important}body .mfp-wrap label{font-size:13px!important}}'
    doc.head.append(style)
  }
