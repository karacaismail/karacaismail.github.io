
const html=document.documentElement
html.dataset.js=''
addEventListener('keydown',e=>{
  if(e.key==='Tab') html.dataset.klavye=''
  if(e.key==='Escape'){
    const menu=document.querySelector('details[open]')
    if(menu){menu.open=false;menu.querySelector('summary').focus()}
  }
},true)
for(const name of ['pointerdown','touchstart'])addEventListener(name,()=>delete html.dataset.klavye,true)
for(const name of ['click','focusin'])addEventListener(name,e=>{
  const menu=document.querySelector('details[open]')
  if(menu&&!e.target.closest('details')) menu.open=false
})
addEventListener('error',e=>{if(e.target instanceof HTMLImageElement)e.target.hidden=true},true)
